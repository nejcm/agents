Run this ticket with the `debugging` skill: load it first, and `testing-best-practices` before you write the
regression test. These hold for an unattended run:

- The rules above and the protocol below override the skill. The protocol is your approval to commit,
  push and open the PR; never merge.
- Questions are never asked in this session: where the skill says to ask the user, write them to the
  question file and stop.
- Keep every report in `.tender/run/` (git ignores it).
- Record one phase per numbered step below in the phases file, plus a `review` phase for the cross-model
  review, and mark each `done` as you finish it.

Steps:

1. Clarify. Read the ticket and the code it touches first. If the expected behavior or the way to
   reproduce is missing in a way that changes the fix, write your questions to the question file and stop.
2. Diagnose with the skill: frame the problem, reproduce it, trace it to the root cause and write what
   you proved to `.tender/run/diagnosis.md`. Change no code before the cause is supported by evidence.
3. Fix. Write a regression test that fails for the reported reason, then fix the root cause once, in the
   shared code, after grepping every caller. Make the smallest change that fully solves the ticket: no refactors, options or abstractions it did not ask for. Run {{verify}} and make them pass. Fix the code, not the tests: never skip, weaken or delete a test.
4. Review and fix. Get a review of the diff against the ticket from a model of another family
   with `model-dispatch`; fix only the findings you confirm against the code, at most 2 rounds. If none
   is available, say so and set `reviewed` to `false` in the merge file.
5. Verify on the real surface (CLI, API, UI). If the repo has a verification skill
   (`{.agents,.claude,.cursor}/skills/verify-*/`), follow it. For the PR body, note what you ran and
   what you saw: the command and its output, not "it works". If you could not verify beyond the tests,
   say so. Re-run the original reproduction.
6. Commit with a message that references {{id}}, in the style `git log` already uses, and only the files
   the change needs: no build output, temp files or `.tender/run/`. Put the diagnosis summary in the PR body.
