# Dead code

Unused files, exports, declarations and dependencies, for any language. Detect the repo's
languages first, then pick a tool per language. This file holds for every tool;
[dead-code-knip.md](dead-code-knip.md) is the one tool run end to end, the worked example for
JS/TS. Any other tool is *unverified* ([Invocation](../SKILL.md#invocation)).

## Detect the stack

Facts from the tree, not from the profile's `Stack` alone (it may be behind `HEAD`):

1. **Languages**: count tracked source files by extension (`git ls-files | sed -n 's/.*\.//p' |
   sort | uniq -c | sort -rn`), leaving out vendored, generated and fixture paths. A language
   with only scripts or config files is not a target.
2. **Projects**: each manifest is one project root (`package.json`, `pyproject.toml` or
   `setup.cfg`, `go.mod`, `Cargo.toml`, `Package.swift`, `build.gradle(.kts)` or `pom.xml`,
   `*.csproj` or `*.sln`, `Gemfile`, `composer.json`), and its workspace settings say whether
   nested ones are one project or several.
3. **Already running**: per project, a dead-code tool in the dev dependencies, its config file,
   a script or a CI step that calls it, and the linter rules for unused imports and locals.
   Credit those; a tool already gated in CI with a baseline is reported, not re-adopted.

Report one line per language: share of source files, project roots, what already runs, and the
tool proposed from [Choosing a tool](#choosing-a-tool) or `none found`. The user picks which to
adopt; each is its own `guardrails adopt <tool>`.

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
| JS/TS | knip ([verified](dead-code-knip.md)) | unused files, exports, dependencies |
| Python | vulture; Ruff `F401`/`F841` cover imports and locals only | unused functions, classes, variables |
| Go | `deadcode` (`golang.org/x/tools/cmd/deadcode`), staticcheck `U1000` | unreachable functions, unused identifiers |
| Rust | the compiler's `dead_code` lint; cargo-machete or cargo-udeps | unused items; unused dependencies |
| Swift | SwiftLint `unused_declaration` (`swiftlint analyze`); Periphery is commercial since 2026, its open-source repo archived | unused declarations |
| Kotlin, Java | detekt, PMD unused-code rules | unused private members |
| C# | Roslyn `IDE0051`, `IDE0052` | unused private members |
| Ruby | debride | unused methods |
| PHP | PHPStan with `shipmonk/dead-code-detector` | unused methods, constants, classes |

Only the knip row was run here; the others are *unverified*. Any other stack: find the current
tool the same way, or report none found. Prefer a tool the repo can pin and run itself over a
hosted or commercial service.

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
  production; a tool with a production mode reports it. Adopt the default mode
  ([one mode, one baseline](#best-practices)).

## Baseline

- **Native suppressions** when the tool has a file it writes, checks and prunes (knip's
  [`.knip-suppressions.json`](dead-code-knip.md#adopt)): commit it, gate on "no finding outside the file".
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
  neither. Not run on a real repo or in CI: *unverified*.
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
The general shape, of which [knip's step](dead-code-knip.md#adopt) is the verified instance:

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

The profile's [`Guardrails` line](../../setup-factory/references/profile.md), advisory, naming the
baseline file, the CI step and the negative control's exit codes, with `unverified` after the
version for any tool without a verified reference (knip's: [dead-code-knip.md](dead-code-knip.md#profile-line)).
