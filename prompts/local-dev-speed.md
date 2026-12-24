---
description: Make the local development loop faster (dev server, first page, hot reload, tests, hooks, local builds, agent feedback), keeping only changes that measurably help
---

# Local dev speed

Make this repo's local development loop faster. Measure first, tune what is actually slow, and keep a change only if it helps beyond run-to-run noise.

## Rules

- Tune what is here. If the fix is swapping a tool, propose it as a separate migration.
- Prefer removing unneeded work (imports, plugins, config) to adding a tool or dependency. Free, open-source tools only.
- Preserve behavior, custom scripts and config unless I agree otherwise. Never install globally or change my shell, git config or hook path without asking.
- Ask before turning on an experimental option, or upgrading to get one. Remove it if there is no measured gain. A temporary local report that you remove afterwards needs no approval.
- Alternate original and changed runs (A, B, A, B) so machine drift hits both sides.
- When something waits for my approval, continue with the rest and list it in the report.
- Never commit, push or publish unless I ask.

## Measure

Time what a developer or coding agent waits for, at least three runs each, cold and warm cache separately, and report medians:

- install
- dev server start until the page accepts input, for a route people open often and a second one for comparison (server-ready time separately)
- save until the change is visible, and whether hot reload keeps page state
- test rerun in watch mode
- pre-commit and pre-push hooks
- local build
- in a disposable copy, a typical edit until the first reported failure, and a clean edit through all required checks

Rank by time multiplied by how often it happens. If nothing is slow, say so and stop.

## Tune

One change at a time, in rank order. Repeat the same measurements with matching caches and debug logging off. Revert a change with no repeatable gain, or with a material slowdown in another step or route.

Typical causes, shown for Vite; use the equivalent in other stacks:

- **Slow first page:** run `vite --debug transform` once and match slow transforms to the browser's request waterfall, looking for files the page needs but discovers late. Remove unneeded imports first. Then add one or two stable paths to `server.warmup.clientFiles` (`ssrFiles` for server modules). Keep existing entries and never warm whole directories.
- **Still slow to start on a large app:** try Bundled Dev Mode (latest Vite, experimental: `experimental.bundledDev`). Time cold start until interactive, full reload and hot reload separately; the first HTTP 200 may be a fallback page, not readiness. Check the main flows and plugins, since some do not work yet, and require faster timings, not just fewer requests.
- **Reload on first visit to a lazy route:** start with a fresh, temporary Vite cache and read the optimizer logs. Add the exact late-discovered import to `optimizeDeps.include`; for a tiny, self-contained ESM dependency try `exclude` separately, and never exclude CommonJS. Skip expected rebuilds after lockfile changes, and stop if it does not recur on a fresh start. Check linked workspace packages still update.
- **A plugin we own that runs on every module:** if its `transform` returns early for most IDs, add a hook filter (`transform: { filter: { id }, handler }`). Keep the check inside the handler for hosts that ignore filters, and account for query strings, virtual modules and framework submodules. Require the same transformed IDs and the same emitted output, plus a build speedup, not just fewer calls. For a shared plugin, check a second consumer. Leave third-party plugins and hooks that need every module.
- **Slow local build:** find the bottleneck before changing anything. With the latest Rolldown, temporarily set `devtools: { mode: 'report' }` (under `build.rolldownOptions` in Vite; experimental), build once and read `timing.md` in `node_modules/.rolldown/report/<output dir>/`. Hook calls overlap, so read the code before acting on a number. Restore the setting even on failure, and time builds with reporting off.
- **Build compiles barrel files nothing fully uses:** check the installed default of Rolldown's `experimental.lazyBarrel`; if it is off and a barrel is demonstrably side-effect free, try it. Do not weaken `sideEffects` declarations. CSS must still load and initialization run exactly once. Require a faster build, not just fewer modules.
- **Slow hooks:** pre-commit handles staged files only; the full check belongs in pre-push and CI. Nothing a hook stops running may go unchecked.
- **Slow or noisy agent feedback:** every check prints only what failed (`oxlint --format agent`, `bun test --only-failures`, or the runner's own agent mode left on) and exits non-zero. List the checks required before finishing in `AGENTS.md`, outside any generated block and keeping its existing instructions. Rerunning only the last failures is for retries, never for choosing tests after a new edit; run the full suite when selection is empty or uncertain, and before finishing. Replay the same seeded failure before and after: a missed failure rejects the change.

Anything else that ranks high gets the same treatment: find the cause, make one change, prove it.

## Report

Before and after medians for each step (cold and warm), what you changed, what you tried and reverted, any cost moved elsewhere, when the tuning should be revisited, and any migration worth considering.
