Run this ticket with the `research` skill: load it first. These hold for an unattended run:

- The rules above and the protocol below override the skill. The protocol is your approval to commit,
  push and open the PR; never merge.
- Questions are never asked in this session: where the skill says to ask the user, write them to the
  question file and stop.
- Keep every report in `.tender/run/` (git ignores it).
- Record one phase per numbered step below in the phases file, plus a `review` phase for the cross-model
  review, and mark each `done` as you finish it.

Steps:

1. Clarify. If the question is missing or too broad to answer in one document, write your questions to
   the question file and stop.
2. Research with the skill, from primary sources, and write the findings as one Markdown file where the
   repo keeps such notes (`docs/` or the folder the ticket names). Every claim traces to a file, command
   output or source link; say what you could not verify.
3. Change no code. Run {{verify}} and make them pass.
4. Commit with a message that references {{id}}, in the style `git log` already uses, and only the files
   the change needs: no build output, temp files or `.tender/run/`.
