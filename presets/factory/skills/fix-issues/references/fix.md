# Fix and verify

A bounded fix for a reproduced item, then proof from a separate stage that the same trusted check
fails on base and passes on the patch. The fix stage is the only one that edits, and only its
checkout; the coordinator commits what it leaves.

## Gate

Fix only when all hold, checked by the coordinator:

- The repro line is `repro: outcome=reproduced` and the user confirmed the evidence shows the
  broken state.
- For a GitHub issue,
  `gh issue view <id> --repo "$repo" --json closedByPullRequestsReferences --jq '.closedByPullRequestsReferences[].number'`
  lists no PR other than this work's claimed draft; for a `<prefix>-<id>` item, triage's `ref`
  and the branch check in [Claims](../SKILL.md#claims) stand in. Another one: the user decides whether it is a
  fix artifact for [verify mode](reproduce.md#verify-an-existing-fix); never author over it.
- The profile allows agent PRs, or the user accepts a local commit as the outcome.

Unattended (`issue-pipeline` at `draft-pr`), no one confirms the evidence: the reproduced line,
an empty `closedByPullRequestsReferences` for a GitHub issue, and the claim checks are the gate;
the base-first verify stage and review of the draft stand in for the user.

## Fix

`start` is `$base_sha`, or the claimed draft's checked head. Checkout:
`git -c core.hooksPath=/dev/null -c core.fsmonitor=false worktree add --detach "$item/patch" "$start"`, detached so no
local branch collides on a retry. The stage runs [`stages/fix.md`](stages/fix.md) per
[Dispatch](../SKILL.md#dispatch) in that checkout, sized by the likely change. Inputs in
`$check`: `spec.md`, `repro.md`, `run.md`, the `debugging` skill's `SKILL.md`, and the verify
skill of `$start`. An `escalated` record ends the item per [escalate](reproduce.md#escalate).

On `fix: outcome=changed`, the coordinator commits with hooks and fsmonitor off, since the stage
could set them:

```bash
git -c core.hooksPath=/dev/null -c core.fsmonitor=false -C "$item/patch" add -A
git -c core.hooksPath=/dev/null -c core.fsmonitor=false -C "$item/patch" commit -q -m "fix: <feature> (<#id or prefix-id>)"
commit=$(git -C "$item/patch" rev-parse HEAD)
```

## Verify

A fresh verify stage, never the fix stage's session: [`stages/verify.md`](stages/verify.md) in
mode this run's fix, with `$dir=$scratch/verify` holding `base/` and `patch/` exports of
`before=$(git merge-base "$base_sha" "$commit")` and `$commit`. Inputs in `$check`: `spec.md`,
`repro.md`, `run.md`, and the verify skill of `before`.

Not confirmed: rerun the fix stage once in the same checkout with `verify.md` in its inputs,
commit, and verify again in a fresh stage. A second failure ends the item with the repro report
and no PR. Unattended has no rerun: the item ends `blocked`, and the coordinator posts the spec and
repro record as its one comment.

## Before post

The user reviews `git -C "$item/patch" diff "$before" "$commit"` and the evidence; the coordinator
does not read them. Then post per [Writes](../SKILL.md#writes).
