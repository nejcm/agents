# Run-log format

The format `agent_analytics.py --runs-log <file>` reads: the runs of another runner (one that
works tickets in its own sessions), so the weekly report counts them beside the factory's own
`runs.jsonl`. The factory owns this format; a runner conforms to it or ships an export that does.

## Schema 1

NDJSON: one JSON object per line, one line per finished run (an attempt at a ticket, once its
outcome is known).

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `schema` | integer `1` | yes | this format's version |
| `finished_at` | string, ISO 8601 with `Z` or an offset | yes | when the run's outcome was known |
| `repo` | string `<owner>/<name>` | no | the repo the run worked on |
| `merged` | boolean | no | the run's change merged |
| `parked` | boolean | no | the run stopped to wait for a human |
| `cost_usd` | number or `null` | no | what the run cost, as its runner reported it |

Readers ignore any other field, so a runner may send its own beside these. A line that is not a
JSON object is ignored; one with another `schema` (`1` must be a JSON integer) or no valid
`finished_at` (a time without an offset included) is skipped and counted in the report.

```json
{"schema": 1, "finished_at": "2026-11-23T09:00:00Z", "repo": "acme/web", "merged": true, "parked": false, "cost_usd": 0.5}
```

## Report

A "Run log" section: per ISO week of `finished_at` in UTC, the runs, merged and parked counts and
the summed `cost_usd` (`unavailable` when no run in the week has one), then the repos named. With
`--since`, a run counts when its UTC finish date is on or after that day. A missing or unreadable
file fails the run.

A breaking change to a field gets a new `schema` number; adding an optional field does not.
