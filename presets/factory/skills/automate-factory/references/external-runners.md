# External runners

Optional. Another runner, one that watches a label, works each ticket in its own session and opens
the PR, may fix this repo's issues. The profile's `Interview` section records it, and without
these lines nothing here applies:

- `- Executor: external (<source>)`: that runner fixes this repo's issues, so `issue-pipeline` must
  use flow `handoff`; `fix` and `repro-only` fail the run. Read at run time.
- `- Hand-off labels: <label,label> (<source>)`: what flow `handoff` adds to an issue so the runner
  picks it up; filled into `issue-pipeline` as `<handoff labels>`.
- ``- External branches: `<prefix>` (<source>)``: the head-branch prefix of the runner's PRs;
  `pr-babysitting` leaves them alone. Read at run time.

- **Ticket spec**: an entry with a `Ticket` section may run as a recurring ticket the external
  runner files and works, instead of an oncue job, at the user's choice. The entry then gets no
  `.factory/automations/<entry>.sh`, no oncue job and no smoke run, and its cost is in the runner's
  run log ([run-log format](../../agent-analytics/references/run-log.md)), not in `runs.jsonl`.
  Write `.factory/tickets/<entry>.md`:

  ```markdown
  # <title>
  Labels: <label>, <label>
  Period: <day | week>

  <body>
  ```

  The first line is the title; `Labels` (comma-separated, default `factory-<entry>`) are the labels
  the ticket is filed with, besides any the runner adds to make it ready; `Period` is `day` or
  `week`; after one blank line, the body is the entry's `Ticket` section with its placeholders
  filled. The runner files one ticket per period: key `<entry>:<first day of the period>` (UTC
  `YYYY-MM-DD`, weeks start on Monday), title `<title> (<period> of <first day>)`. How the runner
  reads the file is in its own docs. Print for the user, without running it,
  `gh label create <label> --repo <owner/repo>` for each label, and record the entry's runner as
  `external ticket .factory/tickets/<entry>.md`.
- Entries without a `Ticket` section stay on oncue.
