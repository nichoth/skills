import { spawn } from 'node:child_process'

export type ClaudeResult =
    | { kind:'ok'; text:string; structured:unknown; costUsd:number }
    | { kind:'error'; message:string }

export interface ClaudeRun {
    prompt:string;
    cwd:string;
    args:string[];
    timeoutMs?:number;
}

/**
 * Run one headless `claude -p` call. The prompt goes over stdin; `args`
 * carries the isolation and model flags, which differ per caller.
 */
export function runClaude ({
    prompt,
    cwd,
    args,
    timeoutMs = 15 * 60_000,
}:ClaudeRun):Promise<ClaudeResult> {
    return new Promise(resolve => {
        const child = spawn('claude', [
            '-p',
            '--output-format', 'json',
            '--no-session-persistence',
            '--strict-mcp-config',
            ...args,
        ], { cwd, stdio: ['pipe', 'pipe', 'pipe'] })

        let stdout = ''
        let stderr = ''
        child.stdout.on('data', chunk => { stdout += chunk })
        child.stderr.on('data', chunk => { stderr += chunk })

        const timer = setTimeout(() => {
            child.kill('SIGTERM')
        }, timeoutMs)

        child.on('error', err => {
            clearTimeout(timer)
            resolve({ kind: 'error', message: err.message })
        })

        child.on('close', code => {
            clearTimeout(timer)
            if (code !== 0) {
                return resolve({
                    kind: 'error',
                    message: `claude exited ${code}: ` +
                        (stderr || stdout).slice(0, 500),
                })
            }
            resolve(parseOutput(stdout))
        })

        child.stdin.end(prompt)
    })
}

function parseOutput (stdout:string):ClaudeResult {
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
            0,
    }
}

export function isRecord (x:unknown):x is Record<string, unknown> {
    return typeof x === 'object' && x !== null && !Array.isArray(x)
}
