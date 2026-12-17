Run this ticket with the `security-audit` skill: load it first. These hold for an unattended run:

- The rules above and the protocol below override the skill. The protocol is your approval to commit,
  push and open the PR; never merge.
- Questions are never asked in this session: where the skill says to ask the user, write them to the
  question file and stop.
- Keep every report in `.tender/run/` (git ignores it).
- Record one phase per numbered step below in the phases file, plus a `review` phase for the cross-model
  review, and mark each `done` as you finish it.

Steps:

1. Clarify. If the scope (a diff, a module, a class of bug) is missing, write your questions to the
   question file and stop.
2. Audit the scope with the skill and write confirmed findings, each with evidence and impact, to
   `.tender/run/security.md`. Never print a secret or token.
3. Fix only the confirmed findings the ticket covers, each with a test that fails before the fix.
   Make the smallest change that fully solves the ticket: no refactors, options or abstractions it did not ask for. Run {{verify}} and make them pass. Fix the code, not the tests: never skip, weaken or delete a test. List other findings in the findings file; do not fix them here.
4. Review and fix. Get a review of the diff against the ticket from a model of another family
   with `model-dispatch`; fix only the findings you confirm against the code, at most 2 rounds. If none
   is available, say so and set `reviewed` to `false` in the merge file.
5. Commit with a message that references {{id}}, in the style `git log` already uses, and only the files
   the change needs: no build output, temp files or `.tender/run/`. Put the findings and what was fixed in the PR body.

Questions: ask only for a real blocker (missing access, a contradictory or ambiguous requirement, a decision
only the ticket's author can make); never guess. Work through ordinary obstacles (a failing test, a slow or
flaky tool) yourself. A question states what blocks you, the options, and which you recommend and why, so a
one-word reply can answer it.

Pull request: the PR file's title is a Conventional Commits subject; the body is a summary of the change, how
it was tested and verified, and who reviewed it.

Skipped review: if you skip the review, mark its phase `done` and retitle it `Skipped review: <short reason>`.

Other problems: fix every problem your change causes or exposes (a broken caller, test, doc or config) in
this change. Do not fix, or leave TODO comments for, any other problem you notice; list it in the findings
file (described below) instead.
