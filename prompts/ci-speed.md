---
description: Make a repo's CI as fast as possible without weakening checks, measuring every change
---

# CI speed

Make this repo's CI as fast as possible without letting it lie. Target: a PR gets its result in under 1 minute at the median and under 2 at p95.

## Rules that outrank speed

- The full suite runs before anything reaches main: in a merge queue, or, where there is none (personal repos), as a required PR check with "Require branches to be up to date before merging" on. Selection only narrows PR feedback.
- Never hide failures. No retries, wider timeouts or skipped tests. A check that needs a retry has a bug; find it.
- Never check less. Lint rules and required checks only stay or grow.

## Only chase meaningful gains

This outranks the budgets and tool defaults below. Before building or benchmarking a change, estimate from the audit what it can cut from the time someone waits for: the PR result on its critical path, or the whole local check. Judge whether that is meaningful against how long it takes now and what the change costs to test and maintain: a few seconds matter on a 30-second run, not on a 5-minute one. Not meaningful: list it in one line as minor and move on, with no benchmark runs. Drop a change whose measured gain is not meaningful. Say in the report what bar you used. Fixes for CI that lies are not speed work and still apply.

## Audit first

Pull the last 150 runs and split every job into waiting, setup and running, at p50 and p95. Fix the biggest bucket first.

## Measure every change

- Record the baseline before editing: whole-pipeline and per-phase time, test, snapshot and file counts, results, coverage and cache state. Keep cold and warm runs separate.
- Compare repeated runs with the same inputs, runner class, load and cache state; use the median, not a single run.
- A missing test file, skipped suite or collection error is a failure even when the command exits 0.
- After any cache, selection, sharding or isolation change, seed a failure in a case that should now run and confirm CI turns red and names it, then remove the probe.
- Do not mix a tool switch or major upgrade with tuning. Make it its own change (ask first for a major upgrade), then re-baseline.
- Revert a tuning change that shows no meaningful gain, and any change that regresses results or coverage. Report work moved elsewhere and when the tuning needs revisiting.

## Budgets

- **Waiting, under 5 seconds:** cancel a PR's in-progress run when a new commit lands, but let runs on main finish: they seed the caches and file times. If waiting for hosted runners still misses the budget, propose warm self-hosted runners (never on a public repo) with their cost. No paid runner services.
- **Setup, under 15 seconds:** bake the toolchain into the runner image where you control it. Get PR cache hits above 95% by seeding caches from main, and cache node_modules itself. Use a blobless clone (`filter: blob:none`).
- **Setup steps:** where one setup step can replace separate runtime, package-manager, install and cache steps, use it, pinned to a commit SHA or exact release, never a floating major tag. It must keep the runtime matrix, version pins, lockfile policy, install flags and custom checks; leave separate any step it cannot reproduce.
- **Task cache:** cache only expensive, repeatable steps with no external side effects, using the CI's cache step or a task runner already in the repo (Turborepo, Nx). Key on every input that changes the output: files, CLI arguments and declared environment variables. Prove a changed file and a changed variable each miss and match an uncached run, and that a hit restores outputs you deleted. Compare uncached, miss and hit wall time including restore and save; leave caching off if results differ or overhead wins nothing.
- **Slowest job, under 35 seconds:** no required job waits on another, except a final one that only merges shard reports.
- **Lint, under 1 second:** `bun lint`. It reads the existing `.oxlintrc.json`. Turn on every rule you can, one at a time, fixing what each finds. Never add disable comments to get green: leave the rule off and list it.
- **Format, under 1 second:** `bun fmt`.
- **Typecheck, under 5 seconds:** `bun check` on the latest TypeScript.
- **Tests, under 30 seconds per shard:** `bun test`. Test files keep their `vitest` imports; once the package is gone, set `types` in `tsconfig.json` to include `bun` and `bun-types/vitest` (from `@types/bun`) or the typecheck fails. Isolate modules, not processes (`--isolate=modules`), reset state after every file, and run in random order (`--randomize`, replay a failure with `--seed`) to flush out leaks. Add `--parallel` only where it beats one process. Move setup that only some files need out of preload files.
- **Install and scripts:** bun. Delete npm, yarn, pnpm, Prettier, ESLint, oxlint, Vitest and Jest. If a tool only exists in a canary, pin that exact canary.
- **Shards:** prefer more cores to more shards, match workers to cores, and give each shard its own throwaway database, ports and output paths. Shard only where it beats one machine, counting setup, the slowest shard, artifact transfer and merge; report runner minutes separately. Split any test file over 20 seconds.
- **Shard balance:** run `--shard=<n>/<total> --timings=<file>`, with main recording file times on every full run (`--update-timings`). Every shard of a run, re-runs included, must read the same timings: with different copies the shards disagree on the split and silently skip files.
- **Shard results:** write one report per shard (`--reporter=junit --reporter-outfile=<file>`) and collect them even when a shard fails. A final required job merges them and fails on a failed shard, a missing report, or any test file that did not run exactly once. Use fewer shards than test files: an empty shard exits 0 and writes no report. If coverage has a threshold, turn it off per shard and check it on the merged lcov.
- **Fewer tests, on evidence:** file a ticket to log, for two weeks, every test failure fixed as a caught regression or a change detector, then delete the files that only detect change and ban their patterns in AGENTS.md. Never delete tests for authorization, privacy, migrations or concurrency.
- **Shape:** run lint, typecheck, build and tests in parallel. Fold the small checks into one job that lists every failure. Seed a formatting, lint and type error separately and confirm the combined job reports all of them and still fails on a lone type error.
- **Selection:** on PRs, run only the tests the diff can reach (without a merge queue, as a fast job beside the full suite): `bun test --changed=<merge base>`, with enough history fetched and the verified merge base, not a hard-coded branch. Keep the full suite on main and on a schedule, and keep any full-coverage job; changed-file coverage is not a substitute.
- **Selection fallback:** `--changed` follows imports, so a change to a fixture, snapshot, `package.json` or another file read at runtime can select zero tests and still exit 0. List those inputs. Run the full suite when one changes, when the base is missing, and when zero tests are selected, unless the diff cannot affect tests (docs only). Then hide a real change from it on purpose and confirm CI goes red.
- **Local, under 9 seconds:** hk hooks. Pre-commit formats and lints staged files; pre-push runs the same check as CI. A hook, not a line in AGENTS.md, because agents skip steps.
- **Keep it fast:** fail any job that runs well over the time it achieved, with headroom for noise.

The tools above are the defaults. Before each switch, run old and new side by side and list anything the new one misses. Switch only when the gain is meaningful and the new tool misses nothing that matters.

## If the repo stays on Vitest

Use these in place of the `bun test` flags above.

- **Phases:** fix the slowest phase of Vitest's duration breakdown first: setup, environment, imports or workers. Move setup work out of `setupFiles` into the files that need it, try another pool for slow imports or workers, and use a lighter DOM environment only for files whose tested APIs it supports. Change one thing at a time.
- **Imports:** when imports dominate, run with `--experimental.importDurations.print` (latest Vitest). High `Self` means slow top-level work in that module; `Total` far above `Self` means follow its imports, usually to a barrel file. Use a narrower entry point or split the shared helper, keeping public APIs, mocks and required side effects. Reject a change that only moves the cost into setup or tests.
- **Doctor (latest Vitest):** run `vitest doctor` and try one recommendation at a time. Reject a recommendation if its trial failed, even when the command exits 0. Check `--detectAsyncLeaks` separately, and alternate repeated full runs under matching load and cache state; require matching counts, results and coverage.
- **Discovery:** compare `vitest list --filesOnly` output before and after narrowing `test.dir` to the directory that can contain tests. Keep `root` unchanged and adjust `include`, `exclude` and `includeSource`; require the same per-project file list, not just the same count.
- **Short suites:** if worker startup costs more than parallelism saves, use `--no-file-parallelism` for that command only, not globally. Compare end-to-end wall time, keep isolation, pool and per-file concurrency unchanged, and rerun the full suite.
- **Selective isolation:** share a worker (`isolate: false`) only for an explicit allowlist of audited stateless files, with everything new or uncertain left isolated by default. Audit globals, mocks, timers, DOM and module state; shuffle file order across several seeds and probe cross-file state with one worker. Reject any leak or order dependence, and verify the split lost or duplicated no files.
- **Shards:** use `--reporter=blob` and `vitest run --merge-reports` with the original reporters and coverage settings. A missing report fails the job even if the merge succeeds. On one host, cap `--maxWorkers` per shard.
- **Selection:** `vitest run --changed <merge base>`, with `test.forceRerunTriggers` for fixtures, generated inputs and shared config that the import graph misses, preserving existing and default triggers.

## Delivery

One small PR per change, with before and after numbers from real runs. Do everything you can without the user first; bring anything that needs an account, a secret or a bigger bill as one list with expected monthly cost. End with total CI time and cost, before and after, and the minor gains you did not pursue.
