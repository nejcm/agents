# Reproduce

No confirmed reproduction, no fix. The stage runs [`stages/reproduce.md`](stages/reproduce.md)
per [Dispatch](../SKILL.md#dispatch) in `$scratch/repro`, a `git archive "$base_sha"` export that is
discarded afterwards. Inputs in `$check`: `spec.md`, `run.md`, and the verify skill of
`$base_sha`.

`reproduced` goes on to [fix](fix.md); `not-reproduced` and `blocked` are reported, no fix. The
user reads the report and evidence; a correction they give reruns the stage once.

## Verify an existing fix

For verdict `fixed`. The artifact owns the fix: never edit it, add a competing patch or open
another PR. Run code only from a commit someone with write access put in `$repo`.

1. **Qualify** the projection's `ref`, model-free, and pin `before` and `after` SHAs:
   - PR `#<n>`: `gh api "repos/$repo/pulls/<n>" --jq '"\(.state) \(.merged) \(.base.ref) \(.head.repo.full_name) \(.head.sha) \(.merge_commit_sha) \(.commits)"'`.
     The base ref must be `$base`.
     - Merged: `after` is `merge_commit_sha`, and `git merge-base --is-ancestor "$after" "$base_sha"`
       must pass. `before` is `$after^1` when `after` has two parents or the PR has one commit;
       otherwise the merge strategy is ambiguous: ask the user for `before`, which must be an
       ancestor of `after` on `$base`, or report `blocked: ambiguous baseline`.
     - Open (`state` is `open`): the head repo must be `$repo`; pushing a branch there takes
       write access, so fork heads never qualify. A closed, unmerged PR never qualifies.
       `git fetch "$remote_url" "refs/pull/<n>/head"`, check `FETCH_HEAD` is the
       head SHA; `after` is that SHA, `before` is `git merge-base "$base_sha" "$after"`.
   - Commit `<sha>`: `after=$(git rev-parse --verify "<sha>^{commit}")`, an ancestor of
     `$base_sha`; `before` is `$after^1`.

   Anything else, or a failed check: `blocked: untrusted fix artifact`. Unattended
   (`issue-pipeline`), the coordinator does this step with merged PRs and commits only.
2. **Measure** in one fresh verify stage, [`stages/verify.md`](stages/verify.md) in mode existing
   fix, with `$dir=$scratch/verify` holding `base/` and `patch/` exports of `before` and `after`.
   Inputs in `$check`: `spec.md`, `run.md`, and the verify skill of `before`.

The outcome, both SHAs and the artifact link may become the run's one comment on the issue. No PR.

## Escalate

Any stage, when going on would mean guessing, ends its record with `escalated: <reason>` in place
of the outcome line, per the escalation line in `bans.md` ([Dispatch](../SKILL.md#dispatch)). The
item stops there. Attended, the coordinator shows the user the record; unattended,
`issue-pipeline` ends it `escalated` (final, never deferred) and posts the record once as the
ticket comment. A wrong journey in the trusted verify skill is fixed on the default branch, then a
fresh run starts; never patch the verify skill mid-run.
