import { randomUUID } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import {
    type Backend,
    type RunResult,
    exec,
    extractJson,
    GAME_TIMEOUT_MS,
} from './backend.ts'

/**
 * Codex CLI, headless (`codex exec`). Isolation: HOME and CODEX_HOME
 * point at a fresh temp folder holding only a copy of the user's login,
 * so games see none of their AGENTS.md, config, MCP servers, hooks or
 * skills. Account plugins are switched off with `--disable`. Games load
 * only the workspace's own `.agents/skills/`.
 */
export async function codexBackend (model:string|null):Promise<Backend> {
    const realAuth = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'),
        'auth.json')
    let login:string
    try {
        login = await readFile(realAuth, 'utf8')
    } catch {
        throw new Error(`No Codex login at ${realAuth}. ` +
            'Run `codex login` first.')
    }

    const root = await mkdtemp(join(tmpdir(), 'concept-golf-codex-'))
    const home = join(root, 'home')
    const codexHome = join(home, '.codex')
    const scratch = join(root, 'scratch')
    await mkdir(codexHome, { recursive: true })
    await mkdir(scratch)
    await writeFile(join(codexHome, 'auth.json'), login, { mode: 0o600 })
    await writeFile(join(codexHome, 'config.toml'),
        'approval_policy = "never"\n')

    const env = { ...process.env, HOME: home, CODEX_HOME: codexHome }

    const run = async (prompt:string, cwd:string, extra:string[] = []):
        Promise<RunResult> => {
        const out = join(scratch, `${randomUUID()}.txt`)
        const result = await exec({
            cmd: 'codex',
            args: [
                'exec',
                '--skip-git-repo-check',
                '--ephemeral',
                '--sandbox', 'read-only',
                '--disable', 'plugins',
                '--disable', 'remote_plugin',
                '--disable', 'apps',
                ...(model ? ['--model', model] : []),
                '--cd', cwd,
                '--output-last-message', out,
                ...extra,
                prompt,
            ],
            cwd,
            env,
            timeoutMs: GAME_TIMEOUT_MS,
        })
        if (result.kind === 'error') return result

        let text:string
        try {
            text = await readFile(out, 'utf8')
        } catch {
            return { kind: 'error', message: 'codex wrote no final message' }
        }
        // Codex reports tokens, not dollars.
        return { kind: 'ok', text, structured: undefined, costUsd: null }
    }

    return {
        label: model ? `codex:${model}` : 'codex',

        installSkill: (workspace, skillDir) => cp(skillDir,
            join(workspace, '.agents', 'skills', basename(skillDir)),
            { recursive: true }),

        invokeSkill: (name, args) => `$${name} ${args}`,

        play: (prompt, workspace) => run(prompt, workspace),

        complete: async ({ system, prompt, schema }) => {
            const schemaFile = join(scratch, `${randomUUID()}.json`)
            await writeFile(schemaFile, JSON.stringify(schema))
            // codex exec has no system prompt flag; lead with it instead.
            const result = await run(`${system}\n\n${prompt}`, scratch,
                ['--output-schema', schemaFile])
            return result.kind === 'ok' ?
                { ...result, structured: extractJson(result.text) } :
                result
        },

        dispose: async () => {
            await keepRefreshedLogin(realAuth, login,
                join(codexHome, 'auth.json'))
            await rm(root, { recursive: true, force: true })
        },
    }
}

/**
 * If Codex refreshed the login during the run, the new tokens live in the
 * temp copy, and the old refresh token may now be spent. Copy them back,
 * but only when the user's own file is still the one we copied.
 */
async function keepRefreshedLogin (
    realAuth:string,
    original:string,
    tempAuth:string,
):Promise<void> {
    try {
        const [real, temp] = await Promise.all([
            readFile(realAuth, 'utf8'),
            readFile(tempAuth, 'utf8'),
        ])
        if (real === original && temp !== original) {
            await writeFile(realAuth, temp, { mode: 0o600 })
        }
    } catch {
        // Missing either file: nothing safe to do.
    }
}
