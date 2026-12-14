import { cp } from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
    type Backend,
    type RunResult,
    exec,
    isRecord,
    GAME_TIMEOUT_MS,
} from './backend.ts'

/**
 * Claude Code, headless. Isolation: `--setting-sources` keeps out the
 * user's CLAUDE.md, plugins and skills; `--strict-mcp-config` keeps out
 * their MCP servers. Games load only the workspace's own `.claude/`.
 */
export function claudeBackend (model:string|null):Backend {
    const modelArgs = model ? ['--model', model] : []

    const run = async (prompt:string, cwd:string, args:string[]) => {
        const result = await exec({
            cmd: 'claude',
            args: [
                '-p',
                '--output-format', 'json',
                '--no-session-persistence',
                '--strict-mcp-config',
                ...modelArgs,
                ...args,
            ],
            cwd,
            input: prompt,
            timeoutMs: GAME_TIMEOUT_MS,
        })
        return result.kind === 'ok' ? parseOutput(result.stdout) : result
    }

    return {
        label: model ? `claude:${model}` : 'claude',

        installSkill: (workspace, skillDir) => cp(skillDir,
            join(workspace, '.claude', 'skills', basename(skillDir)),
            { recursive: true }),

        invokeSkill: (name, args) => `/${name} ${args}`,

        play: (prompt, workspace) => run(prompt, workspace, [
            '--setting-sources', 'project',
            '--tools', 'Read,Glob,Grep',
            '--allowedTools', 'Read,Glob,Grep',
        ]),

        complete: ({ system, prompt, schema }) => run(prompt, process.cwd(), [
            '--setting-sources', '',
            '--tools', '',
            '--disable-slash-commands',
            '--system-prompt', system,
            '--json-schema', JSON.stringify(schema),
        ]),

        dispose: async () => {},
    }
}

function parseOutput (stdout:string):RunResult {
    let data:unknown
    try {
        data = JSON.parse(stdout)
    } catch {
        return { kind: 'error', message: 'unparseable claude output' }
    }

    if (!isRecord(data)) {
        return { kind: 'error', message: 'claude output is not an object' }
    }
    if (data.is_error === true || typeof data.result !== 'string') {
        return {
            kind: 'error',
            message: `claude reported an error: ${String(data.subtype)}`,
        }
    }

    return {
        kind: 'ok',
        text: data.result,
        structured: data.structured_output,
        costUsd: typeof data.total_cost_usd === 'number' ?
            data.total_cost_usd :
            null,
    }
}
