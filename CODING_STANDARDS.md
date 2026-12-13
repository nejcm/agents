# Coding standards

Prose rules in this repo's skills and what enforces each. A rule enforced by nothing that repeats moves up to a check.

| Rule | Enforced by |
| ---- | ----------- |
| Orchestrator re-reads `agent-orchestration` `references/staged.md` and the plan's phase table before every dispatch and commit | Nothing automated; the plan's run block names `staged.md`, and global `AGENTS.md` says to re-read both after compaction |
| A phase commits only with a Clean last review and a Verifier report or skip reason in its phase-table row | Nothing automated; the phase table makes a gap visible |
| Each plan phase has a `Live:` check the test suite does not cover, or a skip reason | Nothing automated; Planner and plan review |
| Re-review findings carry `caused-by-last-fix` and `adds-mechanism`; a Critical or Important `yes` stops the loop for the user | Nothing automated; `code-review` finding format |
| Reviewers run only the phase's listed checks, not concurrent full suites | Nothing automated; packet `Verify with:` |
