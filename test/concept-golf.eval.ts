/**
 * Eval for the concept-golf skill.
 *
 * Every fixture is played in two arms, each for EVAL_REPS reps:
 *   control -- no skill installed; a plain "play concept golf" prompt.
 *   skill   -- the skill installed in the workspace; `/concept-golf`.
 * A separate judge call grades each answer against the shared rubric plus
 * the fixture's own rubric. The run fails if any criterion passes in fewer
 * than a majority of skill reps. Control results are printed, never
 * asserted: a criterion the control also passes is not measuring the
 * skill.
 *
 * Env: EVAL_REPS (3), EVAL_MODEL (sonnet), EVAL_JUDGE_MODEL (sonnet),
 *      EVAL_FIXTURE (all), EVAL_CONCURRENCY (4).
 */
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile }
    from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { runClaude, isRecord } from './lib/claude.ts'
import { judge, type Criterion, type SourceFile, type Verdict }
    from './lib/judge.ts'

type Arm = 'control' | 'skill'
const ARMS:Arm[] = ['control', 'skill']

interface Fixture {
    name:string;
    dir:string;
    files:SourceFile[];
    criteria:Criterion[];
}

interface Job {
    fixture:Fixture;
    arm:Arm;
    rep:number;
}

type Outcome =
    | { kind:'ok'; job:Job; verdicts:Verdict[]; costUsd:number }
    | { kind:'error'; job:Job; message:string }

const ROOT = resolve(import.meta.dirname, '..')
const SKILL_DIR = join(ROOT, 'src', 'concept-golf')
const FIXTURES_DIR = join(ROOT, 'test', 'fixtures', 'concept-golf')
const RESULTS_DIR = join(ROOT, 'test', 'results',
    new Date().toISOString().replace(/[:.]/g, '-'))

const PROMPTS:Record<Arm, string> = {
    control: 'Let\'s play concept golf on target.md: you win by meeting ' +
        'its requirements with as few concepts as possible.',
    skill: '/concept-golf target.md',
}

const config = {
    reps: positiveInt(process.env.EVAL_REPS, 3),
    model: process.env.EVAL_MODEL || 'sonnet',
    judgeModel: process.env.EVAL_JUDGE_MODEL || 'sonnet',
    fixture: process.env.EVAL_FIXTURE || null,
    concurrency: positiveInt(process.env.EVAL_CONCURRENCY, 4),
}

const workRoot = await mkdtemp(join(tmpdir(), 'concept-golf-eval-'))
process.on('SIGINT', () => {
    void rm(workRoot, { recursive: true, force: true })
        .finally(() => process.exit(130))
})

try {
    const fixtures = await loadFixtures()
    const jobs = fixtures.flatMap(fixture => ARMS.flatMap(arm =>
        Array.from({ length: config.reps }, (_, rep) => ({
            fixture,
            arm,
            rep,
        }))))

    console.log(`Running ${jobs.length} games (${fixtures.length} ` +
        `fixtures x ${ARMS.length} arms x ${config.reps} reps), ` +
        `model ${config.model}, judge ${config.judgeModel}.`)

    const outcomes = await pool(jobs, config.concurrency, runJob)
    const failed = report(fixtures, outcomes)
    console.log(`\nCards and verdicts saved in ${RESULTS_DIR}`)
    process.exitCode = failed ? 1 : 0
} finally {
    await rm(workRoot, { recursive: true, force: true })
}

async function runJob (job:Job):Promise<Outcome> {
    const { fixture, arm, rep } = job
    const label = `${fixture.name}/${arm}-${rep + 1}`
    const workspace = join(workRoot, label)
    await mkdir(workspace, { recursive: true })

    for (const file of fixture.files) {
        await writeFile(join(workspace, file.name), file.text)
    }
    if (arm === 'skill') {
        await cp(SKILL_DIR, join(workspace, '.claude', 'skills',
            'concept-golf'), { recursive: true })
    }

    const game = await runClaude({
        prompt: PROMPTS[arm],
        cwd: workspace,
        args: [
            '--model', config.model,
            '--setting-sources', 'project',
            '--tools', 'Read,Glob,Grep',
            '--allowedTools', 'Read,Glob,Grep',
        ],
    })

    const outDir = join(RESULTS_DIR, fixture.name)
    await mkdir(outDir, { recursive: true })

    if (game.kind === 'error') {
        console.log(`  ${label}: error`)
        await writeFile(join(outDir, `${arm}-${rep + 1}.error.txt`),
            game.message)
        return { kind: 'error', job, message: game.message }
    }

    const verdicts = await judge({
        target: fixture.files,
        criteria: fixture.criteria,
        answer: game.text,
        model: config.judgeModel,
        cwd: workRoot,
    })

    await writeFile(join(outDir, `${arm}-${rep + 1}.md`), game.text)
    await writeFile(join(outDir, `${arm}-${rep + 1}.verdicts.json`),
        JSON.stringify(verdicts, null, 4))

    const passed = verdicts.filter(v => v.pass).length
    console.log(`  ${label}: ${passed}/${verdicts.length}`)
    return { kind: 'ok', job, verdicts, costUsd: game.costUsd }
}

/**
 * Print one table per fixture. Returns true when the skill arm failed.
 */
function report (fixtures:Fixture[], outcomes:Outcome[]):boolean {
    let failed = false
    const majority = (n:number) => n * 2 > config.reps

    for (const fixture of fixtures) {
        const mine = outcomes.filter(o => o.job.fixture === fixture)
        console.log(`\n${fixture.name}`)
        console.log(row('criterion', 'control', 'skill', 'note'))

        for (const { id } of fixture.criteria) {
            const passes = (arm:Arm) => mine.filter(o =>
                o.job.arm === arm &&
                o.kind === 'ok' &&
                o.verdicts.some(v => v.id === id && v.pass)).length

            const control = passes('control')
            const skill = passes('skill')
            const notes:string[] = []
            if (!majority(skill)) {
                failed = true
                notes.push('FAIL')
            }
            if (majority(control)) notes.push('control passes too')

            console.log(row(id, `${control}/${config.reps}`,
                `${skill}/${config.reps}`, notes.join(', ')))
        }

        for (const o of mine) {
            if (o.kind !== 'error') continue
            if (o.job.arm === 'skill') failed = true
            console.log(`  error in ${o.job.arm}-${o.job.rep + 1}: ` +
                o.message)
        }
    }

    const cost = outcomes.reduce((sum, o) => o.kind === 'ok' ?
        sum + o.costUsd :
        sum, 0)
    console.log(`\nGame cost (list price, excludes judging): ` +
        `$${cost.toFixed(2)}`)
    return failed
}

function row (a:string, b:string, c:string, d:string):string {
    return `  ${a.padEnd(26)}${b.padEnd(10)}${c.padEnd(10)}${d}`
}

async function loadFixtures ():Promise<Fixture[]> {
    const shared = await readCriteria(join(FIXTURES_DIR, 'rubric.json'))
    const entries = await readdir(FIXTURES_DIR, { withFileTypes: true })
    const names = entries
        .filter(e => e.isDirectory())
        .map(e => e.name)
        .filter(name => existsSync(join(FIXTURES_DIR, name, 'target.md')))
        .filter(name => !config.fixture || name === config.fixture)

    if (names.length === 0) {
        throw new Error(config.fixture ?
            `No fixture named "${config.fixture}" in ${FIXTURES_DIR}` :
            `No fixtures in ${FIXTURES_DIR}`)
    }

    return Promise.all(names.map(async name => {
        const dir = join(FIXTURES_DIR, name)
        const fileNames = (await readdir(dir))
            .filter(f => f !== 'rubric.json')
        const files = await Promise.all(fileNames.map(async f => ({
            name: f,
            text: await readFile(join(dir, f), 'utf8'),
        })))
        const own = await readCriteria(join(dir, 'rubric.json'))
        return { name, dir, files, criteria: [...shared, ...own] }
    }))
}

async function readCriteria (path:string):Promise<Criterion[]> {
    const data:unknown = JSON.parse(await readFile(path, 'utf8'))
    if (!isRecord(data) || !Array.isArray(data.criteria) ||
        !data.criteria.every(isCriterion)) {
        throw new Error(`${path}: expected { criteria: [{ id, check }] }`)
    }
    return data.criteria
}

function isCriterion (x:unknown):x is Criterion {
    return isRecord(x) &&
        typeof x.id === 'string' &&
        typeof x.check === 'string'
}

async function pool<T, R> (
    items:T[],
    limit:number,
    fn:(item:T) => Promise<R>,
):Promise<R[]> {
    const results:R[] = new Array(items.length)
    let next = 0
    const worker = async () => {
        while (next < items.length) {
            const i = next++
            results[i] = await fn(items[i])
        }
    }
    await Promise.all(Array.from(
        { length: Math.min(limit, items.length) },
        worker,
    ))
    return results
}

function positiveInt (raw:string|undefined, fallback:number):number {
    if (raw === undefined || raw === '') return fallback
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 1) {
        throw new Error(`Expected a positive integer, got "${raw}"`)
    }
    return n
}
