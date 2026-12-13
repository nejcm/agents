# Enforcement

How `assets/run.sh` and `assets/issue-pipeline.sh` enforce [safety.md](safety.md). Fixed in the
scripts; setup fills nothing here.

## Credential pattern

Credential-shaped text, which gates block, `sendable` checks in every final body and the
[run record](run-record.md) redacts: `sk-ant-`, OpenAI `sk-`, Google `AIza` keys, GitHub `ghp_`,
`gho_`, `ghu_`, `ghs_` (40-character and the stateless `ghs_<app id>_<JWT>` shape,
<https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github>),
`ghr_` and `github_pat_` tokens.

## Author trust

Every string loses HTML comments (an unclosed `<!--` to the end), Unicode tag characters (U+E0000
to U+E007F), zero-width characters (U+200B to U+200D, U+2060, U+FEFF) and bidi controls (U+061C,
U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069).

## Model environment

The check unsets each exported variable whose name contains `TOKEN`, `SECRET`, `PASSW`,
`CREDENTIAL` or `KEY`, or the word `AUTH`, `PAT` or `AUTHORIZATION` (any case), or whose whole
value is a key (the [credential pattern](#credential-pattern)), or that holds a URL with a password
(`scheme://user:pass@`). It records `env: unset <name>` once per run in `gates`. A `KEY` right
before a final `_FOREGROUND`, `_BACKGROUND`, `_BOLD`, `_FAINT`, `_ITALIC` or `_UNDERLINE` (style
settings such as gum's `GUM_LOG_KEY_FOREGROUND`) does not count; the rest of the name and the value
still do. Exempt: the script's `GIT_CONFIG_KEY_<n>`, the CLI's own `cli_env` list (unset already)
and, for agent fetch and write through MCP, the `${VAR}` names in the source's `<prefix>.mcp.json`,
which Claude Code expands for the MCP server; that agent has no built-in tools to read them. Unset
rather than fail: the test command and publish may need the variable and keep it, and the model
never sees it either way; a read-only one blocks the run.

## Merge levels

At `merge`, a PR marked ready is also recorded in `fix-issues/merges.tsv` with its entry, verdicts
and disclosures, and a later run of that entry squash-merges it with `gh pr merge --squash
--match-head-commit <gated commit>` only when, checked model-free in that run, the PR is open, not
draft, on `factory/fix-<id>` into `<base>` from this repo, its head is still the gated commit, the
recorded verdicts and disclosures still pass the current `reviewers` and `needs_human`, the PR's
files (`gh pr diff --name-only`) hold no agent instructions at `<base>`, `mergeable` is
`MERGEABLE`, the commit's CI rollup is `SUCCESS`, `merge_level` is still `merge`, and
`.factory/pause` is absent. Pending CI or mergeability waits for the next run; any other failure
drops the PR from factory merging with a "needs a human" line in the report.

## Revert

Each later run checks the CI rollup of every factory merge commit on `<base>`. `SUCCESS` closes
it; `FAILURE` or `ERROR` opens a revert PR (`git revert` on the fetched `<base>`, the same gates and
publish, always draft, on `factory/revert-<id>`), records the item `escalated` `main-red` and says
"needs a human" in the report. A revert starts only with time left in `run_minutes` for two test
runs and, with a `Check recipe`, the check; else it waits for a later run. When the branch was
pushed but its PR did not open, the item stays `merged` and the next run opens the draft PR for
that same commit from the saved body (`items/<id>/revert-body.md`, `revert-commit`), with a "needs
a human" line each run; a revert that failed before the push is still recorded `reverted` with
`revert PR none`. Only `factory/fix-<id>` heads recorded as approved can merge. An unknown merge
commit (failed lookup, merge queue) is looked up again on every later run until CI on it is green
or red; the fifth failed lookup adds a "needs a human" line. A PR found closed unmerged leaves
monitoring with one report line (`closed` in `merges.tsv`).

## PR fates

Each non-dry `issue-pipeline` run looks up, with `gh pr view` and `git log` on the fetched
`<base>`, every PR in `linked.tsv`: open, merged by the factory (a `merged` row in `merges.tsv`),
merged by a human (any other merge), closed unmerged, or reverted (a later commit carrying `This
reverts commit <merge commit>`, `Revert "<title>` or `Reverts <repo>#<n>`), plus a count of
change-request reviews by authors not ending in `[bot]`. Rows go to `fix-issues/fates.tsv`.
`pushed.tsv`, `linked.tsv`, `tickets.tsv`, `merges.tsv` and `fates.tsv` under `fix-issues/` must be
regular files or absent, checked before any stage or write and again before each item
([state](catalog/issue-pipeline.md#state-draft-pr)).
