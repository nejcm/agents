# Runners

Where an entry runs and what gets written for it. The prompt always lives in
`.factory/automations/<entry>.md`, copied from the entry's `Prompt` with placeholders filled.
Paths in prompts are relative to the run's view: `repo/`, `input/`, `skills/<name>/`.

Runs are local only and use the runner identity's existing subscription login of each picked CLI
(`claude`, and `codex`, `agy` or `agent` where picked); no API key or token secret. Tell the user to check their plan's terms for unattended use; these runs
draw on the plan's usage limits. A self-hosted GitHub Actions runner on the user's own machine is
possible but not provided: the factory ships no workflow template. A factory step the user puts in
a workflow writes no `actions/cache` and turns off setup actions' caching explicitly (some cache by
default, e.g. `actions/setup-node` unless `package-manager-cache: false`, `actions/setup-go` unless
`cache: false`), or keys its cache under a `factory-` prefix, so no release or publish job restores
what a run wrote ([Clinejection](https://simonwillison.net/2026/Mar/6/clinejection/)).

## Analyze command

Every runner uses the isolated command in [`safety.md`](safety.md#steps). Before offering a
runner, check its Claude Code has the flags (`claude --help` lists `--restricted`, `--safe-mode`,
`--no-session-persistence`). Managed policy (settings files and drop-ins, OS or server policy,
managed plugins) survives `--safe-mode` and has several sources, so it is a precondition the
user confirms: no managed hooks or managed plugins apply to the runner's identity, and, for
agent fetch and agent write, no managed permission allow rules for MCP tools and no managed auth
setting (`apiKeyHelper`, provider or token env). Unconfirmed means analyze, or agent fetch and
write, is
unavailable there. Record both in the profile's runner line.

## Local: oncue job

Copy [`../assets/run.sh`](../assets/run.sh) to `.factory/automations/<entry>.sh`, fill `<base>`
with the default branch, `<level>` with the chosen write level, `<owner/repo>` with
`gh repo view --json nameWithOwner`, `<gh path>` with the path on the probe's passing `gh` line, `<turns>` and `<minutes>` (script and job spec) with
the profile's per-run caps (see [Budgets](../SKILL.md#rules)), `<weekly usd>` with its per-week
budget in USD (empty for none), `models` with the entry's [model picks](#models), `skills` (the
`skills=()` of `skills=() consumed=()`, keeping `consumed=()`) with the skill dirs the prompt loads plus the entry's extra skills (a project skill as its repo-relative
path, so it is read from the tracked snapshot; an installed one as its absolute resolved dir; no
two with the same directory name), and the step functions from the entry (the `fetch() { :; }` stub
replaced by the fetch functions and a `fetch()` calling them), `chmod +x`. Each extra
skill also gets one line at the end of the entry's prompt and edit prompt: `Also follow
skills/<name>/SKILL.md where it applies.` For `issue-pipeline` at `draft-pr`, its directory name
also goes into `extra_skills`, and the script adds that line to each reproduce, fix and verify
stage and reviewer prompt, with the skill copied into the stage's inputs (the tool-less
spec-writer reads no skills). A [stage skill](#stage-skills) goes into `skills` the same way.
These values come from the profile and the entry's choices; the profile is the source of truth,
so a changed value regenerates the entry ([re-run](../SKILL.md#re-run)).
`repo/` and fetch's `git` reads use the local `<base>` branch, as fresh as the user's last pull;
the prompt states its SHA.
Then write the job spec to `.factory/automations/<entry>.job.json`, with absolute, normalized paths
(no `..`: systemd rejects such a `log` path and sends the output to the journal), and
propose it as a diff:

```json
{
  "namespace": "factory-<repo>",
  "name": "<entry>",
  "description": "factory <entry> for <repo>",
  "command": ["<bash>", "<repo-root>/.factory/automations/<entry>.sh"],
  "cwd": "<repo-root>",
  "log": "<repo-root>/.factory/automations/<entry>.log",
  "schedule": <schedule>,
  "timeout": <minutes>
}
```

On macOS, oncue's launchd backend refuses `timeout`, so the spec omits it: model calls and test
runs keep their own `timeout`, but nothing bounds the whole run.

`<bash>`: the absolute path on the `bash` line of [step 1](../SKILL.md#steps)'s probe, as printed, not
resolved (Homebrew's link survives `brew upgrade`), so the job does not depend on which `bash` its `PATH`
finds first.

`<oncue>` is `<js> <skill dir>/assets/oncue.mjs`, `<js>` the absolute path on the probe's `node`
(18.3 or later) or `bun` line, as printed, never the bare name: the first `node` on `PATH` can be
the broken shim or old version the probe skipped. `<skill dir>` is this skill's resolved directory; run without arguments it prints its usage. Never read the
bundle. `<oncue> render <spec>` prints the scheduler files a spec makes, changing nothing. `<oncue>`
needs node or bun only to install and manage jobs: the scheduled job runs `[<bash>, script]`, though
npm-installed Codex still needs node on the job's `PATH`.

`<repo>`: `<name>-<hash>`, so two checkouts get different namespaces. `<name>` is the repo
root's directory name, lowercased, each run of characters other than `a-z` and `0-9` replaced by
`-`, cut to 16 characters, leading and trailing `-` removed (empty: `<repo>` is `<hash>` alone);
`<hash>` the first 6 characters of `git rev-parse --show-toplevel | tr -d '\n' | sha256sum` (`shasum -a 256` where
`sha256sum` is missing, as on older macOS). A
namespace holds 31 characters.

`<schedule>`: the entry's schedule ([per-entry settings](../SKILL.md#steps)) as an oncue schedule,
local time: `{"kind": "interval", "minutes": <n>}`, or `{"kind": "calendar", "at": [...]}` with one
`{"weekday", "hour", "minute"}` or `{"day", "hour", "minute"}` entry per slot (`weekday` `mon` to
`sun`; omitted `weekday` and `day` mean every day, omitted `hour` every hour). "Daily, 08:00 on
weekdays" is five entries, `mon` to `fri` at `hour` 8, `minute` 0; "hourly on weekdays, 09:00 to
18:00" one entry per weekday and hour. A schedule neither can express gets the nearest one, shown to
the user. A [watch](#watch-trigger) entry: `{"kind": "interval", "minutes": <interval>}`.
On launchd, an interval that divides 60 fires on the clock (minutes 0, n, 2n and so on of each hour), so
the first fire can come sooner than n minutes after install; any other interval counts from install.

`<minutes>` in the spec's `timeout` is the per-run minutes; for
`issue-pipeline` at `draft-pr`, the entry's `run_minutes` plus 10, while the script keeps the per-stage `<minutes>`. oncue accepts 1 to
10080.

After the user confirms, the [smoke run](#smoke-run) installs it, and after a pass:
`<oncue> install .factory/automations/<entry>.job.json --capture-path <tools>`, `<tools>`
comma-separated: first the absolute paths on the probe's passing `python3`, `git` and `gh` lines
and, when Codex is picked, its `node` or `bun` line, as printed; then `claude`, `codex`, `agy` and
`agent` when picked and the Run recipe's tools, by name; and after them every tool above that is in
`/usr/bin` or `/bin`. A bare `python3` here would capture the first one on `PATH`, which can be the
candidate the probe rejected, and the job would then stop at the script's python3 3.11 guard.
The job sees no login-shell `PATH`; `--capture-path` sets one from each tool's directory in that order (an absolute
path gives its own directory, a name its first `PATH` hit), unresolved (a
version-manager wrapper dispatches on its name), then `/usr/local/bin:/usr/bin:/bin` (on macOS
`/opt/homebrew/bin` first), skipping directories already listed, so a system
directory listed early would shadow a newer `python3` or a version manager's copy; a `gh` that resolves
to anything but `<gh path>` blocks the run before any GitHub call. It prints
`installed`, or `unchanged` when the job already matches. Remove an entry with `<oncue> uninstall
factory-<repo> <entry>` (`removed`, or `not installed`).

A [workflow-wired](#change-triggers) entry gets no job spec and no oncue job: its line in the user's
workflow is its runner, removed (after the user confirms) when the entry is removed or moves to a
schedule; moving to the workflow uninstalls its job.
On a self-hosted runner whose `PATH` resolves `gh` elsewhere, it fails closed on `<gh path>`.

On Linux, user jobs stop at logout unless `loginctl enable-linger "$USER"`; say so, do not run it.
On macOS, a launchd agent runs only while the user is logged in.

Propose `.factory/automations/*.log` for `.gitignore`.

## Models

Each pick is `<cli>:<model>[@effort]`: `claude:opus@high` runs `claude --model opus --effort
high`; `claude:default` passes no `--model` (the CLI default), and no `@effort` passes no
`--effort`. Efforts: `low`, `medium`, `high`, `xhigh`, `max`. CLIs: `claude`, `codex`, `agy`
(Antigravity) and `agent` (Cursor); any other CLI is invalid. Cursor
has no effort flag: its model IDs carry the effort (`agent:gpt-5.6-sol-high`), and an `agent` pick with
`@effort` is invalid. A non-Claude pick: its flags, isolation and the confirmations it needs are in
[cli-mapping.md](cli-mapping.md). Per entry, a `default` and optional per-stage
overrides fill `declare -A models=([default]=<pick> [<stage>]=<pick> ...)`; a stage without its own
runs `default`. Stages: `analyze` and, at `draft-pr` and `pr`, `edit`; `issue-pipeline` at
`draft-pr` adds `spec`, `reproduce`, `fix`, `verify`, and `review` as its `reviewers=(...)` list,
in place of `edit`. Agent fetch and write are Claude only: they run `default` when it is a `claude`
pick, else the `claude` CLI default. The picks are the allowed set: `run_model`
builds every call from them and refuses a model not picked for its stage or an unknown stage, and a
pending merge's recorded verdicts must match the current `reviewers`. `weekly-agent-analytics` has no model.
Every counted call (analyze, edit, spec, each stage, each reviewer) runs under its timeout
(`<minutes>`; 5 for the tool-less spec-writer) and keeps at most `8 * summary_cap` bytes of its final
message (Claude's JSON output, Codex's last message, Antigravity's `response`, Cursor's `result`; the
Codex and Antigravity event streams and Cursor's JSON are not capped): a longer one is cut there and fails the call (a stage then
records `runner-error`). Minutes are the budget for every CLI; `<turns>` caps Claude calls only, since
Codex, Antigravity and Cursor have no turn cap.

## Stage skills

Setup may swap one of `issue-pipeline`'s stages (triage, reproduce, fix, verify, review), or
`new-error-triage`'s triage, for a skill the user already has, one profile line per stage
(`- <entry> stage <stage>: <skill dir>`). The skill goes into `skills` (a project skill by its
repo-relative path, so its paths, link and target join `deny` like any consumed skill) and:

- triage: the prompt's `Read skills/fix-issues/references/judge.md and apply it`
  becomes `Read skills/<name>/SKILL.md and apply it`; the rest of the prompt, with its `## <id>`
  sections and `fix-issues:` line, stays.
- reproduce, fix, verify, review: `declare -A stage_skills=([<stage>]=<name> ...)` in the
  `issue-pipeline` part of the script, `<name>` its directory name. The stage's prompt then says to
  follow that skill, copied into the stage's inputs, in place of the `fix-issues` reference (for
  review, in place of the judging sentence); the overlay, bans, the record the stage must write
  (file and last line) and `Stage: <stage>.` follow as for the built-in stage.

The record contract, every gate, write and checker, and the run script itself are never
replaced: a record without its last line ends the item `blocked`. A name not in
`skills`, or a key other than those four stages, is invalid. Only `fix` edits;
a replaced reproduce, verify or review keeps its tools.

## Change triggers

`security-review` and `maintain-verification` take a per-entry `trigger`, asked with the other
per-entry settings:

- **On a schedule** (`trigger="schedule"`): every run calls the model.
- **Only on risky changes** (`trigger="changes"`), from the oncue job at the entry's schedule: a
  model-free check first. `security-review` reviews only when its range touches the profile's
  `Risk paths` (`risk_paths`); `maintain-verification` calls the model only when a commit since
  its last successful run touched a mapped feature's `Feature paths` (`feature_paths`) or the
  verify skill. Otherwise the run is recorded `skipped` `no-risk-change`, with no model call.
- **Wired into the user's workflow**: `trigger="changes"`, started by something the user already
  runs after the default branch moves (a `post-merge` hook, a task-runner target, a step on a
  self-hosted runner) instead of an oncue job. Propose the line as a diff with the script's absolute
  path, run in the background with its output to `.factory/automations/<entry>.log`; install
  nothing outside `.factory/` without the user's consent, and never a CI job that needs a model
  API secret. Its [smoke run](#smoke-run) runs the script directly, with no oncue job.

Fill `trigger`, then `risk_paths` with the `Risk paths` globs (`risk_paths=()` when the trigger is
`schedule`) and `feature_paths` with one `[<feature>]="<glob> ..."` per `Feature paths` line. A glob
matches the whole repo-relative path and `*` crosses `/`: `auth/*` misses `x/auth/z`, so a nested
path needs a leading `*` (`*package.json`). An empty glob or an unknown trigger is invalid. A dry
run skips the
check and always calls the model, so the smoke run writes its report. `security-review` keeps its
last reviewed SHA in `.factory/reports/security-review/reviewed.sha` (a symlink or non-regular
file stops the run), written by the script only after a successful run or a `no-risk-change` skip.
`failed-ci-triage` and `pr-babysitting` take a [watch trigger](#watch-trigger) instead.

## Watch trigger

An entry whose catalog step defines `detect` may take `trigger="watch"`: its oncue job runs every
`interval` minutes (default 2) and a model-free `detect` exits at once when nothing is new. Watch
changes when an entry runs, never what it may write: the write level, destinations, gates,
credential check, size cap, pause, claims, draft default, `weekly_usd` and the loop cap
([safety.md](safety.md#steps)) still apply. `watch` on an entry without `detect` is invalid. Fill the run script's watch line, before the weekly budget check, and put the
entry's `detect` after it:

```bash
trigger="watch" daily_cap=<daily cap> window="<window>" notify=(<notify command>)
```

- `daily_cap`: fires per local day (default 6), counted from `runs.jsonl` records with `trigger`
  `watch`, `dry_run` false and `events`. At the cap the first capped tick appends `daily fire cap
  reached: <n>` to the day's report; later ticks that day are silent.
- `window`: optional, local time, `<days> HH:MM-HH:MM`, end excluded; days `daily`, `mon` to `sun`,
  ranges like `mon-fri` (`fri-mon` wraps), comma-separated; a window that ends at or before its
  start (overnight) fails the run. Outside it a tick is silent.
- `notify`: optional command; after the record it runs with `<entry>: <fire> <outcome>` as its
  last argument, under 60 seconds, its non-zero exit logged and ignored; never in a dry run.

A tick: pause, then a lock (`.factory/tmp/<entry>.lock`, a file holding the owner PID, read and
written only under `flock`; held by a live PID the tick exits 0 silently, an owner gone is taken
over with one log line; cleared in the `EXIT` trap), the window, then
`detect`, all before the weekly budget check, snapshot or any model call. `detect` runs in a
subshell with `set -e` and prints one line per new event, `<fire> <key> [<value>]` (letters,
digits, `.`, `_`, `-`; `value` defaults to `-`): `<fire>` names the fire and its report, `<key>`
the event in the seen ledger. The first fire with an unsettled event fires, with all of its
events; the rest wait for a later tick. Nothing new: exit 0, no record, log line or report. A
non-zero `detect` records one `failed` run with reason `detect-error`, unless one was recorded in
the last hour (then silent); a weekly-budget skip of a watch fire is recorded at most hourly too.

The seen ledger, `.factory/reports/<entry>/seen.tsv` (a symlink or non-regular file stops the
run), is append-only: `<key>\t<state>\t<value>\t<started>`, the latest line per key wins. A fire
appends `failed` for its events after the weekly budget check, and `done` in the `EXIT` trap only
when the run exited 0, so a crash or kill counts as an attempt. An event whose key is `done` or
`given-up` at the same value is skipped; a new value fires again. After three `failed` lines at one
value the next tick appends `given-up` and the report line `given-up: <key> after 3 failed
attempts`. `detect` may itself call `seen <key> done [<value>]` for an event it settles without a
fire. The ledger is kept when the trigger changes or the entry is removed.

Each fire writes its own report, `.factory/reports/<entry>/<date>-<fire>.md` (`-2`, `-3` and on when that
fire name already wrote one that day, as a new value at the same head does); analyze, `edit`
and the `comment` level's body check read only that fire's report (`$report_md`). The run record
adds `trigger` and `events` (the fire's keys). `FACTORY_CHECK_MODELS=1` takes the lock and skips
`detect`; `FACTORY_DRY_RUN=1` runs `detect` but ignores the window, cap and ledger and writes no
ledger line, and with no event logs `no event to analyze` and exits 0. In both a held lock fails
the run loudly instead of exiting 0.

## Prompt overlays

`.factory/automations/<entry>.<name>.local.md` belongs to the user; generation never writes it.
The run script appends it to one prompt, after the default and before the record format the
script adds, so it adds guidance only: record formats, checkers and gates still apply, and its
text reaches no command, path or destination.

| Name | Prompt it extends |
| ---- | ----------------- |
| `judge` | analyze, `<entry>.md`; at `comment` this also shapes the posted report |
| `edit` | the `draft-pr` and `pr` edit step, `<entry>.edit.md` |
| `spec` | `issue-pipeline` spec-writer, `issue-pipeline.spec.md` |
| `reproduce`, `fix`, `verify` | `issue-pipeline` stages of that name, verify mode included |
| `review` | `issue-pipeline` shadow reviewers |

No `body` overlay: PR, ticket and link bodies are assembled model-free from the stage records;
steer their wording through `edit`, `reproduce`, `fix` or `verify`.

## Write levels

`report` needs nothing more. `comment` fills `post` and `post_check` from the entry, with the
destination approved by the user: GitHub through `gh`, or a source's `Write` line per `fix-issues`
[write back](../../fix-issues/references/triage.md#write-back) (an MCP write needs
`skills=("<skill-path:fix-issues>")`). `draft-pr` and `pr` need the profile's
`Agent PR review` allowing agent PRs (`pr` also allowing non-draft ones; an edit that changes
existing tests still makes the PR a draft, per [safety.md](safety.md#steps)) and a `Test recipe` in the
profile's `Run` section (`unavailable` or missing: offer `report` and `comment` only, and say `setup-factory`'s run phase records it), and Git 2.31 or later (the run script sets config through `GIT_CONFIG_COUNT`). Fill in
the run script:

- `<remote url>`: `git remote get-url --push <name>` (it applies `pushurl` and `insteadOf` rewrites) of
  the remote whose effective push URL is `repo` on github.com, so fetch and push use that URL, not a
  name Git config can repoint. No match: stop and show the configured and effective URLs, never fill
  the raw `url`; only a test harness may map `repo` to a local destination the user gives explicitly,
  filled as exactly that path and named in the job's confirmation; `branch` left as `factory/$entry` except for
  `pr-babysitting`.
- `test_cmd`: the profile's `Test recipe`, self-contained (installs its own dependencies), run in
  a fresh worktree of the checkout, never the bare `test` script; `allow`: the entry's path globs, proposed as the
  `Feature paths` of the features it maps plus their tests, shown expanded (`git ls-files -- <globs>`)
  and confirmed by the user; `ceiling` (default 10000);
  `dep_files=1` only for entries that fix source code (`failed-ci-triage`, `pr-babysitting`,
  `issue-pipeline`), so their edits may add a disclosed dependency through manifests and lockfiles
  outside `allow` ([safety.md](safety.md#steps)); every other entry keeps `0`.
- `test_paths`, `manifest_paths`: the globs of the profile's `Test paths` and `Manifests` lines
  (`Repo` section), one quoted array element each; `()` when the line is `none` or missing. They
  add to the built-in test and manifest patterns ([safety.md](safety.md#steps)) and cannot remove
  one; glob rules as for [`risk_paths`](#change-triggers), except that `**/` is read as `*`, so
  `**/*.check.ts` also matches at the root. In every entry, a glob is invalid when it is empty,
  holds `!` or `[^` (a negation), or matches one of four fixed probe paths no test or manifest glob should (`a`, `zz9/qq8.xx7`, `Q/w.e`,
  `sphinx/of/black-quartz_judge.my.vow`): that catches `*`, `**/*`, `*.*`, `*[a-z]*`, `?(x)*` and
  any one-letter `*s*`. A broad glob that misses all four (`*.ts`) is not caught; it only adds
  disclosure.
- `check_cmd`: the profile's `Check recipe` (typecheck, lint, format check), empty when that line is
  missing, `none` or `unavailable`: gates run it once on the final commit, after the tests pass, in the same
  worktree and timeout. Check-only: a check that changes a tracked file's content (compared before and after,
  so rewriting or restoring a file the tests left dirty counts) fails the run. It stays out of
  `test_cmd`, which also runs new tests on the base and old tests on new code as evidence.
- `red_base`: `skip` (default) ends a run that would edit off `<base>` (no open PR on its branch)
  as `skipped` `base-red`, with no edit call, while the CI rollup of the base commit is `FAILURE`
  or `ERROR`, since its gates would fail on tests the edit did not break; pending, absent or
  unreadable CI goes on, as does a dry run. `allow` only for
  `failed-ci-triage`, whose input is the red base. `pr-babysitting` always starts from its PR's
  head, so it is never skipped. `issue-pipeline` under flow `fix` defers its `new-bug` items
  `deferred` `base-red` instead, decided before selection so they take no `cap` or feature slot from `fixed` items.
- The entry's `Edit prompt` to `.factory/automations/<entry>.edit.md`.

The edit step, the test command and the check command run as the runner identity, with its credentials, the edit under the picked CLI's login, and
`publish` uses its `gh` login and `git push` credentials. So the edit step can read that login and
change Git config, `PATH` and the run script: only the isolated environment, holding a
fine-grained token scoped to this repo, bounds an injected model
([safety.md](safety.md#lethal-trifecta-rule)).

## Smoke run

Run the entry once as the runner before the real job is installed, in two steps, each with one
variable set: `FACTORY_CHECK_MODELS=1`, then `FACTORY_DRY_RUN=1` (below). A scheduled entry runs
them through oncue: each step installs a copy of the [job
spec](#local-oncue-job) with the variable added to its `env` and `schedule` set to `{"kind":
"manual"}`, on stdin (`<oncue> install - --capture-path <tools>`). A `manual` job has no timer, so
nothing starts it but `run`, and installing it over an entry's live job pauses that schedule until
the real spec is installed again. The step counts the lines of `.factory/reports/runs.jsonl` (0 when
missing), runs `<oncue> run factory-<repo> <entry>` without `--wait` (it prints `started`), and polls
every few seconds until a line past that count has the entry's `entry` and `dry_run: true`; that
record's `exit_code` is the run's exit code (143 when the job's `timeout` stopped it). No record within the `<minutes>` the spec's
`timeout` takes (also on launchd, where the spec omits it) plus 1 fails the step: the script stopped before it could record
(`.factory/pause`, or the bash 4 or python3 3.11 guard), and `<entry>.log` says why. Exit 2 to 4 from `run` with an
`oncue:` line on stderr is oncue's own error: report it. `--wait` is not used: it misreports on
launchd and, on systemd, for a timer-less job that succeeded (upstream oncue bug). The run's output is what it
appended to `<entry>.log`.

First, `FACTORY_CHECK_MODELS=1`: the script makes one tool-less check call per picked model (models
and reviewers) through its [mapping](cli-mapping.md), prints `check: <pick> answered` or `did not
answer`, records the calls as a dry run and ends; it passes only when it exits 0, so every picked
model answered. At the weekly budget it fails before any call. Then `FACTORY_DRY_RUN=1`, the dry
run. A [watch](#watch-trigger) entry runs both through the same `manual` copy of its interval job;
its dry run ignores the window, cap and seen ledger, and `detect` hands it the most recent
matching event, so analyze and `post_check` run as for a schedule. With no event in 30 days it
passes on `detect` alone, logs `no event to analyze`, and the entry is recorded `active
(unexercised)`. A tick of the live job holding the lock fails the step: run it again. After both pass, a scheduled entry installs the real spec (`installed`); after a failure, or
when the smoke run is abandoned, `<oncue> uninstall factory-<repo> <entry>`.

A [workflow-wired](#change-triggers) entry installs no oncue job: each step runs
`.factory/automations/<entry>.sh` directly as that user, from the repo root, with the variable set;
its exit status and output are the command's own. After both pass,
apply the workflow line; after a failure, apply nothing.

A scheduled entry whose `<oncue> list` does not answer can be generated only: write its files, run
both steps directly as for a workflow-wired entry, install nothing, and record it `proposed` with
the reason that installation and the scheduler's `PATH` stay unverified.

Pass means: the run exited 0, a report from this run landed where the entry says (a dry run
skips the [change trigger](#change-triggers) check and the `red_base` skip), for entries
with a post step, `post_check` read the fixed destination with the runner's identity (or, for a
post-only destination with no `Fetch` line, the log shows `post_check: destination unchecked`),
and for `draft-pr` and `pr`, the edit and gates ran (the log shows `edit: no change` or no `gate:` line)
and the PR lookup read the destination. A gate failure exits 1 and publishes nothing.

`issue-pipeline` at `draft-pr` passes only when the log shows one item's
`<id> repro: outcome=reproduced` or `<id> repro: outcome=not-reproduced` line and no `gate:` line;
`pipeline: no candidates` is not a pass. Under flow `handoff` no stage reproduces, so the line is
`dry run: <id> deferred dry-run` instead (an `err-` item has run its spec, a GitHub issue nothing). A reproduced item goes on through fix, gates, verify and
review in the dry run, so a block at any of them (a `gate:` line, `dry run: <id> blocked <stage>`)
fails the smoke run. With no pending item, the user files a canary: a trusted
or labelled issue describing behaviour that works, so the expected line is `not-reproduced`. The
dry run records every selected item as `deferred`, so the first real run processes it. A
[stage skill](#stage-skills) passes only when its stage ran: a triage skill leaves a valid
`fix-issues:` line in the report, a reproduce skill the log's `repro:` line, a fix or verify skill
`<id> verify: outcome=confirmed`, a review skill `<id> review:` lines. Those last three need a
canary that reproduces (a real open bug); without one the entry stays `proposed`, or runs with
the built-in stage if the user drops the swap.
