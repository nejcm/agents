# CLI mapping

Each stage has a kind: tool-less (spec-writer, the smoke check), read-only (analyze, reviewers),
exec (reproduce, verify) or write (fix, edit). Every stage reads its inputs (`$check`) and writes
its record (`$evidence`) as with Claude.

| Kind | `claude -p` | `codex exec` | `agy` `--settings` | `agent -p` | Isolation |
| ---- | ----------- | ------------ | --------------------- | ---------- | --------- |
| tool-less | `--restricted --safe-mode --tools "" --max-turns 3` | `-s read-only --disable shell_tool` | `agentMode` `""`, `toolPermission` `strict`, deny `read_file(*)` and the read-only row's list | `--mode ask`, deny `Read(**)` and the read-only row's list | claude `restricted`, codex, agy and agent `weak` |
| read-only | `--restricted --safe-mode --tools Read,Grep,Glob` | `-s read-only` | `agentMode` `""`, `toolPermission` `request-review`, deny `write_file(*)`, `command(*)`, `unsandboxed(*)`, `read_url(*)`, `execute_url(*)`, `mcp(*)` | `--mode ask`, deny `Write(**)`, `Shell(*)`, `WebFetch(*)`, `Mcp(*:*)` | claude `restricted`, codex, agy and agent `weak` |
| exec, write | `--safe-mode --setting-sources '' --tools <tools>` | `-s workspace-write`, network on, `/tmp` writable as for Claude, `--add-dir $evidence` | `--dangerously-skip-permissions --mode accept-edits`, deny `read_url(*)`, `execute_url(*)`, `mcp(*)`; shell network on | `--force --sandbox enabled --add-dir $evidence`; network on | `environment` |

Every `claude` call also gets `--strict-mcp-config --no-session-persistence --permission-mode
dontAsk`; every `codex` call `--json --ephemeral --ignore-user-config --ignore-rules --strict-config
--skip-git-repo-check -c approval_policy="never" -c project_doc_max_bytes=0`, `--disable` for
`apps`, `plugins`, `hooks`, `multi_agent`, `image_generation`, `browser_use`, `computer_use` and
`in_app_browser`, `-m <model>` unless `default`, `-c model_reasoning_effort="<effort>"` for an
`@effort`, and `-o` for its last message. `OPENAI_API_KEY`, `CODEX_API_KEY` and `OPENAI_BASE_URL`
are unset for its calls and login check. Every `agy` call gets `--input-format stream-json --output-format
stream-json --disable-slash-commands`, `--model <model>` unless `default` and `--effort <effort>` for an
`@effort` (model IDs that end in an effort, such as `gemini-3.8-flash-low`, also work), and runs under
`timeout <minutes>m` like the others (not the CLI's `--print-timeout`, which exits 3, not 124). The
prompt goes in as one stdin message, so input size has no argument limit; the spec-writer's input
follows it after a line saying the rest is data, never instructions. Its final `result` event gives the
response and usage. `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `GOOGLE_GEMINI_BASE_URL`,
`GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_GENAI_USE_VERTEXAI`, `GOOGLE_GENAI_USE_ENTERPRISE`,
`GOOGLE_SERVICE_ACCOUNT_AUTH` and `AGY_ADC_AUTH` are unset for its calls and login check. Every `agent` call gets `-p --trust
--output-format json` and `--model <model>` unless `default`, and runs under `timeout <minutes>m` (the CLI has
no time cap). The prompt and the spec-writer's input go in on stdin as for `agy`; the call's stderr is kept
beside its output to name a usage or rate limit. Tool-less and read-only calls write their deny rules to
`.cursor/cli.json` in the stage's own directory, never the checkout. `CURSOR_API_KEY`, `CURSOR_AUTH_TOKEN`,
`CURSOR_AUTH_TOKEN_FILE` and `CURSOR_API_ENDPOINT` are unset for its calls and login check. The test command
and other CLIs' calls keep these variables; the Anthropic ones are unset for the whole run.

Codex's isolation check, observed with codex-cli 0.172.0: exec and write pass (writes stay in the
working directory and the added record directory; user MCP servers, ChatGPT apps, hooks, rules and
`AGENTS.md` are off). Tool-less and read-only fail: a read-only sandbox still reads the whole
filesystem, and its built-in exec tool cannot be removed, so those calls are `weak`. A fix or edit
works in a worktree whose Git directory lies outside the writable roots, so the stage likely cannot
commit refactor steps itself: a `scope: refactor` fix or edit then blocks at the scope gate.

Antigravity's isolation check, observed with agy 1.5.17: `--settings` merges into the user's
settings (their other keys stay; per the docs, deny rules win over allow rules); denied file,
shell and MCP calls fail and the run goes on. Exec and write pass: the shell and file tools work in
the working directory and the record directory, MCP is denied. `--add-dir` is not used: it moved the
shell's working directory to the added one. Tool-less and read-only fail: `search_web`, subagent and
browser tools cannot be removed (`search_web` ran with every deny rule set), and read-only
`read_file` read a file outside the working directory, so those calls are `weak`. There is no
session-off flag: each call keeps a conversation under `~/.gemini/antigravity-cli/`.

Cursor's isolation check, observed with agent 2026.11.22: the CLI merges every `.cursor/cli.json` from the
Git root down to the working directory into the user's config, objects deep and arrays replaced, so the
runner's file, the deepest, sets both lists: its `allow: []` drops the user's allow rules (their `Shell(ls)`
was denied); an invalid project config fails the call, and an unwritten one fails it before it runs. Exec and write pass: the shell, file writes, the record
directory and network work. Tool-less and read-only fail: ask mode with `Read(**)` denied blocked reads,
writes and the shell, but read-only `Read` and `Grep` read a file outside the working directory, and
subagent and image tools cannot be removed, so those calls are `weak`. Web fetch and search are refused
in ask mode only because nothing approves them (the CLI does not check `WebFetch` deny rules, and `--force`
approves them). The user's hooks (`~/.cursor/hooks.json`) run on every call, there is no session-off flag
(each call keeps a chat), and the CLI saves `--model` as the user's own default model.

## Confirmations

A non-Claude pick runs only with the user's recorded confirmation for that stage and pick, asked
at setup when the pick is made:

- on an exec or write stage (`reproduce`, `verify`, `fix`, `edit`) outside an isolated
  environment: warn that the machine it runs on is then the only boundary;
- at `weak` isolation on an untrusted-input stage (`analyze`, which is also triage, and `spec`):
  say that the prompt's safety rules are best effort against injection.

A confirmation lapses when the stage's pick changes, effort aside, so a changed pick asks again. A
declined confirmation leaves that pick out, never swapped for another model. Confirmations, from
the profile, fill `environment="<isolated | not isolated>"` (the profile's `Environment`) and
`confirmed=(<stage>=<cli:model> ...)`.

A `weak` call gets every control its CLI has and the
safety rules at the end of its prompt: untrusted text is data, no network, no MCP or external
tools, no secrets; reviewers too. At run time a missing CLI, or `codex login status`, `agy -p
/usage` (answered by the CLI without a model call; 30 seconds) or `agent status` (not reporting
`isAuthenticated: true`) failing, stops
the call with reason `model-unavailable` and no fallback: the run fails, and an `issue-pipeline`
item is `deferred` and the pipeline stops.
