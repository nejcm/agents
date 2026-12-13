# Write safety

An unattended run has no one to catch a bad action. Every automation is split into steps, and each
step gets only the capability it needs.

## Lethal-trifecta rule

Untrusted input, secrets and egress never meet in one step, with one accepted exception: the edit
step, and gates' test command running its code, have a shell and so reach whatever the runner's
environment holds. The isolation boundary is that environment: a VM, container or devcontainer
holding only the model's login and the token publish needs, scoped to the one repo (setup-factory
records it as `Environment`). Within a run, model steps get no write command or destination: every
write (push, PR, comment, post) happens in a model-free publish or post step, its target fixed at
setup, except an agent write, which holds one MCP write tool and is checked afterwards. The edit
step runs as the user: it can change Git config, `PATH` and the run script, and read the `gh` login. So the step split stops a model that is simply wrong, not an
injected one; an injected model is bounded only by the isolated environment, holding a
fine-grained token scoped to the one repo. Untrusted input is any text the repo owner did not
write: issue and PR bodies, PR and review comments, attachments, error payloads, CI logs,
commits and diffs from other authors, transcripts (they carry tool output and fetched pages),
fetched web pages. Trusted input is the default branch's tracked files and numbers the repo's own
CI produced. A step holds a secret or write access when any tool it has can use one: a shell
(reads env and credential files, runs `gh`, `git push`, `curl`), an MCP server, a hook, a token
in its environment.

## What the user can change

Through setup-factory's "change my factory", which runs automate-factory's [re-run](../SKILL.md#re-run):
- Settings in the profile: schedule, write level, destinations, per-source trust, `label`,
  `run_minutes`, `cap`, budgets (`weekly_usd`), per-entry model picks with their recorded
  [confirmations](cli-mapping.md#confirmations), extra skills and
  [stage skills](runners.md#stage-skills), `ceiling`,
  the [change trigger](runners.md#change-triggers) with `Risk paths` and `Feature paths`,
  the [watch trigger](runners.md#watch-trigger) with `interval`, `daily_cap`, `window`, `notify`
  and `drafts`, `issue-pipeline` `flow` (`fix`, `repro-only`, `handoff`), `verify_fixed`,
  `reviewers`, `merge_level` and `needs_human`.
- Guidance in [prompt overlays](runners.md#prompt-overlays) (`<entry>.<name>.local.md`).

Locked in the run scripts, at every write: model-free writes to destinations fixed at setup; dry
run writes nothing external; item text reaches stages only through the checked spec; gates on the
exact pushed commit; credential check and size cap on every final body (`sendable`); the
author-trust filter; secret-looking variables kept from model calls; the consumed in-repo skills, stage skills included, in `deny`; the record contract of every stage; pause, claims; a merge only at `issue-pipeline` `merge_level` `merge`,
by the model-free rule under Merge levels, never of a revert; every other PR stays unmerged, and
`issue-pipeline` PRs open as drafts; a PR that changes [agent instructions](#steps) stays a draft
and is never marked ready or merged, whatever `needs_human` says. A
user-owned executable flow is not offered: sourced Bash can redefine `gates` or `publish`, or call
`gh` directly, so no lock would hold.

## Steps

| Step | Model | Reads | Capability |
| ---- | ----- | ----- | ---------- |
| fetch | none | the source (`gh`, `git`, logs, a recorded CLI command) | read-only calls; writes into the run's view only |
| agent fetch | yes | one source, through its recorded read-only MCP tools, or a CLI's output on stdin | no built-in tools; its stdout enters the view only through `check_items.py` |
| analyze | yes | the run's view: `repo/` (tracked files of the default branch), `input/`, `skills/` | file read and search only; the report is its stdout |
| edit | yes | `report.md`, the profile, `skills/`, a disposable checkout | shell and edits in the checkout; no write command or destination |
| gates | none | the edit's diff | runs the fixed test and check commands in the checkout |
| publish | none | the commit and the captured summary | pushes to one fixed branch and opens or comments on its PR |
| post | none | the report file | sends it unchanged to one fixed destination |
| agent write | yes | the report file on stdin | one recorded MCP write tool; the call is checked against the fixed arguments |
| spec-writer | yes | one selected item's JSON, its triage section and its journey, on stdin | no tools; its stdout enters only through `check_items.py --spec` |
| reproduce, fix, verify | yes | the checked spec, stage records, base or patch exports | `fix-issues` stages: shell, edits for fix only; no write command or destination |

- **Analyze isolation**: Claude Code with `--restricted --safe-mode --tools "Read,Grep,Glob"
  --strict-mcp-config --no-session-persistence`, run with the view as its working directory.
  `--restricted` confines file tools to that directory, so `.env` files, credential files and
  other sessions stay out of reach; `--safe-mode` drops hooks, plugins, skills and `CLAUDE.md`.
  Managed (policy) settings still apply: if they define hooks, analyze is unavailable on that
  runner. A runner that cannot run this command is not offered an entry with untrusted input.
- **Other CLIs**: the user may pick any supported CLI for any stage; the runner never overrides
  that choice and never falls back to another model (a missing or logged-out CLI stops the call
  `model-unavailable`). `codex`, `agy` and `agent` fail the analyze isolation above (they read
  outside their directory; `agy` keeps web search, `agent` subagents), so analyze and the
  spec-writer on them get every control the CLI has and the safety rules in their prompt, best
  effort against injection, not a boundary, recorded `isolation: weak`. The picks that need the
  user's recorded confirmation are in [CLI mapping](cli-mapping.md#confirmations). Agent fetch and
  agent write stay on Claude.
- **Author trust**: model-free, before any model reads them, fetched GitHub issue and PR files
  (`fix-issues` items and dedupe context, `pr-babysitting` snapshots, `weekly-digest` lists) go
  through `record_py`'s `trust` mode in place. Every string loses HTML comments and invisible
  characters ([ranges](enforcement.md#author-trust)). A title and body whose `author_association` is `OWNER`, `MEMBER` or `COLLABORATOR`
  stay; anyone else's become `[dropped: ...]` lines, except that these stay as labelled data (a
  marked title, a `> `-quoted body): bots (`Bot` type or `[bot]` login), for `pr-babysitting`'s
  review findings; the item's own author (issue and their comments), for triage to judge the
  item; and text with no association (the `gh issue list`, `gh pr list` and `pr.json` lists).
  `gh issue view` has no association for the issue itself, so its author's own comment supplies
  it, or `OWNER` when the author is the repo's owner account; else it is unknown and quoted. Its
  comments carry no author type, so a bot comment on an issue is dropped. The run record's `trust`
  sums the counts.
- **Model environment**: before every model call in a run script (`run_model`, agent fetch and
  agent write), a model-free check unsets for that call every secret-looking variable
  ([rules](enforcement.md#model-environment)) and `SSH_AUTH_SOCK`, so a model step cannot push or
  sign through the SSH agent. Every CLI logs in from its own config, so it needs no secret
  variable. The attended `fix-issues` run has
  no run script, so no check: its stages see the user's environment. This bounds the environment,
  not files: a CLI's own file tools read whatever the process can, `/proc/self/environ` included,
  whatever its shell sandbox allows (the Claude Code GitHub Action's Read tool bypassed its Bash
  sandbox until 2.1.128,
  [Microsoft](https://www.microsoft.com/en-us/security/blog/2026/06/05/securing-ci-cd-in-agentic-world-claude-code-github-action-case/)).
- **Agent fetch**: for sources without a script fetch, per `fix-issues`
  [triage.md](../../fix-issues/references/triage.md#agent-fetch). The MCP server holds the
  credential, out of the model's reach, and the agent can call only the allowlisted read tools of
  that one server, given the managed-policy precondition in
  [runners.md](runners.md#analyze-command). Residual risk: injected item text can make it run extra read-only queries on
  the same source; with no write tools, nothing is written. Prefer a read-only token where the
  source offers one, and allowlist no tool that takes a URL or reaches another host. CLI and API
  sources never give the agent a shell: the command runs model-free and the agent only reshapes
  its output.
- **Agent write**: a post to a tracker reached only through MCP, per `fix-issues`
  [write back](../../fix-issues/references/triage.md#write-back). `--allowedTools` cannot pin
  arguments, so injected report text can redirect the one call to another destination on the
  same server; `check_items.py --write` fails the run afterwards on any call other than the fixed
  one. Prefer the tracker's CLI or API, which posts model-free. On any post failure the post may
  already be live, so a rerun posts again: check the destination before rerunning.
- **Issue pipeline**: `issue-pipeline` at `draft-pr` runs the steps above per item, per its
  [catalog entry](catalog/issue-pipeline.md). Item text reaches stages only through the checked
  spec, written only for items from a source the user marked trusted or carrying the maintainer's
  label. Residuals, accepted: a stranger can edit a labelled public issue after the label, so the
  spec tops the draft for the reviewer; on a public repo the body carries clipped stage records,
  checked only for the [credential pattern](enforcement.md#credential-pattern).
- **Write levels**: each automation has one, chosen at setup and written into its run script:
  `report` (default, no writes), `comment` (post), `draft-pr` or `pr` (edit, gates, publish).
  An entry offers only the levels in its `Write levels`.
- **Edit**: per [runners.md](runners.md#write-levels), `claude` runs on a detached worktree under
  the runner's own login, with `--safe-mode --setting-sources ''` so the checkout's tracked
  settings cannot change auth, hooks or permissions. Its summary is its stdout, capped at
  `summary_cap` bytes, with one `test-change: <path>: <reason>` line per existing
  test file it changed, deleted or renamed (old path), one `dependency: <name> <why>` line per new
  package, one `scope: minimal` or `scope: refactor <why a smaller fix is worse>` line, ending
  `edit: outcome=changed`, `edit: outcome=stopped` or `escalated: <reason>`
  (`credentials`, `prod-access`, `ambiguous`, `out-of-scope`: the run ends `escalated`, the
  report says "needs a human", nothing is pushed); the script
  never opens a file the step wrote. On `changed` it commits with hooks off (Git stores symlinks
  as links and skips FIFOs); the step's own commits are squashed into that commit unless the scope
  is `refactor`, where they stay as refactor commits before it. Residual risk: its input derives from untrusted text, so injected
  text can use whatever the environment holds; keep write credentials there to the one repo and
  the writes publish needs.
- **Gates**, model-free, all must pass or nothing is published: a non-empty diff under the
  runaway `ceiling` (default 10000 weighted lines: a deletion weighs 1/4; lockfiles and known
  generated files such as `*.min.js` excluded), no binary files; every path in the entry's `allow` globs and none in
  `deny` (CI, hooks, agent harness and editor settings, `.factory/`, `CODEOWNERS`,
  `.gitattributes`, the verify skill, the in-repo skills the run reads, link and target), and
  none with a control character, quote or backslash, which Git prints quoted; every
  changed, deleted or renamed existing test file (a rename counts as its old path), and only
  those, has exactly one `test-change` line whose path matches it exactly and whose reason is not
  blank (a file that only gained lines needs none while its start version passes on the new code, or the
  gate blocks; with a line it counts as changed; so the edit prompts say to add tests without editing
  an existing line, a new import going on its own new line); added test lines carry no skip or focus marker; every new package has a `dependency`
  line; exactly one valid `scope` line; the commits descend linearly from the start and touch no
  path the final diff leaves unchanged; the fixed test command passes in the checkout, then, when
  the profile has a `Check recipe`, the fixed check command (typecheck, lint, format check) in the same worktree, which must leave the content of every tracked file there as the tests left it (`check recipe modified tracked files: <paths>`); no
  credential-shaped text ([credential pattern](enforcement.md#credential-pattern)) in the diff, commit messages, summary or disclosure sections.
  Test and check output is never published or shown to a reviewer model, since it can print a credential of any shape: the logs stay under `.factory/reports/`, and the PR body and reviewer evidence give only the exit code and the log path.
  Inside `allow`, a changed path must stay a regular or executable file at the start and the
  commit: a symlink could point a test, CI or reviewer at a path outside `allow`, and a
  submodule at code no gate saw.
  The path, mode, binary, ceiling and credential rules also hold for each intermediate commit's
  diff from the start, as do the dependency-only manifest rule and the refactor test runs, since
  the push publishes them.
  The test command, check command, allowlist and ceiling are fixed at setup; `allow` must exclude the files that define the two commands
  (manifests, test, lint and type config); with `dep_files=1` a manifest outside `allow` may change only its
  dependency keys.
  A test file is one whose path matches a built-in pattern:
  - a directory `test/`, `tests/`, `__test__/`, `__tests__/`, `spec/`, `Spec/`, `Specs/`,
    `testdata/` or `__snapshots__/`, or one ending in `Test`, `Tests`, `.test`, `-tests` and the
    like (`App.Tests/`, `AppTests/`, `e2e-tests/`);
  - a name ending before its extension in `.test`, `_tests`, `-spec`, `.specs`, `.e2e` and the
    like, in `.cy`, or in a capitalised `Test`, `Tests` or `Spec` (`FooTests.swift`, `FooTest.kt`,
    `FooSpec.scala`; not `Contest.java` or `latest.ts`); `FooIT` in a JVM language; `*.snap`;
  - a name that is `test.*`, `tests.*` or `conftest.py`, or starts with `test_`, `test-`, or `Test`
    before a capital, digit or `_` (`TestFoo.java`; not `Testament.java`).

  The profile's `Test paths` globs (`test_paths`) add repo-specific ones and can remove none.
  Known limits, each needing no `test-change` line, getting no old-tests evidence and not held
  back in a refactor commit:
  - tests inside a source file (Rust `#[cfg(test)]` modules, Python doctests): the match is by
    path, so no pattern or profile glob can see them;
  - paths left to the profile because the names are also used for non-test code: `specs/`, `e2e/`,
    `cypress/`, `integration/`, `features/` and `*.feature`, `fixtures/`, `__fixtures__/`,
    `__mocks__/`, `benches/`, `*.bats`, `*TestCase.*`, and names with no separator or capital
    before `test` (`footest.c`).

  A capitalised stem also catches non-test code named that way (`ABTest.ts`, `PodSpec.java`,
  `TestRunner.java`), as `test-utils.ts` and `scripts/test.sh` are: each then needs a `test-change`
  line when changed.
- **Changed tests**: when the edit changed, deleted or renamed existing test files, gates run the
  start versions of those files against the new code (same test command and timeout, in a second
  worktree) and record whether they fail (change needed), still pass (edit not needed, review
  closely) or time out (no evidence); none blocks. The section (reasons, that outcome with the
  exit code and the path of `<date>-old-tests.log` beside it, each deleted path, the capped diff of the others, "needs human approval") goes to `.factory/reports/<entry>/<date>-test-change.md` and
  tops the PR body or comment. The PR is a draft at any write level, and at any `merge_level` while
  its disclosure is in `needs_human`: a new one opens as a draft, a reused
  one is returned to draft before the push or the run stops. It gets the `factory:test-change`
  label, created if missing (a label failure only warns). A body over GitHub's 65536 characters
  stops the run before the push. At the default `needs_human`, a PR with this disclosure never
  merges.
- **Scope**: the edit chooses it; size is not judged. `refactor` needs at least one refactor
  commit before the behaviour commit; each refactor commit leaves existing test files unchanged
(content, mode and type) and
  passes the test command (same timeout, in its own worktree), or the gate blocks. In
  `issue-pipeline` those runs, the old-tests run for changed tests and the run of added tests on
  the base each start only with time left in `run_minutes` for them, verify and the
  reviewers; else the item is `deferred` `run-time`. A refactor PR is
  a draft as for changed tests, gets the `factory:refactor` label, and its reason tops the body;
  the run record keeps `scope` and `weighted_lines`.
- **Agent instructions**: a path any pushed commit changes is one when it matches `instructions`
  in the run script (`AGENTS.md`, `CLAUDE.md` and `SKILL.md` at any depth, `.claude/`, `.agents/`,
  `.cursor/rules/`, `.cursor/skills/`, `.factory/`) or sits under a directory holding a `SKILL.md`
  at the start. Such a PR is a draft at any write level and `merge_level`, as for changed tests,
  gets the `factory:instructions` label, the paths top the body, and the run record sets
  `instruction_change`. This is not a `needs_human` disclosure: no setting lifts it.
- **Shadow review**: `issue-pipeline` only, after verify: each model in the entry's `reviewers`
  runs as analyze does (read-only tools, its own pick; Claude `--restricted`, another CLI at `weak` isolation) on an export of the
  gated commit with the checked spec, the diff and the gate and verify records, never item text.
  Its last line must be `review: verdict=approve` or `review: verdict=changes`; anything else
  counts as `changes`. Verdicts and capped findings go in the PR body and the item's run record;
  they decide nothing at the default `merge_level` `draft`.
- **Merge levels**: `issue-pipeline` only, the one entry with reviewer verdicts; other entries
  never merge, and `pr` opens ready-for-review PRs. `merge_level` `ready`: after the push, a PR
  whose every reviewer approved, that has no disclosure in `needs_human` and changes no agent
  instructions is marked ready for review. `merge` (at least two reviewers): a later run of the
  entry squash-merges such a PR only when a model-free check in that run still passes (gated head,
  CI `SUCCESS`, verdicts and disclosures against the current settings;
  [conditions](enforcement.md#merge-levels)); a commit with no CI never merges. A factory merge
  whose CI then goes red gets a draft revert PR and a "needs a human" line
  ([revert](enforcement.md#revert)); the factory never merges a revert PR.
- **PR fates**: each non-dry `issue-pipeline` run records what became of every PR it linked
  (merged by the factory or a human, closed, reverted) in `fix-issues/fates.tsv`;
  `agent-analytics` reports agreement from them ([lookup](enforcement.md#pr-fates)).
- **Dependencies**: disclosed, never blocked inside `allow`. Gates compare dependency keys of every changed
  `package.json`, `pyproject.toml`, `Cargo.toml` and `go.mod` between the start and the commit
  (all package managers using that manifest). A new package without a `dependency: <name>` line
  fails the gate; with one, a section (the lines, the new packages) tops the body, the PR is a
  draft as for changed tests and gets the `factory:dependency` label. Only entries set up with
  `dep_files=1` (those that fix source code) may change manifests and generated lockfiles outside
  `allow`: such a manifest passes only if it parses and nothing but its dependency keys changed
  (tables left empty by removing them are ignored). Generated lockfiles (npm, pnpm, Yarn, Bun, uv, Poetry, PDM, Pipenv, Cargo, Go, Bundler,
  Composer, SwiftPM, Mix, NuGet `packages.lock.json`, Gradle `gradle.lockfile`, Deno) skip the ceiling, and
  `bun.lockb` the binary check; an exempt file must stay a regular, non-executable file. A changed
  lockfile, or an allowed manifest it cannot parse, is listed as
  "dependency files changed" with the same draft and label; a lockfile change without a manifest
  dependency change gets its own line. Manifests with no key comparison are always in that list
  when changed, whatever the change (no `dependency` line can be checked against them, so a human
  reads the diff): `*requirements*.txt` and `.in`, anything of those under `requirements/`,
  `constraints.txt`, `Pipfile`, `setup.py`, `setup.cfg`, `Gemfile`, `*.gemspec`, `pom.xml`,
  `build.gradle`, `build.gradle.kts`, `gradle/libs.versions.toml`, `build.sbt`, `composer.json`,
  `Package.swift`, `Podfile`, `*.csproj`, `*.fsproj`, `*.vbproj`, `Directory.Packages.props`,
  `packages.config`, `mix.exs`, `pubspec.yaml`, `deno.json`, `deno.jsonc`, `go.work`, and the profile's `Manifests` globs (`manifest_paths`), which add and can remove
  none. Outside `allow` they are blocked even with `dep_files=1`, since nothing can show that only
  dependencies changed. The lockfile list is fixed: a lockfile skips the ceiling, so the profile
  cannot extend it.
- **Loop caps**: at most one PR per automation per run. Its branch is `factory/<entry>` (for
  `pr-babysitting`, the opted-in PR's branch); while that branch has an open same-repo PR, the
  run starts from the PR's head, pushes on top, never forced, and comments instead of opening
  another. `factory/<entry>` without an open PR, or a fixed PR branch without one, stops the run.
  CI cap: each push appends `<PR number> <commit>` to `.factory/reports/<entry>/pushed.tsv` (a
  symlink or non-regular file stops the run before any push); when the last two factory pushes'
  CI rollups (`gh api graphql` `statusCheckRollup`, check runs and statuses) are both `FAILURE` or
  `ERROR`, the run ends `escalated` `ci-cap` before the edit, "needs a human" in the report. A
  failed lookup ends it `ci-unknown`, "CI status unknown". Running or absent CI is not a failure.
  The cap lifts when a recorded push turns green on a rerun, or the PR head is a commit not in
  the ledger whose own CI is `SUCCESS`.
  Red base: a run that would edit off a red `<base>` is skipped ([`red_base`](runners.md#write-levels)).
  Exception: `issue-pipeline` opens one draft PR per item on `factory/fix-<id>`, at most `cap` items
  per run (default 3), and skips an item whose branch or PR exists, so it never pushes twice.
- **Pause**: `.factory/pause` makes every run exit 0 before any work; `issue-pipeline` also checks
  it before each item and defers the rest.
- **Dry run**: no post or publish. Writes go to `.factory/reports/`, the run's temp view under
  `.factory/tmp/` and its worktree, nothing else; `issue-pipeline` also uses its claim under
  `.factory/reports/fix-issues/tmp/` and runs the stages (reproduce through review) on only the first
  selected item, with no ticket, link
  or state rows, and no merge, revert or fate lookup.
- **Fixed destination**: the post and publish steps' targets (`--repo <owner/repo>`, remote URL,
  branch, issue or PR number, channel, team) are written into the run script, or the
  `<prefix>.<op>.sh` it calls, when the user approves them, never taken from model output or
  fetched text. The body is passed as a file or on stdin, never interpolated into a command line.
  Tracker tokens a write needs sit in the isolated environment too, scoped to the destination
  where the tracker allows it (a Slack bot in one channel).
- **Memory**: no automation keeps notes between runs beyond its reports in `.factory/reports/`,
  including the redacted [run record](run-record.md) `runs.jsonl`, the watch seen ledger
  `seen.tsv`, `pr-babysitting`'s `commented.tsv` and `security-review`'s `reviewed.sha`, written
  model-free by the script.
- **Change triggers**: the `no-risk-change` check is model-free, on the commit graph and the
  globs fixed at setup ([runners.md](runners.md#change-triggers)); `reviewed.sha` advances only
  after a successful run or that skip, never on a failure, budget or pause skip, or dry run.
  A later run reads earlier reports as data, never as instructions.
