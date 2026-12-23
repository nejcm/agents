---
description: Audit the repo's tools and dependencies for better-maintained, more capable or faster alternatives, then migrate the ones you pick with baseline measurements and behavior-parity checks
---

Audit this repository's toolchain and dependencies for better alternatives. Show me a shortlist, then migrate the ones I pick.

Examples of the kind of swap I mean (not a checklist):

- ESLint → Oxlint, Prettier → Oxfmt
- Vite → the current Vite (for example 7 → 8 with Rolldown), Vitest 4 → 5, Jest → Vitest
- tsup or Rollup → tsdown or Rolldown
- webpack → Vite or Rolldown
- `tsc` or `vue-tsc` → a faster type checker (TypeScript 7, tsrs, `bun check`), or type-aware lint and type check in one pass (Oxlint)
- `tsx`, `ts-node` or a separate version manager → the runtime's built-in TypeScript support and one version pin
- Husky and lint-staged → hk or Lefthook
- jsdom mocks of layout, scrolling or focus → a real-browser test project (Vitest Browser Mode) for just those files
- separate CI runtime, package-manager, install and cache steps → one pinned setup action; hand-rolled CI caching, affected-test selection or sharding → the task or test runner's built-in feature
- an unmaintained runtime package → its maintained, smaller or faster successor (HTTP clients, dates, validation, CLI parsing, logging)

Use current facts, not memory: check the installed version, release notes, deprecation notices, official migration guides and the package's repository. Examples age; the question is always what is better for this repo now.

If nothing worth changing exists, say why in a few lines and stop.
Never commit, push, publish, deploy or change secrets unless I ask.
Propose only free, open-source tools: no paid tools or hosted services unless I ask.
Prefer removing a tool, config or dependency over adding one. Fewer moving parts and less custom glue are wins.
Do not trade a mature tool for an experimental one because of a benchmark. New alternatives must solve a real problem here and leave a fallback.
Preserve behavior and custom config unless I agree otherwise. Ask before prerequisites (Node, runtime or package-manager upgrades), public API or output-format changes, or dropping coverage.

## 1. Audit

Read the manifests, lockfile, scripts, CI, hooks, editor config and tool configs, including nested ones. List tools by job: runtime and version pinning, package manager, dev server, build and bundling, test, lint, format, type check, CI setup and caching, release, git hooks, plus runtime dependencies that are actually imported.

For every direct dependency and separate tool in the workflow, check:

- Maintenance: deprecated, archived, stale releases, unresolved security or compatibility issues, or a successor named by the maintainer.
- Maturity and fit: adoption, support for current runtimes and frameworks, needed file types and frameworks, license, and fit with the rest of the stack.
- Overlap: two tools doing one job, config duplicated between tools, or custom scripts reimplementing a standard feature of the package manager, test runner, CI platform or an existing tool.
- Performance: a measured slow phase, heavy startup, repeated work, or a published benchmark worth testing on this repo.
- Upgrade path: official migration guide or codemod, feature parity, plugin escape hatches, and compatibility of the rest of the dependency graph.

Produce a shortlist: current → proposed, job, reason, evidence (links or command output), known gaps, risk, and effort (S/M/L). Rank by payoff over risk and effort. Skip churn for its own sake. Include what you rejected and why.

Stop here and wait for me to pick.

## 2. Migrate

Work one candidate at a time, in ranked order. After each accepted migration, stop so I can review and commit it before the next one, and re-baseline.

1. **Baseline before editing.** Record wall time for install, lint, format check, type check, test and build; test and snapshot counts; per-project test file lists; output and bundle sizes; existing failures; and the effective config for representative files. Note cold versus warm runs and cache state. Use repeated runs and medians. For published packages, pack a tarball and run consumer checks before migrating. Before swapping a build tool, capture the output of custom hooks, banners and transforms.
2. **Check prerequisites.** Check installed versions, runtime and package-manager constraints, framework and plugin compatibility, and the repo's release-age or quarantine rules. Use the official migration guide and tool for the installed version. If a prerequisite is missing or the migration does not support this setup, stop on that candidate and say what it needs.
3. **Preserve behavior.** Find every place the old tool is invoked or configured: scripts, CI, hooks, editor config, docs, nested configs, ignores, overrides and plugins. Match files, ignores, overrides, options and severities. A new tool or major version can change defaults without any error (formatter line width, a test runner clearing mock call history before each test): pin the old values you relied on. Use the official codemod or migration command where available, review its diff and warnings, restore lost custom steps, and undo unrelated edits. Do not disable rules, narrow checks or accept fewer tests to get a green run. If a gap remains, first check whether the new tool can load the old plugin; otherwise keep the old tool only for that gap and say exactly what it still covers and what would be lost by removing it.
4. **Prove parity.** Trigger known violations in a disposable copy to confirm lint and type-check rules still fail. Run tests against source and built output, and compare per-project test file lists and collected, passed, failed and skipped counts across supported runtimes; a missing suite or collection error is a failure even on exit 0. For runtime libraries, exercise the affected behavior and edge cases. Then apply the matching trap below.
5. **Compare and decide.** Rerun the same measurements on matching inputs and cache states, plus the repo's full verify gate. Report before and after medians, parity gaps, and work shifted elsewhere. The benefit is the one the shortlist promised: a faster step, a tool, dependency or config removed, a move off an unmaintained package, or a bug the old setup missed. If it did not appear, or behavior regresses, revert only your experimental edits and report no change. If accepted, remove only dependencies that are now unused, update scripts, CI, hooks, editor config and docs that reference the old tool, and note when tuning should be revisited.

CI and test runners get the same parity treatment. For example, when replacing hand-rolled cache, changed-test or shard scripts with a built-in feature: prove a changed input misses the cache, keep the full suite on main, fail on a missing shard report, and seed a failure in a case that should now run to confirm CI goes red.

## Traps by kind of swap

- **Linter:** if only a few low-impact rules still need the old linter, name them, say what they would stop catching and ask whether to drop them with it. Where both must stay, turn off only the overlaps you verified.
- **Formatter:** format twice and require a clean second diff. Check ignored regions, lockfiles and generated files for unwanted changes, and keep the reformat separate from every other edit.
- **Bundler:** compare entries, export conditions, formats, externals, declarations, source maps and generated routes. Compare custom transforms and banners with minification off, so the minifier cannot hide a missing step. For a published package, test ESM and CJS imports from the packed tarball in a clean install, and type-check a consumer.
- **Type checker:** compare the files checked and the diagnostics (codes and locations) on deliberate errors in a disposable copy, including a template-only error for Vue. Keep the old checker for emit, declarations or framework files the new one does not cover, and never bypass a peer dependency conflict.
- **TypeScript runner:** Node's built-in support only strips types: no type check, no enums, parameter properties, decorators or `.tsx`, no `tsconfig` path aliases. `ts-node` type-checks by default, so make sure something still checks those files. Compare output, watch restarts and exit codes for every script, shebang and loader path, and keep a version pin until the replacement gives the same version locally and in CI.
- **Git hooks:** in a disposable clone, stage one edit and leave another unstaged in the same file. The old and new hooks must leave the same staged and unstaged diffs, both when the check passes and when it fails.
- **Real-browser tests:** ask first, since this adds a browser to CI. Start with one file whose mocks could hide a bug you can name, reproduce that bug and see the test fail, and check that no test disappeared or runs twice.

## Report

1. **Migrations done:** what changed, parity gaps, before and after medians (cold and warm), and what the old tool still covers.
2. **Reverted or skipped:** what you tried or rejected and why.
3. **Remaining queue:** next candidates and the prerequisite or approval each needs.
