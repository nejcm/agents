---
name: git-workflow
description: Use when the user asks to branch, commit, push, rebase, set up stacked PRs, or untangle git state. To open or write a PR use file-pr.
category: workflow
---

# Git Workflow

## Workflow

### 1. Inspect

- **Confirm** the current branch, what is staged, unstaged and untracked, and divergence from the base branch.
- **Preserve** unrelated user changes through every step below.

### 2. Branch

- **Start** from the intended base, updated when safe.
- **Require** a clean worktree when switching risks conflicts.
- **Name** the branch per the repo's rules, else per "Branch Names".

### 3. Commit

- **Stage** only intended files and review `git diff --cached`.
- **Keep** commits atomic.
- **Run** relevant lint, types, and fast tests.
- **Write** a Conventional Commits subject that is specific and imperative (not `fix` or `update`), the motivation in the body, and linked issues or specs in the footer.
- **Never** commit secrets, credentials, or debug code.

### 4. Push

- **Run** the repo's pre-push checks ([`../agent-orchestration/SKILL.md`](../agent-orchestration/SKILL.md), "Before the first push").
- **Fetch** and compare with `origin/<base>`; for each symbol the diff adds back,
  `git log origin/<base> -S<symbol>`. A hit that removed it on purpose needs the user's call.
- **Resolve** conflicts before pushing.
- **Keep** hooks enabled unless justified.
- **Never** force-push `main` or `master`.

### 5. Pull Request

File the PR (title, body, base branch) with the `file-pr` skill.

### Updating an old branch or PR

Update the idea, not just the branch: a clean rebase does not prove the PR still belongs. Fetch the
base and the branch, check local matches `origin/<branch>`, and record that SHA as the pre-rebase
head, then ask of the commits and merged PRs since divergence:
was the problem already solved, did APIs, types or ownership change, was the touched code deleted
or moved, would landing this leave two ways to do one thing? Pick one before pushing:

- **Modernize**: goal and shape still fit, and the user asked to rebase or modernize it (otherwise merge the
  base in, or ask). Rebase (in a disposable `git worktree add --detach` if the checkout is dirty),
  resolve conflicts to keep intent and the newer invariants, check
  `git range-diff origin/<base> <pre-rebase SHA> HEAD`, run the touched area's checks, push with
  `--force-with-lease=<branch>:<pre-rebase SHA>`.
- **Rework**: the goal holds but a mechanical rebase keeps the wrong design. State the smallest
  rewrite and stop unless rework was asked for.
- **Close**: superseded or not worth it. Cite the evidence and stop; closing needs the user's OK.

Never merge, retarget, or comment on a PR unasked. When taking over someone else's branch, import
their commits onto a new branch, fix on top, keep the original authors and co-author trailers, and
link the original PR in the new one.

### Stacked PRs

For large or dependent changes that should land as a chain of small reviewable PRs, use `gh stack` instead of a single branch/PR. See [gh-stack.md](./gh-stack.md) for setup, commands, and workflow.

## Safety

- **Never** overwrite unrelated changes.
- **Never** use destructive Git commands without approval.
- **Never** push broken or unverified code; report failed checks before continuing.
- **Avoid** generated files and large binaries.

## Branch Names

Follow the repo's naming rules; this is the fallback:

```text
feature/short-description
bugfix/issue-number-description
hotfix/critical-issue
refactor/component-name
docs/update-readme
```
