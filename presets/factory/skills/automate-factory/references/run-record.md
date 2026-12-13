# Run record

Every run past the pause and Git config checks, except a silent [watch](runners.md#watch-trigger) tick,
appends one line to
`.factory/reports/runs.jsonl`, written by the run script, never the model, credential-shaped text
(the [credential pattern](enforcement.md#credential-pattern)) replaced with `[redacted]`: `entry`, `started`, `ended` (UTC), `base`,
`start_commit`, `end_commit` (the start commit when nothing was committed), `diff_stat`, `gates`
(`passed`, `env: unset <name>` from the [model environment](enforcement.md#model-environment) check, or the gate message, in order), `outcome` (`completed`, `no-change`, `published`,
`escalated`, `blocked`, `failed`, `skipped`), `reason` (the escalation reason, `ci-cap` or `ci-unknown`, `weekly-budget` for a run `skipped` at its weekly budget, `no-risk-change` for one `skipped` by its
[change trigger](runners.md#change-triggers), `base-red` for one `skipped` before its edit on a red base ([write levels](runners.md#write-levels)), `coverage-not-ancestor` for a `daily-test-coverage` run `skipped` on coverage from a commit outside the checkout, `model-unavailable` for a `failed` run whose picked CLI was missing or logged out,
`usage-limit`, `rate-limit` or `api-error` for a `failed` run whose call reported `is_error` with that cause, `detect-error` for a [watch](runners.md#watch-trigger) tick whose `detect` failed; else `null`),
`test_changes` (existing test files changed, deleted or renamed) and `dependency_change` (dependencies
disclosed), `scope`, `weighted_lines` and `instruction_change` (a pushed commit changes agent instructions), all `null` unless the gates passed, `exit_code`, `dry_run`, `calls`, `max_turns_hit` (calls that stopped at `--max-turns`), and the summed `turns`, `input_tokens`, `cache_write_tokens`,
`cache_read_tokens`, `output_tokens`, `cost_usd` (the sum of the costs the calls reported, `null` when none did) with
`cost_complete` (`false` when a call reported no cost), `trigger` (the entry's, else `null`), `events` (a
[watch](runners.md#watch-trigger) fire's event keys, else `null`), `trust` (the [author-trust filter](safety.md#steps)'s summed
`dropped`, `wrapped`, `html_comments` and `invisible` counts, `null` when it did not run), and `stages`, one per call in order: `stage`,
`cli`, `model` (`default` for the CLI default), `family` (from the model name, the CLI's name for `default`: `claude`, `opus`,
`sonnet`, `haiku`, `fable` are `anthropic`, `gpt` and `o<digit>` `openai`, `gemini` `google`, else
`unknown`), `effort`, `isolation` (`restricted`: confined to its directory, no shell;
`environment`: a shell, bounded by the environment; `weak`: reads beyond its directory, see
[CLI mapping](cli-mapping.md)), `exit`, `turns`, the four token counts and `cost_usd`, each `null`
when not reported. `issue-pipeline` adds
`items` (`id`, `outcome`, `reason`, `pr`, `start_commit`, `end_commit` (the fix, or the merged
commit verified), `diff_stat` (fixes only), `test_changes`, `dependency_change`, `scope`, `weighted_lines`, `instruction_change`, `reviews`
(`model`, the reviewer's pick, its `cli` and `family`, `verdict`, `valid`: false when the output had no verdict line)); a revert
opened after a red factory merge adds item `revert-<id>`, outcome `escalated`, reason `main-red`. Usage comes from `claude -p --output-format json`
(`num_turns`, `total_cost_usd`, `usage`) for analyze, edit, the spec-writer, the `fix-issues` stages and reviewers, and from
Codex's `turn.completed` events (`input_tokens` less `cached_input_tokens`, `cached_input_tokens` as cache reads,
`cache_write_input_tokens`, `output_tokens`; no turns or cost, so `null`, and the run's `cost_complete` is `false`), and
from Antigravity's final `result` event (`num_turns`, `usage.input_tokens`, `usage.cache_read_tokens`, `usage.output_tokens`;
no cache writes or cost, so `null`), and from Cursor's JSON (`usage.inputTokens`, `cacheReadTokens`,
`cacheWriteTokens`, `outputTokens`; no turns or cost, so `null`); a turn or
token total is `null` when any call did not report it. Agent fetch and write calls are not counted. A dry run records too, with `dry_run: true`: the file is local and smoke runs cost usage.
`agent-analytics` reads it.
