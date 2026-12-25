---
description: Make what users download and wait for smaller and faster (bundle size, duplicates, caching, chunking, tree-shaking, server cold starts), keeping only changes that measurably help
---

# Load speed

Make this app load faster for its users. Measure the production build first, change one thing at a time, and keep a change only if it helps beyond run-to-run noise. For a library with no app, go to "Libraries"; for a server or Worker, "Server and Worker startup".

## Rules

- Judge in a browser against a production build, with production-like cache headers and matching network conditions. Smaller output or fewer requests is not proof; the page being usable sooner, or fewer bytes actually downloaded, is.
- Tune what is here. If the fix is upgrading or swapping the bundler, propose it as a separate migration.
- Prefer removing code and imports to adding config or dependencies. Free, open-source tools only.
- Preserve behavior, custom scripts and config unless I agree otherwise.
- Ask before turning on an experimental option, or upgrading to get one. Remove it if there is no measured gain. A temporary local report that you remove afterwards needs no approval.
- Alternate original and changed runs (A, B, A, B) so machine drift hits both sides.
- When something waits for my approval, continue with the rest and list it in the report.
- Never commit, push, publish or deploy unless I ask.

## Measure

For the busiest entry route and a few others, cold and repeat visits, at least three runs each, report medians. Use a browser tool that is already available (DevTools trace, Lighthouse, a Playwright script):

- compressed JavaScript and CSS actually loaded, and request count
- first and largest contentful paint (FCP, LCP), and time until the first interaction works
- emitted sizes and chunk count

Then find out why with a per-module bundle report. With Rolldown, temporarily add `bundleAnalyzerPlugin({ format: 'md' })` from `rolldown/experimental` (the copy your build uses). It writes `analyze-data.md` into the build output: remove the plugin and the report afterwards, even if the build fails, and never ship or upload it. Its suggestions are leads, not savings.

Rank by cost on the routes people use. If nothing is worth fixing, say so and stop.

## Tune

Typical causes, shown for Vite and Rolldown; use the equivalent in other stacks. Work in rank order; when two rank alike, take the earlier one here:

- **Code loaded before it is needed:** trace large modules back to the import that pulls them in, and lazy-load heavy routes and features. Look for code downloaded before first paint but barely used. Do not improve a paint number by changing what the largest visible element is, and time the first interaction that now needs the deferred code.
- **The same dependency shipped twice:** confirm both copies reach the same browser session (two lockfile entries are not evidence). Skip incompatible versions or peer ranges, and packages that keep separate state on purpose. First fix a wrong dependency declaration in a package we own; otherwise add just that package to `resolve.dedupe`, without forcing a version override. Check component state, tests, hot reload, and server rendering and hydration if used.
- **Unchanged libraries downloaded again after a deploy:** build, change one visible string, build again. From the same origin, load the first build cold, then revisit the second with the cache intact. If a large, rarely changing dependency downloads again because it shares a chunk with app code, give it one narrow group in `output.codeSplitting.groups` (under `build.rolldownOptions` in Vite). Check for new circular imports, extra code in the initial load, initialization order and styles. Confirm with a second edit, remove the test edits, and do not maintain lists of individual modules. If importers get new hashes only because a chunk they import changed, try `build.chunkImportMap` separately (latest Vite, experimental): check the browser targets support `import.meta.resolve` without changing them, skip it with `experimental.renderBuiltUrl`, count the HTML and import map in transferred bytes, and load every route.
- **Too many tiny chunks:** with the latest Rolldown, try `output.codeSplitting.inlineChunks` with several `maxSize` values, for the browser build only (under `environments.client` when the same config also builds the server; not for libraries), against a baseline with inlining off. Count generated runtime chunks too. It can add bytes, so keep it only if a route becomes usable sooner with no material regression elsewhere. Do not write a disabled default.

Anything else that ranks high (oversized images, late fonts, blocking third-party scripts) gets the same treatment: find the cause, make one change, prove it.

## Libraries

For a package others import, check that one import does not drag in the rest:

1. Pack it, install it in a throwaway consumer that imports one export, build for production, and record included modules, compressed JavaScript and CSS. Repeat with a second export in a separate consumer.
2. Trace a module that survives but is not used: top-level code, re-exports, styles, polyfills, registrations, global writes. Leave what is required.
3. Fix one proven cause. Put `/* @__PURE__ */` on a pure factory call (its arguments may still run). Narrow `sideEffects` only after auditing the whole package, listing every shipped file with import-time effects, including CSS and initialization files.
4. Pack again and rebuild clean consumers: the unused code is gone, styles apply, required registration runs exactly once, every entry format works and the library's checks pass.

## Server and Worker startup

For a Node, Bun, Deno or Worker server whose cold start people notice. Use local test data and bindings, and do not deploy.

1. From separate cold starts, time startup until a real readiness signal (such as a successful local health check; for a Worker, its top-level evaluation, for example with `wrangler check startup`), then the first request to a common route and to the route using the suspect import.
2. Check how much of startup is loading our modules. Stop if the bottleneck is elsewhere.
3. Trace a costly startup import to its callers and load it only in the route that needs it, keeping required initialization and error handling.
4. Report startup, first request and their total for each route, labelled as local measurements. Reject a change that only moves the delay onto users, and never signal readiness earlier to improve the number.

## Independent review

When the tuning is done and before the report, have a fresh agent review all the changes together. Skip this if you kept no changes.

- **Who:** a new session of a strong model from a different family than the one that made the changes, through a subagent or another agent CLI that is already installed and logged in. If none works, use a fresh session of the same family and say in the report what you tried. If you cannot start any reviewer, report the work as unreviewed.
- **What it gets:** this prompt as the rules to check against, the full diff against the starting point (including uncommitted and new files), and the before and after numbers with the commands behind them. Leave out your reasoning and your own verdict. It leaves the working tree alone and runs its checks in a disposable copy that includes your uncommitted changes, so give it write access to a temporary directory.
- **Its job:** assume the speed was bought by cutting a corner, and find where. Rerun the most important measurement and the riskiest checks instead of trusting the report. Look for bugs, security holes, bad practice and complexity the gain does not justify, and especially:
  - lazy-loaded code with no loading or error state, or that fails when a deploy removes the old chunks
  - private or per-user responses cached publicly, and stale content served after a deploy
  - dropped styles, polyfills, registrations or initialization, changed load order, raised browser targets, and hydration errors
  - analyzer reports, source maps or server-only code shipped to users, and weakened security headers
  - a better metric without a better page: layout shift, or delay moved to the first interaction, a later route or the first request
- **Findings:** each needs a reproduction or the exact line that proves it. Fix the real ones at the cause, or revert the change; a gain that only exists because of the cut corner does not count. Measure again after a fix, and have the same reviewer, or a fresh session of the same model, check it. After two rounds, or if you disagree with a finding, leave the decision to me and list it as open.

## Report

Before and after for each route, cold and repeat: bytes, requests, FCP, LCP, time to first interaction. Keep bytes removed separate from bytes only deferred to a later route. List what you tried and reverted, any cost moved elsewhere, and when the tuning should be revisited. Add the independent review: which model did it, what it reran, what it found, and what is still open.
