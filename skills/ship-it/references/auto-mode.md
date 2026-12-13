# Auto mode

With `--auto`, every question or decision that would go to the user (the Planner's open
questions, the plan approval, a product choice that can't be inferred) goes to delegates instead:

- **Question**: a Researcher (cross-family to the Planner when available) researches it in the
  code, with `find-docs` and by reading [`software-research`](../../software-research/SKILL.md),
  and returns the options, its pick, and the evidence. Batch all of a round's questions into one
  Researcher call.
- **Plan approval**: a cross-family Reviewer approves the plan with the answers folded in, or
  returns findings the Planner fixes (at most 2 rounds, then it is a stop).

Record each one, as it is made, in the local, never-committed file
`$(git rev-parse --git-common-dir)/ship-it/<branch>/auto-decisions.md` (every lane), and in the PR body under
`Auto decisions`: the question, the options, the pick, why, the evidence, and the commit or
phase it shaped. Pick the choice that is cheapest to undo when the evidence is even.

Still stops, as without `--auto`: irreversible actions (deleting or migrating data, publishing,
spending, external side effects, security or permission changes), a human review, `needs-human`,
step 3 escalations (../../agent-orchestration/references/staged.md), base-behaviour changes, and loop bounds. If any auto decision was recorded, the run ends as `--no-merge` would: the PR
waits for the user to review the decisions; otherwise it merges as usual.
