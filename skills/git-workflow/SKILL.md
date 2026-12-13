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
