# Profile format

`.factory/profile.md` in the target repo. One H2 per phase-owned section (`Automations` belongs to
`automate-factory`, `Guardrails` to `guardrails`), each with an `Updated` date. A phase rewrites only its own section. Every
fact names its source; a missing value is `unavailable: <reason>`. No secrets, ever.

It lives at the repo root's `.factory/profile.md` and is not on the proposed `.gitignore` list (only
`.factory/reports/`, `.factory/tmp/` and similar output). Run scripts read it from the runner's
working tree, not from a commit, so an uncommitted edit takes effect on the next run. Committing
it is the user's choice; this skill never commits. Commit it when another checkout or runner will
run the automations.

```markdown
# Factory profile: <repo name>

## Repo
Updated: <YYYY-MM-DD> (explore) at <short SHA>

- Purpose: <one line> (README.md)
- Surfaces: <primary>; also <others> (<source>)
- Stack: <languages, frameworks, runtime versions> (<source>)
- Package manager: <name> (<lockfile>)
- Scripts: dev `<cmd>`, build `<cmd>`, test `<cmd>`, lint `<cmd>`, typecheck `<cmd>` (<file>), each
  runnable from the repo root; app or package <name at path / the repo root>
- Test paths: <glob> ... (<runner config or directory>) / none (beyond the run gates' built-in
  patterns; a glob matches the whole path from the repo root, `*` crosses `/`, `**/` reads as
  `*`; no `!`, `[^` or catch-all)
- Manifests: <glob> ... (<file>) / none (beyond the built-in ones; globs as for Test paths)
- Services: <db, queue, cache> (<source>)
- CI: <workflow files>; jobs <names>; triggers <events>
- CI cache risk: <release workflow> restores `<key>` that <workflow> (<trigger>) can save / none
- Enforcement: typecheck, lint, format, tests, import boundaries, dead code, each: CI job <name>
  (required / not required / required: unknown) / hook <file> / local script only / none /
  not applicable (<source>)
- Dependent repos: <name>: <why needed> (<source>)
- Agent config: <AGENTS.md, skills, MCP servers found>
- Agent setup: <plan step, phase splitting, independent review, CI round cap, dependency rule>:
  <present (<file>) / unknown (<skill>) / missing>
- Prose to convert: <rule> (<file>) → <lint rule / type / test / CI check / hook> ... / none
- Stage skill candidates: <triage / reproduce / fix / verify / review>: <skill dir> (<name or
  description match>) ... / none
- Feature workflow: <skill or step> → ... (<sources>) / missing: <step>
- Detected SDKs: <tool> (<file>)
- Open gaps: <unknown or contradiction> (<sources>)

## Integrations
Updated: <YYYY-MM-DD> (interview)

| Tool | Purpose | Reached via | Status |
| ---- | ------- | ----------- | ------ |
| <GitHub> | <issues, PRs> | <`gh` logged in> | <available / unavailable: reason> |

- Fetch <tool>: prefix `<prefix>`; <`gh` | mcp `<server>` tools `<tool>`, ... | cli `<command>`>;
  query <project, labels, states, lookback>; id `<field>`; extras <fields>;
  trust <trusted | label `<name>` (`gh` only) | trusted, label `<name>` (`gh` only) | none (default)>;
  confirmed <date>
- Write <tool>: prefix `<prefix>`; <ticket | comment | status | post>: <cli `<command>` | mcp
  `<server>` tool `<tool>` body `<argument / none>` item `<argument / none>` args `<fixed JSON>`>;
  destination <team, channel, state, or the item>; confirmed <date>

## Interview
Updated: <YYYY-MM-DD> (interview)

- Issue sources: <answer>
- Results and escalations: <destination>
- Deploy targets: <environments; agent access>
- Budgets: <per run: <minutes> min, <turns> turns; pipeline run <minutes> min, <n> items; per week
  <USD / none>>
- Agent PR review: <who; PRs allowed or not; drafts only or ready ones too>
- Environment: <isolated | not isolated>
- Risk paths: <glob> ... / none
- Executor: <factory / external>
- Hand-off labels: <label,label / none>
- External branches: `<head-branch prefix>` / none
- Run log: <URL / none>, token env var `<NAME>`
- Resolved gaps and contradictions: <gap>: <decision>

## Run
Updated: <YYYY-MM-DD> (run) at <short SHA>

- Prerequisites: <tools, versions, dependent repo paths and SHAs>
- Isolation: <data dir, DB, ports, test accounts>
- Start, in order: `<cmd>` ...
- Ready when: <check and what it proved>
- Teardown: `<cmd>` ...
- Timings: cold start <s>, ready <s>
- Test recipe: `<install or bootstrap cmd> && <test cmd>` from the repo root of a fresh checkout;
  needs <env var names, services / nothing>; <ran in step 3 / as CI job <name> runs it / not run>
  / unavailable: <reason>
- Check recipe: `<install cmd> && <typecheck cmd> && <lint cmd> && <format check cmd>`, check-only,
  passed in a fresh worktree at <short SHA>; <check>: unavailable: fails at <short SHA> ... / none
  / unavailable: <reason>. `none`, `unavailable` or no line: no check gate.
- Known gaps: <list or none>

## Verification
Updated: <YYYY-MM-DD> (verification)

- Skill: `verify-<app>` at `.cursor/skills/verify-<app>/`
- Harness discovery: Claude Code <confirmed / unconfirmed / copy>, Codex <...>, Cursor <...>
- Features mapped: <list>
- Feature paths <feature>: <glob> ... (one line per mapped feature; <feature> its feature file's
  name, letters, digits, `.`, `_`, `-` only)
- Proof run: <feature>, evidence at <path>

## Agent analytics
Updated: <YYYY-MM-DD> (analytics)

- Period: <all local history / since date>; report `.factory/reports/<date>-agents.md`
- Sessions: <harness> <n or not found>, ... (every harness the report lists)
- Tokens: uncached input <n>, cache write <n>, cache read <n>, output <n>
- Cost: <USD, harness estimate, from n of m sessions / unavailable>
- Failed tool calls: <harness> <n> of its <n> tool calls; retries <n>; escalations <n>
- Sessions per merged PR: <n / unavailable: reason>
- Unavailable: <harness>: <metrics>
- External runs: <week>: <n> runs, <n> merged, <n> parked ... / not read

## Baselines
Updated: <YYYY-MM-DD> (baselines) at <short SHA>

- CI <workflow> <push to default / pull_request>: median <s>, max <s> over <n> runs, <SHA range>;
  needed a rerun: <n> of <n> successful runs; latest run <id> (`gh run list`, `ci_baseline.py`)
- Steps: <job> / <step>: <s> (run <id>, `gh run view --json jobs`)
- Bundle size: <bytes> from artifact `<name>`, run <id> at <SHA> / unavailable: <reason>
- Local build / test: <s> (<warm or cold>) / unavailable: <reason>
- Local typecheck / lint / format check: <s> each (<warm or cold>, the `Check recipe`'s commands)
  / unavailable: <reason>

## Guardrails
Updated: <YYYY-MM-DD> (guardrails) at <short SHA>

- <tool> <exact version>, <pending (applied, not committed) / adopted at <short SHA>>; config <file / defaults>; baseline <file>, owner <who>; <advisory /
  required>; CI <workflow> / <job> step <name>; negative control <YYYY-MM-DD> <pass (exit codes) /
  fail>; promote when <criterion>; exclusions <patterns / none>

## Automations
Updated: <YYYY-MM-DD> (automate-factory)

- Runners: oncue <node / bun> <version>, backend <systemd / launchd / none: error>, isolated analyze
  <Claude Code version / no: reason; managed policy confirmed none <yes/no>>, codex <version, `codex login status` ok / no>,
  agy <version, `agy -p /usage` ok / no>, agent <version, `agent status` logged in / no>
- <entry>: <runner, or `external ticket .factory/tickets/<entry>.md`>, schedule <oncue schedule JSON>; models default <cli:model[@effort]>[, <stage>
  <cli:model[@effort]> ...]; confirmed <stage>=<cli:model> ... <YYYY-MM-DD> / none (non-Claude picks on exec or
  write stages outside an isolated Environment, and on analyze or spec at weak isolation); extra skills <dirs / none>; trigger <schedule / changes / workflow: <what starts it>>
  (`security-review`, `maintain-verification`) or <schedule / watch> (`failed-ci-triage`, `pr-babysitting`; for
  watch: interval <n>, daily_cap <n>, window <days HH:MM-HH:MM / none>, notify <command / none>; drafts <skip /
  include> for `pr-babysitting`); level <report / comment / draft-pr / pr>; files <paths>; smoke
  run <YYYY-MM-DD> <pass / fail: error>; status <active / active (unexercised) / proposed / failed: reason>; for
  `issue-pipeline` at draft-pr: flow <fix / repro-only / handoff>, verify_fixed <on / off>, reviewers
  <cli:model[@effort] ...>, merge_level <draft / ready / merge>, needs_human <test-change dependency refactor>
- <entry> stage <triage / reproduce / fix / verify / review>: <skill dir>; confirmed <YYYY-MM-DD>;
  smoke run <YYYY-MM-DD> <pass / fail: error>. No line: the built-in stage.
```
