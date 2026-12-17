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

Questions: ask only for a real blocker (missing access, a contradictory or ambiguous requirement, a decision
only the ticket's author can make); never guess. Work through ordinary obstacles (a failing test, a slow or
flaky tool) yourself. A question states what blocks you, the options, and which you recommend and why, so a
one-word reply can answer it.

Pull request: the PR file's title is a Conventional Commits subject; the body is a summary of the change, how
it was tested and verified, and who reviewed it.

Skipped review: if you skip the review, mark its phase `done` and retitle it `Skipped review: <short reason>`.

Other problems: fix every problem your change causes or exposes (a broken caller, test, doc or config) in
this change. You may also fix an existing problem you notice in passing, only if all hold:
- it is in a function or block your diff already changes;
- it needs no design, API or config decision, and one test covers it;
- the fix is about 15 lines of code or fewer, excluding tests;
- it is one of at most 2 such extras in this PR, and none after review round 1 or in a feedback round.
Never make a security or design change in passing. Name each extra in the PR body. Note a harmless or
self-healing limit in the PR body instead of fixing it. List every other actionable bug or gap in the
findings file (described below); do not fix it here and do not leave TODO comments for it.
