import { type Backend, parseSpec } from './backend.ts'
import { claudeBackend } from './claude.ts'
import { codexBackend } from './codex.ts'
import { openaiBackend } from './openai.ts'

export const BACKENDS = ['claude', 'codex', 'openai']

/** Build a backend from a `backend:model` spec, e.g. `codex:gpt-5.5`. */
export async function createBackend (raw:string):Promise<Backend> {
    const { backend, model } = parseSpec(raw)
    switch (backend) {
        case 'claude': return claudeBackend(model)
        case 'codex': return codexBackend(model)
        case 'openai': return openaiBackend(model)
        default:
            throw new Error(`Unknown backend "${backend}" in "${raw}". ` +
                `Use one of: ${BACKENDS.join(', ')}`)
    }
}
