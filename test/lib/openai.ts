import { cp, readdir, readFile } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'
import {
    type Backend,
    type RunResult,
    extractJson,
    isRecord,
    GAME_TIMEOUT_MS,
} from './backend.ts'

/**
 * Any OpenAI-compatible chat API: OpenAI, OpenRouter, Ollama, LM Studio,
 * llama.cpp, vLLM. Set OPENAI_BASE_URL (default OpenAI) and, if the
 * server wants one, OPENAI_API_KEY.
 *
 * There is no agent harness here, so this backend plays one. The
 * workspace's files are inlined into the prompt, since the model cannot
 * read them. A skill invocation (`/name args`) is expanded the way a
 * harness does it: the skill's instructions, then the arguments. Nothing
 * else reaches the model, so it is isolated by construction.
 */
export function openaiBackend (model:string|null):Backend {
    if (!model) {
        throw new Error('The openai backend needs a model, ' +
            'e.g. EVAL_PLAYER=openai:gpt-4.1-mini or openai:qwen3:4b')
    }
    const baseUrl = (process.env.OPENAI_BASE_URL ??
        'https://api.openai.com/v1').replace(/\/$/, '')
    const apiKey = process.env.OPENAI_API_KEY

    const chat = async (
        messages:{ role:string; content:string }[],
        extra:Record<string, unknown> = {},
    ):Promise<RunResult> => {
        let res:Response
        try {
            res = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
                },
                body: JSON.stringify({ model, messages, ...extra }),
                signal: AbortSignal.timeout(GAME_TIMEOUT_MS),
            })
        } catch (err) {
            return { kind: 'error', message: `${baseUrl}: ${String(err)}` }
        }

        if (!res.ok) {
            return {
                kind: 'error',
                message: `${baseUrl} returned ${res.status}: ` +
                    (await res.text()).slice(0, 500),
            }
        }
        const text = messageText(await res.json())
        return text === null ?
            { kind: 'error', message: 'response had no message text' } :
            { kind: 'ok', text, structured: undefined, costUsd: null }
    }

    return {
        label: `openai:${model}`,

        // Hidden folder, so the file inliner below skips it.
        installSkill: (workspace, skillDir) => cp(skillDir,
            join(workspace, '.skills', basename(skillDir)),
            { recursive: true }),

        invokeSkill: (name, args) => `/${name} ${args}`,

        play: async (prompt, workspace) => {
            const files = await inlineFiles(workspace)
            const task = await expandSkill(prompt, workspace)
            return chat([{ role: 'user', content: `${files}\n\n${task}` }])
        },

        complete: async ({ system, prompt, schema }) => {
            const messages = [
                { role: 'system', content: system },
                { role: 'user', content: prompt },
            ]
            let result = await chat(messages, {
                response_format: {
                    type: 'json_schema',
                    json_schema: { name: 'result', strict: true, schema },
                },
            })
            // Servers without structured output: ask for JSON in prose.
            if (result.kind === 'error') {
                result = await chat([messages[0], {
                    role: 'user',
                    content: `${prompt}\n\nReply with only a JSON object ` +
                        `matching this JSON Schema:\n` +
                        JSON.stringify(schema),
                }])
            }
            return result.kind === 'ok' ?
                { ...result, structured: extractJson(result.text) } :
                result
        },

        dispose: async () => {},
    }
}

function messageText (data:unknown):string|null {
    if (!isRecord(data) || !Array.isArray(data.choices)) return null
    const first:unknown = data.choices[0]
    if (!isRecord(first) || !isRecord(first.message)) return null
    const content = first.message.content
    if (typeof content !== 'string') return null
    // Reasoning models served locally often inline their thinking.
    return content.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
}

/** Every non-hidden file under the workspace, as markdown sections. */
async function inlineFiles (workspace:string):Promise<string> {
    const entries = await readdir(workspace, {
        recursive: true,
        withFileTypes: true,
    })
    const files = entries
        .filter(e => e.isFile())
        .map(e => relative(workspace, join(e.parentPath, e.name)))
        .filter(path => !path.split('/').some(part => part.startsWith('.')))
        .sort()

    const sections = await Promise.all(files.map(async path =>
        `## ${path}\n\n\`\`\`\n` +
        await readFile(join(workspace, path), 'utf8') +
        '\n```'))
    return ['# Files in the working directory', ...sections].join('\n\n')
}

/**
 * `/name args` with `.skills/name/SKILL.md` present becomes the skill's
 * instructions followed by the arguments. Any other prompt is unchanged.
 */
async function expandSkill (prompt:string, workspace:string):
    Promise<string> {
    const match = prompt.match(/^\/([\w-]+)\s*([\s\S]*)$/)
    if (!match) return prompt
    const [, name, args] = match

    let skill:string
    try {
        skill = await readFile(
            join(workspace, '.skills', name, 'SKILL.md'), 'utf8')
    } catch {
        return prompt
    }
    const body = skill.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
    return `${body}\n\nARGUMENTS: ${args}`
}
