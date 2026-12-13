# knip

Unused files, exports and dependencies for JS/TS repos (a `package.json` at the root). Commands,
flags and file names below are from <https://knip.dev> as read on 2026-12-13
([getting started](https://knip.dev/overview/getting-started),
[configuration](https://knip.dev/overview/configuration),
[bulk suppressions](https://knip.dev/features/bulk-suppressions),
[CLI](https://knip.dev/reference/cli),
[reject new suppressions](https://knip.dev/guides/reject-new-suppressions),
[CI](https://knip.dev/guides/using-knip-in-ci)). Recheck them when the installed major is not 6.

Not verified from the docs: the first knip version with bulk suppressions (the page names none),
so step 2 checks the installed one; and the package managers' exact-version flags, which come
from each manager's own help.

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

1. **Install pinned**: knip 6 needs Node.js 20.19.0 or later, else stop. After the repo's own
   install command:

   ```bash
   npm view knip version
   npm install -D --save-exact knip@<that version>
   ```

   `typescript` and `@types/node` are peer dependencies; add them the same way only when
   missing. Add the script `"knip": "knip"`.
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
   fetch names the base ref itself, so it works at any checkout depth, and adds `--depth=1` only
   to a shallow clone (on a full one it would cut the history later steps use). Not in the docs:
   how the flag resolves a path outside the project root, so the copy sits beside the original.

## Keeping it

For the user, not run by this skill:

- A finding fixed: `npx knip --prune-suppressions` locally, committed with the fix.
- A knip upgrade: findings can change; rerun `--suppress-all` in the upgrade PR after reviewing
  them.
- An entry may carry extra fields (`"ticket"`, an owner); knip keeps them and gives them no
  meaning.

## Profile line

`knip <version>, <pending / adopted at <short SHA>>; config <file / defaults>; baseline .knip-suppressions.json, owner <who>;
advisory; CI <workflow> / <job> step "knip (advisory)"; negative control <YYYY-MM-DD> pass
(0, 1, 0); promote when <criterion>; exclusions <ignore patterns, workspaces / none>`.

Not covered by this slice: production and strict modes (each has its own suppressions file and
needs its own CI step), and per-workspace baselines.
