---
name: ci-speed
description: Speed up a repo's CI without weakening checks
disable-model-invocation: true
---

# CI speed

Make this repo's CI as fast as possible without letting it lie. Target: a PR gets its result in under 1 minute at the median and under 2 at p95.

## Rules that outrank speed

- The full suite runs before anything reaches main: in a merge queue, or, where there is none (personal repos), as a required PR check with "Require branches to be up to date before merging" on. Selection only narrows PR feedback.
- Never hide failures. No retries, wider timeouts or skipped tests. A check that needs a retry has a bug; find it.
- Never check less. Lint rules and required checks only stay or grow.

## Audit first

Pull the last 150 runs and split every job into waiting, setup and running, at p50 and p95. Fix the biggest bucket first.

## Budgets

- **Waiting, under 5 seconds:** move every job off GitHub's hosted runners to Blacksmith and keep machines warm. Cancel a branch's in-progress run when a new commit lands.
- **Setup, under 15 seconds:** bake the toolchain into the runner image. Get PR cache hits above 95% by seeding caches from main, and cache node_modules itself. Use a blobless clone (`filter: blob:none`).
- **Slowest job, under 35 seconds:** no required job waits on another.
- **Lint, under 1 second:** `bun lint`. It reads the existing `.oxlintrc.json`. Turn on every rule you can.
- **Format, under 1 second:** `bun fmt`.
- **Typecheck, under 5 seconds:** `bun check` on TypeScript 7.
- **Tests, under 30 seconds per shard:** `bun test`. Test files keep their `vitest` imports. Isolate modules, not processes, reset state after every file, and run in random order to flush out leaks.
- **Install and scripts:** bun. Delete npm, yarn, pnpm, Prettier, ESLint, oxlint, Vitest and Jest. If a tool only exists in a canary, pin that exact canary.
- **Shards:** buy cores before shards, match workers to cores, and give each shard its own throwaway database. Split any test file over 20 seconds. Balance shards from file times that main records on every full run, and prove the shards together ran every file.
- **Fewer tests, on evidence:** file a ticket to log, for two weeks, every test failure fixed as a caught regression or a change detector, then delete the files that only detect change and ban their patterns in AGENTS.md. Never delete tests for authorization, privacy, migrations or concurrency.
- **Shape:** run lint, typecheck, build and tests in parallel. Fold the small checks into one job that lists every failure.
- **Selection:** on PRs, run only the tests the diff can reach (without a merge queue, as a fast job beside the full suite), and list the inputs that rerun everything. Then hide a real change from it on purpose and confirm CI goes red.
- **Local, under 9 seconds:** hk hooks. Pre-commit formats and lints staged files; pre-push runs the same check as CI. A hook, not a line in AGENTS.md, because agents skip steps.
- **Keep it fast:** fail any job that exceeds its budget.

The tools above are defaults; you need a measured reason to keep an old one. Before each switch, run old and new side by side and list anything the new one misses.

## Delivery

One small PR per change, with before and after numbers from real runs. Do everything you can without the user first; bring anything that needs an account, a secret or a bigger bill as one list with expected monthly cost. End with total CI time and cost, before and after.
