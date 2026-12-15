---
name: model-dispatch
description: Use when shelling out to another agent CLI (Codex, Cursor `agent`, `claude`, OpenCode, or Antigravity).
---

# Model Dispatch

The caller picks model and effort; this skill covers getting the result back
without bloating the parent's context. Check `<cli> --help` and the CLI's model
list for flags and IDs; never invent them.

## Host

- Never shell out to your own host's CLI; use its native subagents.
- Native subagents take model and effort as arguments; pass both. An omitted
  effort silently runs at the host default.
- Under T3 Code, use `delegate_task` for any provider it enables.
- `command -v` proves install, not auth. A dispatch that failed to launch is a
  blocker, not a finding.

## Model IDs

Callers name a family; resolve it to the newest release in that CLI's model
list unless the user names a release. Claude families → `claude`; Astra, Sol, Luna →
`codex`; Grok → Cursor `agent`; DeepSeek, GLM, Qwen → `opencode`; Gemini, Neon →
`antigravity`. Pass the ID explicitly and keep it on resume. If the CLI has no
equivalent for the requested effort, say so instead of taking the default.

## Artifacts

The parent reads paths and short summaries, never full transcripts.

- Fresh `ARTIFACT_DIR=$(mktemp -d)` per run, outside the working tree (or
  gitignored). Remove or disclose leftovers.
- Write the packet to `$ARTIFACT_DIR/prompt.md`, check `test -s`, pass it as the
  final quoted argument, stdin `< /dev/null`. Over 128 KiB: reference inputs by
  path instead.
- Tell the delegate to write its report to a named file in `$ARTIFACT_DIR` and
  print only a short summary. Prefer the CLI's final-message or JSON-schema
  output over parsing logs.
- Capture per run: structured stdout, stderr, exit status, session ID.
- The parent opens the report only when it needs the detail, and reads selected
  sections rather than the whole file.
- A wrapper subagent (needed when the host only spawns its own family) launches,
  waits, and returns: session ID, exit status, report path, blockers. Not the
  report body. Label it with the model doing the work.

## Runs

- Isolation: read-only for review; own worktree per parallel writer.
- Long runs go in the background; wait on the native completion notice or a
  condition loop. A report file appearing does not prove exit or success.
- Resume by explicit session ID, never "last session".
- Usage-limit error: don't relaunch on the same model; report blocked. Other
  launch failures: one retry after fixing the cause.
- Report the model and effort that actually ran.

## CLI traps

| CLI | Trap |
| --- | ---- |
| `codex` | Effort is `-c model_reasoning_effort=<level>`, not a flag. `-o <file>` writes the final message. `-s read-only` also blocks temp dirs: tests fail mid-run with `EROFS`. `exec resume` rejects `-C`/`-s`. `exec review` takes one target or a prompt, not both. |
| `agent` (Cursor) | Not the IDE `cursor` binary. Headless needs `-p --trust --force`. `EAI_AGAIN` from `agent models` is DNS, not a missing model. |
| `claude` | `--permission-mode plan` is truly read-only. `--bare` skips hooks/CLAUDE.md for clean runs. `--json-schema` for parsed results. |
| `opencode` | Effort only via `provider/model#variant`. `ask` permissions auto-reject (incl. paths outside cwd) yet the run exits OK: grep for `auto-rejecting`. |
| `antigravity` (`agy`) | `-p` takes the prompt as its value: put it last. Denied tools still return `"status":"SUCCESS"`: check `denied_actions`. No `--mode` means writable. `--add-dir` every outside path, including `$ARTIFACT_DIR`. No worktree flag. |
