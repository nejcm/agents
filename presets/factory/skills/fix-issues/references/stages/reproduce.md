# Reproduce

Show the exact symptom twice through the app's real surface, driven by the repo's verify skill.
The working directory is an export of the base commit: run and observe in it, never edit.
It has no Git root: give the verify skill's helpers it (`pwd -P`) as the root and `$evidence` as
the evidence dir; temporary files go under `$TMPDIR`. A helper that needs a Git root or takes no
root: escalate `ambiguous` naming it, since the verify skill predates exports and needs regenerating.

## Inputs

In `$check`: `spec.md`, `run.md` (the profile's `Run` recipe and scripts), and the verify skill
(`.cursor/skills/verify-<app>/SKILL.md` and `features/<feature>.md`).

## Steps

1. **Bring up** the app with the verify skill's launch and the `Run` recipe's isolation. Confirm
   it is the right app, data set and feature state from stable markers, not window order or a
   title.
2. **Name** the correct final state and the broken final state from the spec before acting.
3. **Drive** the feature's journey through the real surface: clicks, typing, navigation, CLI
   calls, HTTP requests, whatever the surface is. State inspection may confirm an observation; it
   never injects or forces the symptom.
4. **Observe** the broken final state, capture it (screenshot, output, log excerpt) into
   `$evidence/repro/`, and cross-check one real state value when the surface allows.
5. **Reset** enough state to make a second attempt independent, then repeat 3 and 4. Confirmed
   means the same broken state twice. An expected dialog, loading state or setup step is not the
   symptom.
6. **Tear down** with the verify skill's cleanup and confirm the evidence survived it.

At most three attempts at the path within the budget.

## Record

The record file the stage prompt names holds the exact steps and commands run (the check verify
will rerun), both final states, the state value and evidence paths. Its last line is the outcome:

- `reproduced`: the broken state, twice.
- `not-reproduced`: the path ran and the expected state appeared.
- `blocked`: the feature map, launch, data or a precondition was missing; say which above the
  line. Never substitute a unit test, source reading or a forced state for the surface.
