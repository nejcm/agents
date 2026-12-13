# Dead code: knip (JS/TS)

The verified worked example of [dead-code.md](dead-code.md): its general part applied to knip,
run end to end.

For JS/TS repos (a `package.json` at the root); per-workspace baselines are not covered.
Commands, flags and file names below are from <https://knip.dev> as read on 2026-12-13
([getting started](https://knip.dev/overview/getting-started),
[configuration](https://knip.dev/overview/configuration),
[bulk suppressions](https://knip.dev/features/bulk-suppressions),
[CLI](https://knip.dev/reference/cli),
[reject new suppressions](https://knip.dev/guides/reject-new-suppressions),
[CI](https://knip.dev/guides/using-knip-in-ci)). Recheck them when the installed major is not 6.

Run live on 2026-12-13 with knip 6.55.0 (npm 11, pnpm 11.3, yarn 1.22, bun 1.4; GitHub-hosted
`ubuntu-latest`): the installs, the baseline, the negative control and the CI step below.

## Detect

- Config: `knip.json`, `knip.jsonc`, `.knip.json`, `.knip.jsonc`, `knip.ts`, `knip.js`,
  `knip.config.ts`, `knip.config.js`, or a `knip` key in `package.json`.
- Version: `knip` in `devDependencies` and the lockfile's resolved version.
- Use: `knip` in `package.json` scripts and in the CI workflow files.
- Baseline: `.knip-suppressions.json` (`.knip-suppressions.production.json`,
  `.knip-suppressions.strict.json` for those modes).

## Adopt

Steps 4 to 7 of [adopt.md](adopt.md#steps), in the scratch worktree, with the repo's package
manager (`npm` shown; `pnpm add -D --save-exact`, `yarn add -D --exact`, `bun add -d --exact`).

1. **Install pinned**: knip 6.55.0 needs Node.js `^20.19.0 || >=22.12.0` (`npm view knip
   engines`), else stop. After the repo's own install command:

   ```bash
   npm view knip version
   npm install -D --save-exact knip@<that version>
   ```

   No peer dependencies (`npm view knip peerDependencies` is empty). Add the script
   `"knip": "knip"`. Below, `npx knip` is `pnpm exec knip`, `yarn knip` or `bunx knip` elsewhere.
2. **Bulk suppressions present**: `npx knip --help | grep -e --suppress-all`. No match: this
   version has no native baseline, stop.
3. **Config**: none to start (defaults: entry `index.{js,ts}`, `src/index.{js,ts}`, project
   `**/*.{js,ts}`). Run `npx knip`; exit 2 means it did not run (bad input, config load error),
   which is fixed before going on. Add a `knip.json` only for what the run shows is needed
   (entry files, workspaces), with `"$schema": "https://unpkg.com/knip@<major>/schema.json"`. A
   finding where knip is wrong is a false positive: fix it with config or a JSDoc tag
   (`@public`, `@internal`), never the baseline.
4. **Baseline**: `npx knip --suppress-all` writes `.knip-suppressions.json` at the project root
   and exits 0; only issue types whose rule is `error` are suppressed. The file is committed.
   Entries are keyed by file path, so a moved file's findings show as new.
5. **Gate command**: `npx knip --check-suppressions`: fails on an issue the file does not
   list (exit 1) or on an entry that no longer applies, and exits 0 otherwise.
6. **Negative control**, with that command:
   1. baselined tree: exit 0;
   2. add `export const guardrailsNegativeControl = 1;` to a source file another file imports
      (not an entry file: knip skips entry-file exports without `--include-entry-exports`):
      exit 1, and the output names `guardrailsNegativeControl`;
   3. restore the file's saved content ([adopt.md](adopt.md#steps) step 6; not `git checkout --
      <file>`, which would also drop a `@public` tag added in step 3): exit 0.

   No source file that another file imports (every module is an entry file): the control is
   unavailable; report it and stop.
7. **CI step**, advisory, in the job that already installs dependencies:

   ```yaml
   - name: knip (advisory)
     continue-on-error: true
     shell: bash
     run: |
       set -e
       npx knip --check-suppressions
       test -f .knip-suppressions.json || exit 0
       depth=""
       [ "$(git rev-parse --is-shallow-repository)" != true ] || depth=--depth=1
       git fetch --no-tags $depth origin "+refs/heads/<base>:refs/remotes/origin/<base>"
       git cat-file -e "origin/<base>:.knip-suppressions.json" 2> /dev/null || exit 0
       trap 'rm -f .knip-suppressions.base.json' EXIT
       git show "origin/<base>:.knip-suppressions.json" > .knip-suppressions.base.json
       npx knip --suppressions-location .knip-suppressions.base.json
   ```

   The second run reads the base branch's file, so entries a pull request added with
   `--suppress-all` fail it; entries it pruned are reported as out of date and do not ("A regular
   `knip` run only reads the file", [bulk suppressions](https://knip.dev/features/bulk-suppressions)).
   This differs from the [upstream sequence](https://knip.dev/guides/reject-new-suppressions),
   which runs `git restore --source=origin/main -- .knip-suppressions.json` and leaves the base
   file in the checkout, where a later clean-tree step would fail the job. Here the checkout's
   file is untouched: the base copy is read through `--suppressions-location` ("Path to the
   suppressions file", [CLI](https://knip.dev/reference/cli)) and removed when the step ends. The
   fetch, its `--depth=1` and `shell: bash` are explained under [CI step](dead-code.md#ci-step). The flag
   also takes a path outside the project root, absolute or relative to the working directory; a path with no file there means
   no suppressions, so every baselined finding is reported and the run exits 1.

   With `persist-credentials: false` in a private repo, add the `GH_TOKEN` env from
   [CI step](dead-code.md#ci-step) and replace the lines from `depth=""` to `git show` with:

   ```bash
   trap 'rm -f .knip-suppressions.base.json' EXIT
   gh api -H "Accept: application/vnd.github.raw" \
     "repos/$GITHUB_REPOSITORY/contents/.knip-suppressions.json?ref=<base>" > .knip-suppressions.base.json || exit 0
   ```

## Profile line

Baseline `.knip-suppressions.json`, step `"knip (advisory)"`, negative control exit codes
`(0, 1, 0)`, no `unverified`.

## Keeping knip

For the user, not run by this skill:

- A finding fixed: `npx knip --prune-suppressions` locally, committed with the fix.
- A knip upgrade: findings can change; rerun `--suppress-all` in the upgrade PR after reviewing
  them.
- An entry may carry extra fields (`"ticket"`, an owner); knip keeps them and gives them no
  meaning.
