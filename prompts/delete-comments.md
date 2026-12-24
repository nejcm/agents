---
description: Audit and delete code comments by category, move the decisions that matter to ADRs, then consolidate the ADRs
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
- Decision Record: move it into an ADR only if it passes the ADR bar below, extending an existing ADR before writing a new one. A reason or trap that matters at one place stays there as a comment of one or two lines

## ADR bar

A decision belongs in an ADR only when all three hold: it is hard to reverse, it would surprise a reader without context, and it was a real trade-off.

## Consolidate the ADRs

After the comments are done, review every ADR in the repo, old and new. Aim for fewer, shorter records that a reader will actually read.

- Check each claim against the code first. Fix or drop what is no longer true.
- Merge records that cover one decision or always change together. Do not group unrelated decisions just to lower the count.
- Move what fails the bar to where it is used: a short comment at the line, or the contributor or conventions doc. Delete what the code, types, tests or other docs already say.
- Shorten each record to the context, the decision and the reason, a few sentences where that is enough. Keep rejected alternatives and consequences only when they would stop someone from undoing the decision.
- Keep the numbers of surviving records and leave gaps. Update the index and every link or mention of a merged or removed record.
- If the repo says accepted ADRs are not edited, follow it: mark records superseded instead of rewriting or deleting them.

No decision or reason may be lost silently: list each old ADR and where its content went.

## Finish

- Do not add a lint rule, test or script that bans or counts comments: new comments stay allowed when the code needs one
- Report the number of ADRs and their total words before and after
- Estimate for me how many lines of code we'll shed by deleting all comments
