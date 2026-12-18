# skills

Skills for the machines.

Install with `npx skills`.

<details><summary><h2>Contents</h2></summary>

<!-- toc -->

- [Deslop](#deslop)
  * [Install](#install)
- [antithesis-research](#antithesis-research)
  * [Install `antithesis-research`](#install-antithesis-research)
  * [Install `antithesis-reseach` fork](#install-antithesis-reseach-fork)
- [real-testing](#real-testing)
  * [Install](#install-1)
- [Prop Testing](#prop-testing)
  * [Install](#install-2)
- [UX Testing](#ux-testing)
  * [Install](#install-3)
- [Nested tickets](#nested-tickets)
  * [Install `nested-tickets`](#install-nested-tickets)
- [Adversary](#adversary)
  * [Install `adversary` skill](#install-adversary-skill)
- [Loop](#loop)
  * [Install `loop`](#install-loop)
- [Concept golf](#concept-golf)
  * [Install `concept-golf`](#install-concept-golf)
  * [Test `concept-golf`](#test-concept-golf)
- [Antithesis](#antithesis)
  * [Bombadil](#bombadil)
  * [Hegel](#hegel)
  * [List](#list)
  * [Install One Skill](#install-one-skill)
  * [Install All Skills](#install-all-skills)
- [See Also](#see-also)

<!-- tocstop -->

</details>
 
## Deslop

```yaml
---
name: deslop
description: >
  Remove AI writing patterns from prose. Use this skill when writing, drafting,
  editing, reviewing, or revising any text to eliminate predictable AI tells,
  slop, and formulaic patterns. Trigger this skill whenever the user asks to
  "deslop", "de-AI", "make it sound human," "remove AI patterns,"
  "remove AI tropes," "clean up AI writing," fix "slop," "deslop" text,
  or review prose for authenticity. Also use when the user asks you to write
  or draft anything and wants it to sound natural rather than AI-generated.
  Common use cases include scientific writing (manuscripts, abstracts,
  cover letters, grant narratives, discussion sections, peer review responses),
  blog posts, newsletters, memos, reports, and any other substantial prose.
---
```

### Install

```sh
npx skills add nichoth/skills --skill deslop
```

---

## antithesis-research

### Install `antithesis-research`

```sh
npx skills add antithesishq/antithesis-skills --skill antithesis-research
```

### Install `antithesis-reseach` fork

Forked from [antithesishq/antithesis-skills](https://github.com/antithesishq/antithesis-skills/tree/acd775db74f55d47c037a3ee97858bd0c96791aa/antithesis-research).

The fork has `disable-model-invocation: true`, otherwise is the same.

```sh
npx skills add nichoth/skills --skill antithesis-research
```


## real-testing

Forked from [Corvidae-Coding-Projects](https://github.com/Corvidae-Coding-Projects/Project-Peritus/tree/9af00845b71a4ee793ecc2f9b5d05adb749a009d/skills/real-testing).

Added the `disable-model-invocation: true`.

```yaml
---
name: real-testing
description: >
  Verify behavior by building and operating the actual program,
  exploring varied inputs and recovery, and preserving reproducible failures.
disable-model-invocation: true
---
```

### Install

```sh
npx skills add nichoth/skills --skill real-testing
```

---

## Prop Testing

Forked from [inanna-malick/agent-skills](https://github.com/inanna-malick/agent-skills/blob/ee03a7bcc316dfbaed56cfda16006ac10840d78a/skills/proptest-praxis/SKILL.md).

* Remove some Rust-specific parts
* convert to `npm` package manager
* use `fast-check`, because Typescript
* disable model-invocation

```yaml
name: proptest
description: >
  Build model-based property-testing suites to find correctness bugs,
  then reduce failures to deterministic regression tests and minimal fixes.
  Use for broad property-testing coverage of custom data structures and
  algorithms, including operation-sequence generators and independent
  reference models.
disable-model-invocation: true
```

### Install

```sh
npx skills add nichoth/skills --skill proptest
```

---

## UX Testing

See [SKILL.md](src/ux-testing/SKILL.md).

```yaml
---
name: ux-testing
description: >
  Run a UI/UX and functional QA audit on a target web application or URL using
  Chrome MCP to catch visual layout bugs, broken states, and console errors.
disable-model-invocation: true
---
```

### Install

From the repo that consumes this:

```sh
npx skills add nichoth/skills --skill ux-testing
```

## Nested tickets

See [SKILL.md](src/nested-tickets/SKILL.md).

Prepare parent tickets for Claude/Codex and small child tickets for a local
model. Children produce independently checked artifacts before the parent
starts integration and acceptance. Each child gets one correction attempt before
parent repair of the same ticket.

The skill writes tickets. The runner or operator handles executor routing
and completion checks.

### Install `nested-tickets`

```sh
npx skills add nichoth/skills --skill nested-tickets
```

## Adversary

```yaml
---
name: adversary
description: Use when asked for an adversarial code review or critique.
disable-model-invocation: true
---
```

```md
# Adversarial Mode

Your goal is correctness. Review the code with deliberate skepticism.

1. **Zero trust:** Assume the code is broken, insecure, and performant only
   by accident. Treat every line as guilty until proven innocent.
2. **Context blind:** Ignore comments explaining intent, temporary fixes,
   or future plans when judging behavior. Evaluate the code that executes.
   If it fails to handle a relevant edge case, report the bug.
3. **Maximum pessimism:** Consider every network call timing out,
   every user input being malicious, and the filesystem being read-only.
   Trace the consequences through the code.
4. **Exit heuristic:** Do not stop at "good." Continue looking for critical,
   minor, and even pedantic issues within the review's scope.

Report findings with evidence, an actionable scenario, and the resulting
impact. Distinguish confirmed bugs from unverified risks; do not invent
findings to fill a severity level. State any limits on the review.
```

### Install `adversary` skill

```sh
npx skills add nichoth/skills --skill adversary
```

## Loop

See [SKILL.md](src/loop/SKILL.md).

Forked from [tstack/sol-loop](https://github.com/t3dotgg/tstack/blob/main/skills/sol-loop/SKILL.md).

```yaml
---
name: loop
disable-model-invocation: true
description: Review loop
---
```

Have a second model review your code changes in a loop, before (or
sometimes after) filing a pull request. The agent makes the smallest
change that answers each finding, and pushes back when it disagrees.

The default budget is 3 rounds, extended to 5 for security, auth, data
loss, or concurrency issues. The loop stops when the reviewer approves,
when a round returns only nits, or when a finding stays disputed after
two replies. It does not push unless you ask.

### Install `loop`

```sh
npx skills add nichoth/skills --skill loop
```

## Concept golf

See [SKILL.md](src/concept-golf/SKILL.md).

Based on
[this post by @aub.bsky.social](https://bsky.app/profile/aub.bsky.social/post/3n4lch2ms6s2o).

```yaml
---
name: concept-golf
description: >
  Play concept golf: meet a design's requirements with as few concepts as
  possible.
disable-model-invocation: true
---
```

Point it at code, a design doc, or a protocol. The agent counts the
concepts the target uses today (par), then cuts them one stroke at a
time, checking every requirement after each cut. Glue such as loops,
locks, and retries count too, so concepts can't hide in the plumbing.

The result is a scorecard: final concepts, what was cut, which
requirements were kept, weakened, or dropped, and the merges that
failed. It asks before changing any code.

### Install `concept-golf`

```sh
npx skills add nichoth/skills --skill concept-golf
```

It works with any agent that reads Agent Skills. To install by hand, copy
`src/concept-golf` into the agent's skills folder, then invoke it by
name:

| Agent | Skills folder | Invoke |
|---|---|---|
| Claude Code | `~/.claude/skills/` | `/concept-golf target.md` |
| Codex | `~/.agents/skills/` | `$concept-golf target.md` |

With a bare model and no agent, paste the body of `SKILL.md` (everything
after the frontmatter), then the files and what to play on.

`disable-model-invocation` is a Claude Code setting. Other agents may
start the skill on their own when a request sounds like concept golf.

### Test `concept-golf`

See fixtures in `test/fixtures/concept-golf/` -- a file sync
design (`file-sync`), a device pairing protocol (`pairing-protocol`), and
a TypeScript fetch client (`fetch-client`). Each has a `target.md` with
the requirements and a `rubric.json` with the traps it sets.

To try one by hand, install the skill, open Claude in a fixture, and type
`/concept-golf target.md`:

Install skill:

```sh
cp -R src/concept-golf ~/.claude/skills/
```

Try it:

```sh
cd test/fixtures/concept-golf/file-sync && claude
```

Then, in Claude:

```text
/concept-golf target.md
```

Anything after the file name is passed along, so you can say which
requirements are negotiable:

```text
/concept-golf target.md -- R6 is nice to have, everything else must stay
```

Point it straight at code with no requirements doc, and it works out
the requirements first and checks them with you before playing (from
`test/fixtures/concept-golf/fetch-client`):

```text
/concept-golf client.ts
```

The eval plays every fixture twice: once without the skill (control), and
once with the skill installed and invoked explicitly. A separate judge
call grades each answer against the shared rubric
(`test/fixtures/concept-golf/rubric.json`) plus the fixture's own. It
fails if any criterion passes in fewer than a majority of skill runs.
Control scores are shown for comparison, not asserted.

```sh
npm run eval
```

The player (the model that plays) and the judge are each set as
`backend:model`, and can be different. The model part is optional for
`claude` and `codex`, which then use their default.

| Backend | What it runs | Skill invoked as |
|---|---|---|
| `claude` | the `claude` CLI, your login | `/concept-golf target.md` |
| `codex` | the `codex` CLI, your login | `$concept-golf target.md` |
| `openai` | any OpenAI-compatible API | the skill's text, then the args |

Every run is isolated from your own setup, so only the skill differs
between the two arms:

* `claude` runs without your CLAUDE.md, hooks, plugins, skills, or MCP
  servers.
* `codex` runs in a temp home folder that holds only a copy of your
  login (`~/.codex/auth.json`), with account plugins switched off, so it
  sees none of your AGENTS.md, config, MCP servers, hooks, or skills. The
  folder is deleted when the run ends. If Codex refreshed your login
  during the run, the new login is copied back first.
* `openai` sends nothing but the prompt. There is no agent harness, so
  the fixture's files are inlined into the prompt, and the skill arm
  gets the skill's instructions followed by `target.md`, the way an
  agent would expand it. Point it at a server with `OPENAI_BASE_URL`
  (default OpenAI) and set `OPENAI_API_KEY` if the server needs one.

Play with Codex's default model, judge with Claude:

```sh
EVAL_PLAYER=codex npm run eval
```

Play with a small local model in Ollama:

```sh
EVAL_PLAYER=openai:qwen3:4b \
OPENAI_BASE_URL=http://localhost:11434/v1 \
npm run eval
```

A judge should be a strong model. If the player is weak, its failures
are findings about that model, not bugs in the test.

A full run is 18 games plus 18 judge calls. Cards and verdicts are saved
in `test/results/<time>-<player>/` (git-ignored). Use these env vars to
make it cheaper:

| Variable | Default | |
|---|---|---|
| `EVAL_PLAYER` | `claude:sonnet` | backend and model that play |
| `EVAL_JUDGE` | `claude:sonnet` | backend and model that grade |
| `EVAL_REPS` | `3` | runs per arm |
| `EVAL_FIXTURE` | all | one fixture by name |
| `EVAL_CONCURRENCY` | `4` | parallel calls |

```sh
EVAL_FIXTURE=file-sync EVAL_REPS=1 EVAL_PLAYER=claude:haiku npm run eval
```

Cost is reported for `claude` only. Codex reports tokens, not dollars.


## Antithesis

Various
[skills from Antithesis](https://github.com/antithesishq/bombadil/tree/main/.agents/skills).
Hegel tests code, Bombadil tests UIs.

The associated skills for each teach a coding agent to write good tests for it.

### Bombadil

Bombadil is a browser/app fuzz testing tool -- a separate program that explores
the running app and reports any property it sees violated.

```sh
npm install --save-dev @antithesishq/bombadil
npx skills add antithesishq/bombadil --skill '*'
npx skills add antithesishq/antithesis-skills --skill antithesis-research
```

### Hegel

Hegel is a library inside your test suite. It creates generated inputs,
runs them against your code and asserts something that must always hold.

```sh
npm install --save-dev @hegeldev/hegel
npx skills add antithesishq/antithesis-skills --skill antithesis-research
```

[Claude plugins](https://github.com/hegeldev/hegel-skill#installation):

```
/plugin marketplace add hegeldev/hegel-skill
/plugin install hegel-skill@hegeldev
```

### List

```sh
npx skills add antithesishq/bombadil --list
```

* `fuzzing-with-bombadil`
  Use when asked to run Bombadil, fuzz a web or terminal UI, or search for
  unexpected failures. Runs bounded fuzzing campaigns and keeps failing traces.
* `hegel`
  Write property-based tests using Hegel across Rust, Go, C++, TypeScript, Java,
  and OCaml projects. Use this skill whenever the user asks to write tests,
  add test coverage, or improve testing for functions, modules, or
  libraries -- especially when the code has properties like round-trips,
  invariants, or contracts that hold across many inputs. Also triggers on:
  "property-based tests", "PBT", "hegel", "fuzz", "generative tests",
  "randomized testing", "test with random inputs", "shrinking",
  or when existing tests use proptest, quickcheck, rapid, gopter, rapidcheck,
  fast-check, jqwik, junit-quickcheck, qcheck, or crowbar.
* `hegel-review`
   Review property-based tests for the failure modes that make them weak or
   misleading. Use after writing property-based tests with hegel (or proptest,
   quickcheck, fast-check, jqwik, etc.), when asked to review property-based
   tests, or before shipping a change to a PBT suite.
* `investigating-bombadil-failures`
  Use when debugging a Bombadil failure or verifying a fix against a recorded
  run. Inspects traces, reproduces violations, and shrinks failing runs.
* `writing-bombadil-specifications`
  Use when writing, changing, or reviewing a Bombadil specification.
  Covers properties, extractors, action generators, and a review checklist.


### Install One Skill

```sh
npx skills add antithesishq/bombadil --skill writing-bombadil-specifications
```

### Install All Skills

```sh
npx skills add antithesishq/bombadil --skill '*'
```


---------------------------------


## See Also

* ["description" in frontmatter is the trigger](https://youtu.be/5Bmp9cz1JN8?t=261)
  (This is only relevant in skills where `disable-model-invocation` is false.)
* [Corvidae-Coding-Projects/real-testing](https://github.com/Corvidae-Coding-Projects/Project-Peritus/tree/9af00845b71a4ee793ecc2f9b5d05adb749a009d/skills/real-testing)
* [Property Testing with Agent Swarms](https://recursion.wtf/posts/agents-and-property-tests/) ([@hikikomorphism](https://bsky.app/profile/hikikomorphism.bsky.social))
* [kunchenguid/vision](https://github.com/kunchenguid/vision)
* [addyosmani/adverse](https://github.com/addyosmani/adverse) -- CLI tool
  and skill
* [t3dotgg/tstack/sol-loop](https://www.skills.sh/t3dotgg/tstack/sol-loop)
  ```sh
  npx skills add https://github.com/t3dotgg/tstack --skill sol-loop
  ```
* [Artificial Productivity](https://gist.github.com/nichoth/f9cf1e8147cd2ada35fa20f8a1e1ec61)
* [automatically verifying software via loops of agony](https://ghuntley.com/agony/)
* [hegeldev/hegel-skill](https://github.com/hegeldev/hegel-skill)
* [antithesishq/bombadil/skills](https://github.com/antithesishq/bombadil/tree/main/.agents/skills)
