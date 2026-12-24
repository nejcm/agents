---
description: Mine the last 30 days of agent sessions for slow or needlessly blocked work, then fix the causes one at a time
---

# Agent friction audit

Go through my entire agent history on this machine over the last 30 days and find where work was inefficient or blocked for arguably silly reasons: where agents took longer than you would expect. Go deep. Then we go through the cases step by step and make working with agents in this repo better.

Read-only until we pick a case to fix.

## Collect

- Find every harness's transcripts (Claude Code, Codex, Cursor, OpenCode, Antigravity and whatever else is here), subagent transcripts included. Keep the sessions that worked on this repo, its worktrees included.
- Parse them with scripts, not by reading whole files. Reuse the repo's analytics tooling if it has any.
- Report coverage: sessions found, sessions analyzed, and what could not be read or was already deleted by retention.
- Transcripts can hold secrets and personal data. Keep extracts in a temporary or ignored directory, and quote only the lines a finding needs, with secrets redacted.

## Find

Rank sessions by signals, then read the worst ones:

- Wall time, turns and tokens far above what the task deserves. Subtract time spent waiting for me.
- The same command, search or file read repeated; retries of a failing call with nothing changed.
- Permission prompts, denied calls, sandbox or auth failures, missing tools or dependencies.
- Slow builds, tests, installs and hooks; hangs, timeouts, polling and sleeps.
- My corrections and interruptions, and work that was redone or thrown away.
- Rules, skills or docs that were wrong, contradictory, missed, or forced needless steps.
- Time spent rediscovering something the repo could have stated once.

For each suspect, write what a competent agent should have needed, then what happened. If the slowness was justified (a hard problem, a real safeguard doing its job), drop it.

## Report

Group cases by root cause and rank by time lost × how often it recurs. For each:

- What happened, with session ID and date, and the few lines that show it.
- Expected against actual time or turns, and whether that is measured or your estimate.
- Root cause, and the smallest fix. Prefer a code, config, script or lint fix over another line of agent instructions.

## Walk through

Present the ranked list, then take one case at a time: confirm the cause, agree the fix, apply it, and show it works by replaying the step that was slow. Ask before changing anything outside this repo.
