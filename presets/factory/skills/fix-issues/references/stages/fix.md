# Fix

A bounded fix for a reproduced symptom. The working directory is a checkout of the start commit;
leave the change uncommitted.

## Inputs

In `$check`: `spec.md`, `repro.md` (the reproduction record), `run.md` (the profile's `Run`
recipe and scripts), the `debugging` skill's `SKILL.md`, and the verify skill. On a rerun, also
`verify.md`, the verification that failed.

## Steps

Follow the target repo's `AGENTS.md`, and:

1. Follow `debugging`: root cause from runtime evidence, competing hypotheses eliminated before
   editing.
2. Write a failing test first when the repo has a cheap local test target for the path; otherwise
   say why not.
3. Make the smallest change that fixes the root cause. No unrelated cleanup, no edits to the
   verify skill, no weakened tests; a deleted or renamed test gets a stated reason. Prefer existing
   code and the standard library; add a package only for substantial functionality, naming why.
4. Run the profile's test script and its `Check recipe` (without one, the lint and typecheck
   scripts).

A direct shared dependency is in scope: enumerate its callers. If correcting it would change
unrelated contracts, escalate and explain instead of duplicating the logic. Stop when the change
outgrows the budget or touches more than the spec's feature and its direct dependencies.

## Record

Root cause, change, tests and what you skipped. Its last line is the outcome: `changed` when the
change is in place, `stopped` otherwise.
