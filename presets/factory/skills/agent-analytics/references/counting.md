# What is counted

**Factory runs** come from `.factory/reports/runs.jsonl`, one line per scheduled run, written by
the run script ([run record](../../automate-factory/references/run-record.md)). Per entry:
runs, dry runs, outcomes (`escalated` among them), and from runs that were not dry: item outcomes
for `issue-pipeline`, escalation reasons (`ci-cap` among them), runs and items that disclosed
existing-test changes (and how many files) or dependencies, and scopes; for every run, turns,
tokens and cost (the CLI's own estimate; runs whose cost misses a call that reported none are
counted), and for reviewed PRs, joined with
`.factory/reports/fix-issues/fates.tsv`: reviewer approve rate, agreement with the human outcome
(a human merge is agreement with approve; closed, reverted or a change request with changes; a
factory merge is not a human outcome), the same agreement per reviewer family (from each
verdict's recorded `family`), misses
(approved, then closed or reverted) and merge rates by scope; a run whose record has no usage or cost is counted as a run and listed under coverage. `--since` filters by the UTC date of the record's
start date. Factory runs are not counted again below: Claude Code and Codex calls keep no transcript, and
Antigravity conversations under `.factory/` are skipped. Gate messages,
items and commits stay in the file, never in the report.

**Sessions**: scope is this repo: transcripts whose recorded cwd is the repo root or a path under it
(worktrees inside the repo included). Sessions a host such as T3 Code launches land in the same
harness dirs and count the same way. `$CLAUDE_CONFIG_DIR` and `$CODEX_HOME` are read in addition to
`~/.claude` and `~/.codex`.

| Harness | Source | Counted | Unavailable |
| ------- | ------ | ------- | ----------- |
| Claude Code | `~/.claude/projects/<path, non-alphanumerics as ->/*.jsonl`, subagents in `<session>/subagents/`; in the repo's exact dir any recorded cwd in the repo counts (a session moved in from a scratch dir), in prefix dirs the first | tokens per API message (deduped by message id), cost from the largest `cost-state.totalCostUSD`, `tool_use` calls, `tool_result.is_error`, `system` `api_error` retries, `AskUserQuestion` calls, `pr-link` URLs, `gitBranch` | none |
| Codex | `~/.codex/{sessions,archived_sessions}/**/rollout-*.jsonl` whose `session_meta.cwd` is in the repo; `thread_source` `subagent`/`guardian_review` or a `source.subagent` object count as subagent transcripts (T3 Code marks the threads it delegates `subagent`) | the cumulative `token_count.total_token_usage` with the largest `total_tokens`, tool calls, `request_user_input*` calls, `session_meta.git.branch` | cost, failed tool calls, retries (tool output carries no structured error) |
| Cursor | `~/.cursor/projects/<path, non-alphanumeric runs as ->/agent-transcripts/**/*.jsonl`; a transcript under both the real and the symlinked checkout path counts once | sessions, `tool_use` calls | tokens, cost, failed tool calls, retries, escalations, PR links (no usage or result fields) |
| Antigravity | SQLite `conversations/*.db` (read from a private temporary copy with its `-wal`, so nothing is written beside it) under `~/.gemini/antigravity-cli/` and T3 Code's `~/.t3/userdata/providers/antigravity/*/antigravity-acp/`, whose workspace URI (`trajectory_metadata_blob`) is in the repo outside `.factory/` (factory runs); column shown only when found | tokens per `gen_metadata` record (protobuf usage fields) | cost, tool calls, failed tool calls, retries, escalations, PR links, subagents (not decoded) |

- **Cost** is the harness's own estimate (Claude Code `cost-state`), never derived from a price
  table. The report says how many sessions reported it.
- **Escalations** are questions to the user through the harness's ask tool.
- **Sessions per merged PR** counts only sessions explicitly linked to a merged PR, divided by the
  merged PRs with at least one linked session. A recorded PR URL links on its own; a session with
  no URL links by branch only when exactly one merged PR has that head branch and it is not from a
  fork. Without a link it is unavailable, never inferred from timing.
- **Scope and dedup**: recorded cwds are normalized (symlinks, `..`) before the repo check, a
  session split across files counts once (by session id), and a subagent transcript with a cwd
  outside the repo is dropped. Unreadable files are skipped and counted, never named.
- A metric with no reading (no usage record, no cost snapshot) is unavailable, not zero.
- **Format drift**: a harness with 5+ sessions in which an expected record shape (usage records,
  tool calls, `is_error` flags, `token_count`, Antigravity `gen_metadata` usage) was recognised zero times gets a drift warning, its
  dependent metrics show "unverified" instead of 0, and the script exits 3.
- Every report lists coverage per harness and the metrics it could not count.
