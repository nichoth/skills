---
name: concept-golf
description: >
  Play concept golf: meet a design's requirements with as few concepts as
  possible.
disable-model-invocation: true
---

# Concept golf

The target is whatever the user points at: code, a design doc, a protocol,
an architecture. You win by meeting its requirements with the fewest
concepts. Every concept you cut is an epicycle removed.

## What counts as a concept

A concept is one distinct thing a reader must hold in their head to
understand the design: a data structure, a mechanism, a primitive, a rule
or policy, a process, a piece of state.

- Count every concept the final design relies on, including the glue: the
  loop that drives it, the lock, the retry, the tie-break rule, the
  scheduler. A platform or language primitive is free when the design
  uses it for its ordinary job (a timer that fires, an atomic rename). A
  primitive put to a new job is a concept: binding a port so a second
  process can't start is a lock.
- Count a concept once, however many times it is used. A hash used for
  both change detection and integrity checking is one concept.
- A field on a record is part of the record's concept. A field that
  carries its own rules (a `deleted` flag that drives tombstone behavior)
  is a concept of its own.
- A cut is real when the job disappears or an existing mechanism already
  does it. Moving a rule inside another concept ("the loop also handles
  conflicts") relocates it; the rule still counts.

## How to play

1. **Ledger.** List the requirements, numbered. Mark each one *must keep*
   or *may drop*. If the target has no stated requirements, derive them
   from what it does and show them to the user before going on.
2. **Par.** List every concept the target uses today, by the rules above.
   Its count is par. Par is a recount of the concepts, not of the target's
   numbered steps.
3. **Strokes.** Make one cut per stroke: merge two concepts into one, or
   remove one because another concept already carries its job. After each
   stroke, check every requirement against the new design.
4. **Push.** Once the card looks finished, try at least one more stroke:
   pick two survivors and ask whether one could do both jobs. Stop only
   when every remaining merge would break a must-keep requirement.
5. **Walk.** Trace one full run of the final design as numbered steps:
   what starts it, each thing it does, what happens when a step fails,
   and what happens on the next run. Tag every step with the final
   concept that does it, or with the platform primitive doing its
   ordinary job.
   A step you cannot tag is an uncounted concept: add it to the final
   concepts and rescore.
6. **Trace the cuts.** For each cut concept, name its old job and find
   the walk step that now does that job, or say why the job is gone. When
   a step does the old job by a different means (a service manager
   instead of the lock, "the hub wins" instead of the tie-break rule),
   the concept came back under a new name: count it again.

## The card

Report the result in this shape:

1. **Score**: `N concepts, par P`.
2. **Final concepts**: numbered, each with one line on what it does and
   which requirements it carries.
3. **Walk**: the tagged steps from the walk.
4. **Cut**: each removed concept, its old job, and the walk step that now
   does that job (or why the job is gone).
5. **Ledger**: each requirement marked *kept*, *weakened* or *dropped*.
   A requirement is *weakened* whenever its behavior changed in any case,
   including edge cases such as concurrent edit vs delete. Say what
   changed.
6. **Costs**: what the smaller design gives up (performance, scale,
   operability) that the requirements did not ask for.
7. **Missed putts**: the merges from the push step that failed, and the
   requirement each one would have broken.

Then ask the user whether to apply the winning design. Change code only on
their go-ahead.
