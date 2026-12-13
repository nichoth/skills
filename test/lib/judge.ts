import { runClaude, isRecord } from './claude.ts'

export interface Criterion {
    id:string;
    check:string;
}

export interface Verdict {
    id:string;
    pass:boolean;
    reason:string;
}

export interface SourceFile {
    name:string;
    text:string;
}

const SYSTEM = `You grade one answer against a rubric. You are strict and
literal. Judge only what the answer actually says; never give credit for
something it implies but does not state. Return one verdict per criterion,
using the criterion's id. Write the reason first, then set pass to match
it.`

const SCHEMA = JSON.stringify({
    type: 'object',
    properties: {
        verdicts: {
            type: 'array',
            items: {
                type: 'object',
                // reason comes before pass so the verdict follows from it
                properties: {
                    id: { type: 'string' },
                    reason: { type: 'string' },
                    pass: { type: 'boolean' },
                },
                required: ['id', 'reason', 'pass'],
            },
        },
    },
    required: ['verdicts'],
})

export async function judge ({ target, criteria, answer, model, cwd }:{
    target:SourceFile[];
    criteria:Criterion[];
    answer:string;
    model:string;
    cwd:string;
}):Promise<Verdict[]> {
    const prompt = [
        '# The target the answer was about',
        ...target.map(f => `## ${f.name}\n\n${f.text}`),
        '# Rubric',
        ...criteria.map(c => `- ${c.id}: ${c.check}`),
        '# The answer to grade',
        answer,
    ].join('\n\n')

    const result = await runClaude({
        prompt,
        cwd,
        args: [
            '--model', model,
            '--setting-sources', '',
            '--tools', '',
            '--disable-slash-commands',
            '--system-prompt', SYSTEM,
            '--json-schema', SCHEMA,
        ],
    })

    if (result.kind === 'error') {
        return criteria.map(c => ({
            id: c.id,
            pass: false,
            reason: `judge failed: ${result.message}`,
        }))
    }

    const verdicts = parseVerdicts(result.structured)
    // A criterion the judge skipped counts as a fail, not a pass.
    return criteria.map(c => verdicts.find(v => v.id === c.id) ?? {
        id: c.id,
        pass: false,
        reason: 'judge returned no verdict for this criterion',
    })
}

function parseVerdicts (data:unknown):Verdict[] {
    if (!isRecord(data) || !Array.isArray(data.verdicts)) return []
    return data.verdicts.filter(isVerdict)
}

function isVerdict (x:unknown):x is Verdict {
    return isRecord(x) &&
        typeof x.id === 'string' &&
        typeof x.pass === 'boolean' &&
        typeof x.reason === 'string'
}
