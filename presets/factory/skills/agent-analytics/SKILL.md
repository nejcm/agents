---
name: agent-analytics
description: Count a repo's agent sessions, tokens, cost and failures from local transcripts
category: workflow
disable-model-invocation: true
---

# Agent analytics

Totals for this repo's agent work, counted by
[`scripts/agent_analytics.py`](scripts/agent_analytics.py): factory run records first, local
transcripts second. The script reads only counter and structural fields and prints a Markdown
report. No transcript or record text enters the report or your context. Run from the repo root.

## Run

1. **Period**: all history by default; for a recurring report pass `--since <YYYY-MM-DD>` (the
   period's first day). It filters by transcript modification time, from local midnight: a Claude
   Code session counts whole when its transcript or any of its subagent transcripts is in the
   period, an Antigravity conversation when its database or a non-empty `-wal` is.
2. **Generate**: fetch merged PRs only if `gh` succeeds, and replace the report only after the
   script succeeds, from per-run temp files, so a failure or an overlapping run never leaves an
   empty or partial report:

   ```bash
   mkdir -p .factory/reports .factory/tmp
   [ -e .factory/tmp/.gitignore ] || echo '*' > .factory/tmp/.gitignore
   prs=$(mktemp .factory/tmp/merged-prs.XXXXXX) report=$(mktemp .factory/tmp/agents.XXXXXX)
   merged=()
   gh pr list --state merged --limit 200 --json url,headRefName,isCrossRepository \
     >| "$prs" && merged=(--merged "$prs")
   rc=0
   python3 <skill-dir>/scripts/agent_analytics.py "${merged[@]}" [--since <date>] >| "$report" || rc=$?
   if [ "$rc" = 0 ] || [ "$rc" = 3 ]; then mv "$report" .factory/reports/<YYYY-MM-DD>-agents.md; fi
   rm -f "$prs" "$report"
   echo "agent_analytics exit $rc"
   ```

   Without `gh` or a GitHub remote the report marks sessions per merged PR unavailable.
   With another runner's run log, NDJSON in the [run-log format](references/run-log.md), saved
   to a temp file, add `--runs-log <file>`: a "Run log" section counts runs, merged, parked and
   reported cost per ISO week of `finished_at`. The user fetches it; never ask for or handle a
   token it needs.
   `<skill-dir>` is this skill's resolved directory. Needs `python3` (3.8+), standard library only.
3. **Ignore rule**: if `git check-ignore -q .factory/reports/x` fails, propose adding
   `.factory/reports/` to `.gitignore` and apply it only after the user confirms.
4. **Drift**: exit 3 means the report was written but has a "Format drift" section; follow
   [Repair on drift](#repair-on-drift) before replying.
5. **Reply** with the report path, the totals table, and the coverage lines. Never open
   transcripts to explain a number; this skill reports counts only. For why sessions went wrong,
   point to the `retro` skill.

Read [`references/counting.md`](references/counting.md) when a number needs explaining or on
exit 3: what each harness and the factory run records count, and what stays unavailable.

## Rules

- Never print, quote or summarize transcript text, prompts, tool inputs or outputs, and never
  write paths outside the repo into a report. If a number needs explaining, say it needs a
  `retro`, not a transcript read.
- Never patch numbers by hand; a wrong count is fixed in the parser.
- Tests: `python3 -B -m unittest discover -s <skill-dir>/tests` (Python 3.9 or later).

## Repair on drift

1. Pick ONE recent in-repo transcript of the drifted harness and print its structure only:
   `python3 <skill-dir>/scripts/agent_analytics.py --shape <file>`. It opens only the containers
   the parser reads (top level, `message`, its `content` blocks, `usage`, `payload`, `info`,
   `total_token_usage`, `git`) and prints their keys and value types; every other object or list
   prints as its type, unknown `type` values and ID-like keys (a second digit, 15 lowercase or 6 capital letters in a row) as `?`. Never read the file any
   other way. Antigravity databases are protobuf in SQLite; `--shape` does not read them, so an
   Antigravity drift stays "unverified" until the parser is updated from a synthetic fixture.
2. Find the new name or nesting for the missing shape. Extend the parser to accept it and keep the
   old shape supported.
3. Add a synthetic fixture for the new shape (made-up values) and a test in [`tests/`](tests/);
   run the tests.
4. Rerun the report, show the user the diff, and do not commit unasked.
5. If the new shape cannot be identified confidently, change nothing: leave the metric
   "unverified" and say so.
