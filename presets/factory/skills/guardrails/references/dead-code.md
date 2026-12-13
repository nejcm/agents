# Dead code

Unused files, exports, declarations and dependencies, for any language. The general part holds
for every tool; [Verified: knip (JS/TS)](#verified-knip-jsts) is the one tool run end to end.
Any other tool follows the general part with commands from its current docs, cited, and is
reported unverified until run on a real repo ([Invocation](../SKILL.md#invocation)).

## What the tool must find

- Unused files (modules nothing imports), unused exports and declarations (functions, classes,
  types, members), unused and unlisted dependencies.
- Across files: a linter's unused-import and unused-local rules see one file. Credit what the
  repo's linter already catches and adopt only for the part it misses.
- Output that names each finding by kind, path and symbol, and an exit code that tells findings
  from a crash or usage error. Without both, steps 5 and 6 of [adopt.md](adopt.md#steps) cannot
  be met: stop.

## Choosing a tool

Examples, not a fixed list. Before naming one, check its current docs and release activity, cite
them, and prefer a newer or better-maintained tool when one exists. One tool per language; a
monorepo with two languages is two adoptions.

| Stack | Examples | Finds |
| --- | --- | --- |
| JS/TS | knip ([verified](#verified-knip-jsts)) | unused files, exports, dependencies |
| Python | vulture; Ruff `F401`/`F841` cover imports and locals only | unused functions, classes, variables |
| Go | `deadcode` (`golang.org/x/tools/cmd/deadcode`), staticcheck `U1000` | unreachable functions, unused identifiers |
| Rust | the compiler's `dead_code` lint; cargo-machete or cargo-udeps | unused items; unused dependencies |
| Swift | Periphery | unused declarations |
| Kotlin, Java | detekt, PMD unused-code rules | unused private members |
| C# | Roslyn `IDE0051`, `IDE0052` | unused private members |

Only the knip row was run here; the others are names to check, unverified. Any other stack: find
the current tool the same way, or report none found.

## Configure

False positives are fixed in config, never the baseline: a baselined false positive hides the
real finding that later takes its place.

- **Entry points**: what runs without being imported: binaries, scripts, server and worker
  mains, test files, config files tools load by name, package `exports`. Start from the tool's
  defaults, run it, add only what the run shows is missing.
- **Frameworks**: code reached by convention (routes, pages, migrations, CLI commands,
  dependency-injection and plugin registrations). Use the tool's plugin or preset for the
  framework when it has one, else entry patterns.
- **Reflection and dynamic use**: names reached by string, decorator or serialization. Mark at
  the declaration when the tool has a tag or attribute for it, so the reason sits with the code.
- **Generated code**: excluded by path, the same paths the linter excludes.
- **Public API** of a library: exports used by no file in the repo are its purpose. Declare the
  package's entry points or mark the symbols public; do not turn the export rule off.
- **Tests**: decide once whether test code counts as a use. Code used only by tests is dead in
  production; a tool with a production mode reports it. This slice adopts the default mode only.

## Baseline

- **Native suppressions** when the tool has a file it writes, checks and prunes (knip:
  [below](#verified-knip-jsts)): commit it, gate on "no finding outside the file".
- **No native file**: [adopt.md](adopt.md#contract)'s comparison. The gate writes one sorted line
  per finding, `<kind> <path> <symbol>` with no line number, and fails only on lines the base
  branch's committed list lacks (`comm -13 <base list> <current list>`).
- **A name list is not a full baseline**: vulture's whitelist (`vulture <paths>
  --make-whitelist > whitelist.py`, then `vulture <paths> whitelist.py`,
  <https://github.com/jendrikseipp/vulture>) holds names without paths. Run on a toy tree with
  vulture 2.16 on 2026-12-13: debt whitelisted exits 0, a new unused function exits 3 and is
  named, removed exits 0. Two limits seen there: a listed name hides every later unused
  declaration with that name, in any file, and an entry whose code is gone is not reported.
  Usable as the baseline with both stated to the owner; the identity comparison above has
  neither. Not run on a real repo or in CI: unverified.
- Never a count. Ask who owns the baseline before writing it.

## Negative control

Per [adopt.md](adopt.md#steps) step 6, with the gate command:

1. baselined tree: exit 0;
2. add one unused symbol of a kind the tool reports, named `guardrailsNegativeControl` in the
   language's casing: an export in a module another file imports, or a private function nothing
   calls. Not in an entry file or a public-API module, where unused exports are allowed. The gate
   exits nonzero and its output names the symbol;
3. restore the file's saved content: exit 0.

A tool that reports only some kinds (private members only) is controlled with that kind, and the
report says which kinds the gate does not cover. No file where the violation would count: the
control is unavailable; report it and stop.

## CI step

Advisory, in the job that already installs dependencies ([adopt.md](adopt.md#steps) step 7).
The general shape, of which the knip step below is the verified instance:

1. run the gate command on the checkout;
2. read the baseline as the base branch has it, and run the gate against that copy, so entries a
   pull request added to the baseline fail it while entries it pruned do not;
3. leave the checkout's files as they were (the base copy goes to a temp file, removed when the
   step ends).

GitHub Actions facts, verified with the knip step on `ubuntu-latest` on 2026-12-13 and
independent of the tool:

- `git fetch --no-tags origin "+refs/heads/<base>:refs/remotes/origin/<base>"` names the base ref
  itself, so it works at any checkout depth; add `--depth=1` only when `git rev-parse
  --is-shallow-repository` prints `true` (on a full clone it would cut the history later steps
  use). `git cat-file -e "origin/<base>:<file>"` fails when the base has no baseline yet: the
  step then ends with exit 0, skipping the second run.
- A checkout with `persist-credentials: false` in a private repo has no credentials for that
  fetch (`fatal: could not read Username`, exit 128, so the step fails on every run). There, add
  `env: GH_TOKEN: ${{ github.token }}` to the step and read the file with `gh api -H "Accept:
  application/vnd.github.raw" "repos/$GITHUB_REPOSITORY/contents/<file>?ref=<base>"`.
- `shell: bash`, because a Windows runner's default shell is PowerShell.
- `continue-on-error: true` on the step, not the job.

## Keeping it

For the user, not run by this skill:

- A finding fixed: remove its baseline entry in the same commit (the tool's prune command when
  it has one). The baseline only shrinks; a pull request that grows it needs its owner.
- A tool upgrade: findings can change. Review them and re-baseline in the upgrade pull request,
  never in a feature one.
- A new false positive: config, in the pull request that introduced the pattern.
- Stale entries (the code is gone, the entry remains) are pruned; a tool that does not report
  them needs the baseline regenerated and diffed from time to time.

## Best practices

- Delete, do not comment out or flag: version control keeps the old code.
- Burn the baseline down in small pull requests by kind (unused dependencies and files first:
  cheapest to confirm, largest effect), each passing the tests.
- Before deleting an export or file, search for uses the tool cannot see: other repos, string
  lookups, docs, published API. A symbol removed from a published package is a breaking change.
- Keep the gate advisory until the false-positive rate is known
  ([promotion](adopt.md#steps), step 7).
- One mode, one baseline: a stricter mode (production only, strict) is its own adoption with its
  own file and CI step.

## Profile line

`<tool> <version>, <pending / adopted at <short SHA>>; config <file / defaults>; baseline <file>,
owner <who>; advisory; CI <workflow> / <job> step "<name>"; negative control <YYYY-MM-DD> pass
(<exit codes>); promote when <criterion>; exclusions <patterns / none>`, with `unverified` after
the version for any tool but knip.

## Verified: knip (JS/TS)

For JS/TS repos (a `package.json` at the root). Commands, flags and file names below are from
<https://knip.dev> as read on 2026-12-13
([getting started](https://knip.dev/overview/getting-started),
[configuration](https://knip.dev/overview/configuration),
[bulk suppressions](https://knip.dev/features/bulk-suppressions),
[CLI](https://knip.dev/reference/cli),
[reject new suppressions](https://knip.dev/guides/reject-new-suppressions),
[CI](https://knip.dev/guides/using-knip-in-ci)). Recheck them when the installed major is not 6.

Run live on 2026-12-13 with knip 6.55.0 (npm 11, pnpm 11.3, yarn 1.22, bun 1.4; GitHub-hosted
`ubuntu-latest`): the installs, the baseline, the negative control and the CI step below. Bulk
suppressions first shipped in 6.55.0 ("Support bulk suppressions (#1532)", its
[release notes](https://github.com/webpro-nl/knip/releases/tag/knip%406.55.0); `knip@6.54.0
--help` lists no `--suppress-all`); step 2 still checks the installed one.

### Detect

- Config: `knip.json`, `knip.jsonc`, `.knip.json`, `.knip.jsonc`, `knip.ts`, `knip.js`,
  `knip.config.ts`, `knip.config.js`, or a `knip` key in `package.json`.
- Version: `knip` in `devDependencies` and the lockfile's resolved version.
- Use: `knip` in `package.json` scripts and in the CI workflow files.
- Baseline: `.knip-suppressions.json` (`.knip-suppressions.production.json`,
  `.knip-suppressions.strict.json` for those modes).

### Adopt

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
   fetch, its `--depth=1` and `shell: bash` are explained under [CI step](#ci-step). The flag
   also takes a path outside the project root, absolute or relative to the working directory; a path with no file there means
   no suppressions, so every baselined finding is reported and the run exits 1.

   A checkout with `persist-credentials: false` in a private repo cannot run that fetch
   ([CI step](#ci-step)). There, add `env: GH_TOKEN: ${{ github.token }}` to the step and replace
   the lines from `depth=""` to `git show` with:

   ```bash
   trap 'rm -f .knip-suppressions.base.json' EXIT
   gh api -H "Accept: application/vnd.github.raw" \
     "repos/$GITHUB_REPOSITORY/contents/.knip-suppressions.json?ref=<base>" > .knip-suppressions.base.json || exit 0
   ```

### Keeping knip

For the user, not run by this skill:

- A finding fixed: `npx knip --prune-suppressions` locally, committed with the fix.
- A knip upgrade: findings can change; rerun `--suppress-all` in the upgrade PR after reviewing
  them.
- An entry may carry extra fields (`"ticket"`, an owner); knip keeps them and gives them no
  meaning.

### knip profile line

`knip <version>, <pending / adopted at <short SHA>>; config <file / defaults>; baseline .knip-suppressions.json, owner <who>;
advisory; CI <workflow> / <job> step "knip (advisory)"; negative control <YYYY-MM-DD> pass
(0, 1, 0); promote when <criterion>; exclusions <ignore patterns, workspaces / none>`.

Not covered by this slice: production and strict modes (each has its own suppressions file and
needs its own CI step), and per-workspace baselines.
