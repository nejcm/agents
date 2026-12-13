---
description: Audit and delete code comments by category, move decisions to ADRs, ban comments with a ratcheting lint rule
---

Take a look at every code comment in the codebase.

Categorise each comment as:

- Tautology: simply repeats what is already visible from the code
- Excuse: many comments allow the agent to get away with a hacky implementation, which then gets propagated through the code
- Stale: references code or implementation information that is no longer relevant
- Decision Record: documents an important, non-obvious decision about the code

For each comment, take this action:

- Tautology/Stale: delete the comment
- Excuse: delete the comment and file an issue to fix the hacky implementation
- Decision Record: move it into an ADR

Once this is done:

- Add a lint rule that bans new comments, to the repo's existing linter or, with none, in whatever way suits the repo best, and name which comments it still allows and why
- Take a ratchet approach, assuming not all comments will be deleted this PR
- Estimate for me how many lines of code we'll shed by deleting all comments
