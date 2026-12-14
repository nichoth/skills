import { spawn } from 'node:child_process'

/**
 * One agent harness or model API the eval can drive. The eval has two
 * roles, player and judge, and either can be any backend.
 */
export interface Backend {
    /** `backend:model`, for logs and the results folder name. */
    readonly label:string;
    /** Put a skill where this harness discovers it, inside a workspace. */
    installSkill(workspace:string, skillDir:string):Promise<void>;
    /** The prompt that explicitly invokes an installed skill. */
    invokeSkill(name:string, args:string):string;
    /** Play one game: read-only access to the workspace, no writes. */
    play(prompt:string, workspace:string):Promise<RunResult>;
    /** One tool-free call that must return JSON matching `schema`. */
    complete(req:CompleteRequest):Promise<RunResult>;
    /** Remove anything the backend set up for the run. */
    dispose():Promise<void>;
}

export interface CompleteRequest {
    system:string;
    prompt:string;
    /** JSON Schema, strict form: every object closed, every key required. */
    schema:Record<string, unknown>;
}

export type RunResult =
    | { kind:'ok'; text:string; structured:unknown; costUsd:number|null }
    | { kind:'error'; message:string }

export interface Spec {
    backend:string;
    model:string|null;
}

/**
 * Parse `backend` or `backend:model`. Only the first colon splits, so
 * model names with colons (`openai:qwen3:4b`) survive.
 */
export function parseSpec (raw:string):Spec {
    const i = raw.indexOf(':')
    return i === -1 ?
        { backend: raw, model: null } :
        { backend: raw.slice(0, i), model: raw.slice(i + 1) || null }
}

export function specLabel ({ backend, model }:Spec):string {
    return model ? `${backend}:${model}` : backend
}

export type ExecResult =
    | { kind:'ok'; stdout:string; stderr:string }
    | { kind:'error'; message:string }

/**
 * Run a CLI to completion. stdin gets `input`, or is closed when there is
 * none: some CLIs (codex exec) wait on an open stdin.
 */
export function exec ({ cmd, args, cwd, env, input, timeoutMs }:{
    cmd:string;
    args:string[];
    cwd:string;
    env?:NodeJS.ProcessEnv;
    input?:string;
    timeoutMs:number;
}):Promise<ExecResult> {
    return new Promise(resolve => {
        const child = spawn(cmd, args, {
            cwd,
            env: env ?? process.env,
            stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
        })

        let stdout = ''
        let stderr = ''
        child.stdout.on('data', chunk => { stdout += chunk })
        child.stderr.on('data', chunk => { stderr += chunk })

        const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs)

        child.on('error', err => {
            clearTimeout(timer)
            resolve({ kind: 'error', message: `${cmd}: ${err.message}` })
        })

        child.on('close', (code, signal) => {
            clearTimeout(timer)
            if (code === 0) {
                return resolve({ kind: 'ok', stdout, stderr })
            }
            const why = signal ? `killed by ${signal}` : `exited ${code}`
            resolve({
                kind: 'error',
                message: `${cmd} ${why}: ` +
                    (stderr || stdout).slice(-500),
            })
        })

        if (input !== undefined) child.stdin?.end(input)
    })
}

/**
 * Pull a JSON value out of model text: the whole text, a fenced block, or
 * the outermost braces. For models without native structured output.
 */
export function extractJson (text:string):unknown {
    const candidates = [
        text,
        text.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1],
        text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1),
    ]
    for (const c of candidates) {
        if (!c) continue
        try {
            return JSON.parse(c)
        } catch {
            // try the next candidate
        }
    }
    return undefined
}

export function isRecord (x:unknown):x is Record<string, unknown> {
    return typeof x === 'object' && x !== null && !Array.isArray(x)
}

export const GAME_TIMEOUT_MS = 15 * 60_000
