---
description: Audit the repo's tools and dependencies for better-maintained, more capable or faster alternatives, then migrate the ones you pick with baseline measurements and behavior-parity checks
---

Audit this repository's toolchain and dependencies for better alternatives. Show me a shortlist, then migrate the ones I pick.

Check every swap below that matches a tool in this repo, then look beyond the list. The exact commands and breaking changes for the common ones are under "Known swaps".

- ESLint → Oxlint, Prettier → Oxfmt
- older Vite → latest Vite (with Rolldown), older Vitest → latest Vitest, Jest → Vitest
- tsup or Rollup → tsdown or Rolldown
- webpack or Create React App → Vite or Rolldown
- `tsc` or `vue-tsc` → a faster type checker (latest TypeScript, tsrs, `bun check`), or type-aware lint and type check in one pass (Oxlint)
- `tsx`, `ts-node` or a separate version manager → the runtime's built-in TypeScript support and one version pin
- Husky and lint-staged → hk or Lefthook
- jsdom mocks of layout, scrolling or focus → a real-browser test project (Vitest Browser Mode) for just those files
- separate CI runtime, package-manager, install and cache steps → one pinned setup action; hand-rolled CI caching, affected-test selection or sharding → the task or test runner's built-in feature
- an unmaintained runtime package → its maintained, smaller or faster successor (HTTP clients, dates, validation, CLI parsing, logging)

Use current facts, not memory: check the installed version, release notes, deprecation notices, official migration guides and the package's repository. The lists here age; the question is always what is better for this repo now.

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

Produce a shortlist: current → proposed, job, reason, evidence (links or command output), known gaps, risk, and effort (S/M/L). Rank by payoff over risk and effort. Skip churn for its own sake. Include what you rejected and why, with one line for each listed swap that matches a tool here.

Stop here and wait for me to pick.

## 2. Migrate

Work one candidate at a time, in ranked order. After each accepted migration, stop so I can review and commit it before the next one, and re-baseline.

1. **Baseline before editing.** Record wall time for install, lint, format check, type check, test and build; test and snapshot counts; per-project test file lists; output and bundle sizes; existing failures; and the effective config for representative files. Note cold versus warm runs and cache state. Use repeated runs and medians. For published packages, pack a tarball and run consumer checks before migrating. Before swapping a build tool, capture the output of custom hooks, banners and transforms.
2. **Check prerequisites.** Check installed versions, runtime and package-manager constraints, framework and plugin compatibility, and the repo's release-age or quarantine rules. Use the official migration guide and tool for the installed version. If a prerequisite is missing or the migration does not support this setup, stop on that candidate and say what it needs.
3. **Preserve behavior.** Find every place the old tool is invoked or configured: scripts, CI, hooks, editor config, docs, nested configs, ignores, overrides and plugins. Match files, ignores, overrides, options and severities. A new tool or major version can change defaults without any error (formatter line width, a test runner clearing mock call history before each test): pin the old values you relied on. Use the official codemod or migration command where available, review its diff and warnings, restore lost custom steps, and undo unrelated edits. Do not disable rules, narrow checks or accept fewer tests to get a green run. If a gap remains, first check whether the new tool can load the old plugin; otherwise keep the old tool only for that gap and say exactly what it still covers and what would be lost by removing it.
4. **Prove parity.** Trigger known violations in a disposable copy to confirm lint and type-check rules still fail. Run tests against source and built output, and compare per-project test file lists and collected, passed, failed and skipped counts across supported runtimes; a missing suite or collection error is a failure even on exit 0. For runtime libraries, exercise the affected behavior and edge cases. Then apply the matching trap below.
5. **Compare and decide.** Rerun the same measurements on matching inputs and cache states, plus the repo's full verify gate. Report before and after medians, parity gaps, and work shifted elsewhere. The benefit is the one the shortlist promised: a faster step, a tool, dependency or config removed, a move off an unmaintained package, or a bug the old setup missed. If it did not appear, or behavior regresses, revert only your experimental edits and report no change. If accepted, remove only dependencies that are now unused, update scripts, CI, hooks, editor config and docs that reference the old tool, and note when tuning should be revisited.
6. **Get an independent review** of an accepted migration. Before you stop for me to commit, have a fresh agent review it, and show me the result at that stop.

   - **Who:** a new session of a strong model from a different family than the one that made the changes, through a subagent or another agent CLI that is already installed and logged in. If none works, use a fresh session of the same family and say in the report what you tried. If you cannot start any reviewer, report the work as unreviewed.
   - **What it gets:** this prompt as the rules to check against, this migration's full diff (including uncommitted and new files), and the before and after numbers with the commands behind them. Leave out your reasoning and your own verdict. It leaves the working tree alone and runs its checks in a disposable copy that includes your uncommitted changes, so give it write access to a temporary directory.
   - **Its job:** assume the gain was bought by cutting a corner, and find where. Rerun the most important measurement and the riskiest checks instead of trusting the report. Look for bugs, security holes, bad practice and complexity the gain does not justify, and especially:
     - files, rules, tests or diagnostics the old tool covered and the new one silently skips
     - changed defaults, output, exports, browser targets or runtime behavior that the parity checks missed
     - new packages: maintenance, known vulnerabilities, install scripts, license, lookalike names, and unrelated version bumps in the lockfile
     - leftovers of the old tool in scripts, CI, hooks, editor config or docs
   - **Findings:** each needs a reproduction or the exact line that proves it. Fix the real ones at the cause, or revert the change; a gain that only exists because of the cut corner does not count. Measure again after a fix, and have the same reviewer, or a fresh session of the same model, check it. After two rounds, or if you disagree with a finding, leave the decision to me and list it as open.

CI and test runners get the same parity treatment. For example, when replacing hand-rolled cache, changed-test or shard scripts with a built-in feature: prove a changed input misses the cache, keep the full suite on main, fail on a missing shard report, and seed a failure in a case that should now run to confirm CI goes red.

## Traps by kind of swap

- **Linter:** if only a few low-impact rules still need the old linter, name them, say what they would stop catching and ask whether to drop them with it. Do not propose dropping the old linter when key checks or many rules depend on it, as in some Vue and Svelte setups. Where both must stay, turn off only the overlaps you verified.
- **Formatter:** format twice and require a clean second diff. Check ignored regions, lockfiles and generated files for unwanted changes, and keep the reformat separate from every other edit. Once I have committed it, add that commit to `.git-blame-ignore-revs`.
- **Bundler:** compare entries, export conditions, formats, externals, declarations, source maps and generated routes. Compare custom transforms and banners with minification off, so the minifier cannot hide a missing step. For a published package, test ESM and CJS imports from the packed tarball in a clean install, and type-check an `.mts` and a `.cts` consumer for the formats that ship types.
- **Type checker:** compare the files checked and the diagnostics (codes and locations) on deliberate errors in a disposable copy, including a template-only error for Vue. Compare peak memory too: faster modes can use more. Keep the old checker for emit, declarations or framework files the new one does not cover, and never bypass a peer dependency conflict.
- **TypeScript runner:** Node's built-in support only strips types: no type check, no enums, parameter properties, decorators or `.tsx`, no `tsconfig` path aliases. `ts-node` type-checks by default, so make sure something still checks those files. Compare output, watch restarts and exit codes for every script, shebang and loader path, and keep a version pin until the replacement gives the same version locally and in CI.
- **Git hooks:** in a disposable clone, stage one edit and leave another unstaged in the same file. The old and new hooks must leave the same staged and unstaged diffs, both when the check passes and when it fails.
- **Real-browser tests:** ask first, since this adds a browser to CI. Start with one file whose mocks could hide a bug you can name, reproduce that bug and see the test fail, and check that no test disappeared or runs twice.

## Known swaps

Starting points for step 2.3. "Latest" means the latest stable release. Read the migration guide for every major version between the installed one and the latest, and use only the points below that still apply. Many of these defaults change without an error.

- **ESLint → Oxlint:** `npx @oxlint/migrate --details <flat config>`, plus `--type-aware` for typed rules. Convert a legacy `.eslintrc` to flat config first (`@eslint/migrate-config`). Rules with no native version run through `jsPlugins`; add plugins that live in this repo by hand. If ESLint stays for some rules, `eslint-plugin-oxlint` turns off the overlap.
- **typescript-eslint and `tsc --noEmit` → one Oxlint run:** install `tsrs` next to `oxlint` and turn on `options.typeAware` and `options.typeCheck`. It type-checks only the files Oxlint lints, so keep a separate whole-project check unless the file lists match.
- **`tsc` → `tsrs --noEmit`:** its version follows TypeScript's, so match the two. Try it with and without `--fast`. For Vue it needs `@vue/content-mapper` (check which dist-tag is compatible); keep `vue-tsc` until template errors match.
- **Prettier → Oxfmt:** `oxfmt --migrate prettier`, once per directory with its own config. YAML, JSON5 and TOML configs must become JSON or JS first. Without the migration, line width defaults to 100 instead of 80. Set `sortPackageJson: false` unless the repo already sorted it. Keep Prettier for plugins and file types it does not support.
- **Older Vite → latest:** object-form `manualChunks` is gone and the function form is deprecated: use `codeSplitting.groups`. Default browser targets are newer, so pin the old ones if we support them. Oxc and Lightning CSS now do the minifying, `esbuild.drop` moved to the minifier's `compress` options, and `esbuild` must be installed if a plugin still calls it. Check default imports from CommonJS packages, whose handling changed.
- **Older Vitest → latest:** check the Vite and Node versions it requires first. `clearMocks` is on by default; inline projects inherit the root config; config files in parent directories are no longer found; unawaited async assertions fail (fix those tests). Coverage `include` and `exclude` match more strictly, so compare the reported files. JSON, JUnit and blob reports moved to `.vitest/`: update CI paths and anything reading stdout.
- **Jest → Vitest:** move one directory at a time and keep both runners until results, test and snapshot counts match. Globals are off by default, which also stops Testing Library's automatic cleanup. A `vi.mock` factory must return every export, including `default`. Root `__mocks__` files load only after `vi.mock()`. `mockReset` restores the original implementation. Port custom transformers and snapshot serializers.
- **tsup → tsdown:** preview with `npx tsdown-migrate --dry-run`. It installs an older version that still warns about tsup options: clear every warning before upgrading, because newer versions silently ignore them. Set `format` explicitly (the default is ESM, not CJS), and check `clean`, `target`, output file names and extensions. esbuild plugins need Rolldown versions, and splitting cannot be turned off.
- **Rollup or a custom esbuild script → Rolldown:** move it to `rolldown.config.ts`, or tsdown for a library. Port hooks, banners and minifier settings one by one.
- **`tsx` or `ts-node` → the runtime:** where Node's type stripping is not enough (see the trap above), try `oxnode` from `@oxc-node/cli`, with `oxnode watch` for watch mode. Keep `ts-node` where its type checking is relied on.
- **Faked layout, scrolling or focus → Vitest Browser Mode:** `@vitest/browser-playwright` at the installed Vitest version, plus the renderer for the framework, in its own entry under `test.projects`.

## Report

1. **Migrations done:** what changed, parity gaps, before and after medians (cold and warm), what the old tool still covers, and the independent review (which model did it, what it reran, what it found, what is still open).
2. **Reverted or skipped:** what you tried or rejected and why.
3. **Remaining queue:** next candidates and the prerequisite or approval each needs.
