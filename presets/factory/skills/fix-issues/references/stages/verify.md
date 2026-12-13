# Verify

Prove whether a change fixes the spec's symptom: the same check shows the broken state on `base/`
and the expected state on `patch/`, same data and environment. The working directory holds both
exports: run and observe in it, never edit. They have no Git root: give the verify skill's helpers
the export (`pwd -P`) as the root and `$evidence` as the evidence dir; temporary files go under
`$TMPDIR`. A helper that needs a Git root or takes no root: escalate `ambiguous` naming it, since
the verify skill predates exports and needs regenerating. The stage prompt names the mode: this
run's fix, or an existing fix.

## Inputs

In `$check`: `spec.md`, `run.md` (the profile's `Run` recipe, scripts and `Feature paths`), and
the verify skill of `base/`, from which the journey is read for both exports. With this run's
fix, also `repro.md`.

## Steps

The check is `repro.md`'s steps as written, or for an existing fix the spec's steps through the
feature's journey. Before the first run, name the correct and the broken final state from the
spec; an expected dialog, loading state or setup step is not the broken state. Every run of it: bring up the export with the verify skill's launch and the
`Run` recipe's isolation, confirmed from stable markers, not window order or a title; drive the
real surface, where state inspection may confirm but never forces a state; capture each final
state (screenshot, output, log excerpt) into `$evidence/`; reset state so the next run is
independent; tear down with the verify skill's cleanup and confirm the evidence survived.

1. On `base/` first: the check twice; the broken state both times.
2. On `patch/`: the check twice; the expected state both times, the same state value
   cross-checked.
3. This run's fix only: the profile's test script and its `Check recipe` (without one, the lint
   and typecheck scripts) pass on `patch/`. A check that reports no files where `patch/` has them
   fails.
4. This run's fix only: each feature whose `Feature paths` match a changed file (one that differs
   between `base/` and `patch/`), and any other feature you find calls the changed code: its
   journey once, expected state. Sibling entry points that reach the root cause (another command,
   API or caller of the same code): the same symptom checked on each, any remaining failure
   recorded.

A compile, unit test, code review or plausible diff alone is not a pass.

## Record

Pass or fail per step, commands run and evidence paths, naming trees `base/` and `patch/`, never
a commit SHA (the coordinator records those). Its last line is the outcome:

- `confirmed`: every step of the mode passed.
- `insufficient`: broken on both; the change did not resolve the symptom.
- `inconclusive`: the baseline did not reproduce, a build could not run, or the evidence does not
  show the discriminating state. Name the half that could not be measured and claim nothing.
