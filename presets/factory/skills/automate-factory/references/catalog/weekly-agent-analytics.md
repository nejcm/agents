# Weekly agent analytics

- **Trigger**: weekly, Monday 07:00.
- **Requires**: this repo's transcripts on the runner's machine; `agent-analytics` installed (it
  ships in this preset and is found only after `ulis install`; see
  [loading other skills](../../../setup-factory/SKILL.md#loading-other-skills)); `python3`. `gh` optional (sessions per merged PR).
  `curl` and a run-log URL with its bearer token in the job's environment, optional (another
  runner's runs).
- **Runners**: local.
- **Input**: counter fields only; no model runs and no text is read. With a run-log URL, its
  [run-log](../../../agent-analytics/references/run-log.md) lines for the week.
- **Writes**: `.factory/reports/<date>-agents.md` only.
- **Write levels**: report.
- **Steps**: `skills=("<skill-path:agent-analytics>")`; fetch none; analyze is the parser. Every
  command's status reaches `set -e`, and the report comes from this run's view:

  ```bash
  analyze() {
    local since merged=() runs=() log="<run log url>"
    since=$(python3 -c 'import datetime as d; print(d.date.today() - d.timedelta(7))')
    if gh pr list --state merged --limit 200 --json url,headRefName,isCrossRepository \
      > "$view/prs.json"; then merged=(--merged "$view/prs.json"); fi
    if [ -n "$log" ] && [ -z "${<token var>:-}" ]; then echo "run log skipped: <token var> is not set" >&2
    elif [ -n "$log" ] && curl -fsS --max-time 60 -G -d "since=$since" -H @- "$log" > "$view/run-log.jsonl" \
      <<< "Authorization: Bearer ${<token var>}"; then runs=(--runs-log "$view/run-log.jsonl"); fi
    python3 "$view/skills/agent-analytics/scripts/agent_analytics.py" \
      ${merged[@]+"${merged[@]}"} ${runs[@]+"${runs[@]}"} --since "$since" > "$view/report.md"
    test -s "$view/report.md"
    mv "$view/report.md" ".factory/reports/$day-agents.md"
  }
  ```

- **Choices**: none; it has no model, so no model picks. `<run log url>` and `<token var>` come from
  the profile's `Run log` line (for none, an empty URL and `RUN_LOG_TOKEN`, never read; an
  unreachable or slow server leaves the section out, like a failed `gh`, and so does an unset
  token var, with a one-line note on stderr). `curl -G` appends
  `since=<YYYY-MM-DD>` to the URL's query; a server may ignore it, since the parser filters by
  `--since` too. The token itself is never written: the
  user puts it in the job's environment, and the header goes to `curl` on stdin, not argv.

## Prompt

None: the parser is the whole run. `.factory/automations/weekly-agent-analytics.md` is not written.
