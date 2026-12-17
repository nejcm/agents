Run this ticket with the `refactor-code` skill: load it first. These hold for an unattended run:

- The rules above and the protocol below override the skill. The protocol is your approval to commit,
  push and open the PR; never merge.
- Questions are never asked in this session: where the skill says to ask the user, write them to the
  question file and stop.
- Keep every report in `.tender/run/` (git ignores it).
- Record one phase per numbered step below in the phases file, plus a `review` phase for the cross-model
  review, and mark each `done` as you finish it.

Steps:

1. Clarify. If the goal or the scope is missing, write your questions to the question file and stop.
2. Pin behavior first: run {{verify}} before you change anything and add a test for any behavior the change
   could touch that no test covers.
3. Refactor in small steps, running the tests after each. Behavior stays identical: no feature, bug fix
   or public API change. Run {{verify}} and make them pass. Fix the code, not the tests: never skip, weaken or delete a test.
4. Review and fix. Get a review of the diff against the ticket from a model of another family
   with `model-dispatch`; fix only the findings you confirm against the code, at most 2 rounds. If none
   is available, say so and set `reviewed` to `false` in the merge file.
5. Commit with a message that references {{id}}, in the style `git log` already uses, and only the files
   the change needs: no build output, temp files or `.tender/run/`.
