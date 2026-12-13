# Adopt

One tool, one gate, one confirmed diff. Every adopted gate meets the contract below; the
commands come from the tool's verified reference, else the tool is *unverified*
([Invocation](../SKILL.md#invocation)). "The reference" below is the tool's category reference,
or its current docs when the category has none.

## Contract

- **Pinned version**: an exact version in the manifest, never a range, and the lockfile updated
  when the repo tracks one; with none tracked (or the lockfile ignored), the record names the
  missing transitive lock coverage. Never force-add an ignored file. A tool
  with no manifest entry is pinned where it is invoked: the exact version in the CI command
  (`go run <module>@v<x.y.z>`, never `@latest`), or the toolchain version the repo already pins
  for one that ships with it (a compiler lint, `go vet`).
- **Config** in the repo, in the tool's own file.
- **Baseline**: existing findings go into the tool's native baseline or suppression file, so the
  gate fails only on new ones. Never a count-only ratchet: removing one finding and adding
  another leaves the count unchanged and passes. A tool with no native baseline is gated by
  comparing normalized finding identities (rule, path, symbol; no line numbers) with the base
  branch's, failing only on additions.
- **Negative control**, mandatory: a deliberate violation makes the check fail, removing it makes
  it pass, and the baselined debt passes throughout. A gate that never failed proves nothing.
- **Advisory first**: the CI step reports and cannot fail the job, with a recorded criterion for
  promoting it to required.
- **Recorded** in the profile's `Guardrails` section
  ([profile format](../../setup-factory/references/profile.md)).

## Steps

1. **Preconditions**: `git status --porcelain --untracked-files=no` is empty (else stop and ask
   the user to commit or stash them, setup edits included: the diff must hold only this change); the tool's source of commands is settled: a verified
   reference, or the current docs of an *unverified* tool, fetched now (unreachable: stop); the
   profile's `Guardrails` line for it, if any, is reconciled with the tree first: the config and
   baseline files it names are in `HEAD` (`git cat-file -e HEAD:<file>`): `pending` becomes
   `adopted at <short SHA>`, then report the line and stop, unless the user asked to re-baseline
   or promote it; they are in neither `HEAD` nor the working tree (the diff was discarded): drop
   the line and go on; only in the working tree: report the line as still uncommitted and stop.
2. **Detect**, facts only, per the reference: config, installed version, scripts and CI steps
   that already run the tool. Already gated in CI with a baseline: report it and stop.
3. **Scratch worktree**: `git worktree add --detach .factory/tmp/guardrails-<tool> HEAD`, with
   `.factory/tmp/.gitignore` holding `*` (create it if missing). Steps 4 to 7 happen only there;
   the repo's own tree is untouched until step 9.
4. **Install pinned and configure**, per the reference. The version is the latest stable one
   the package registry reports now, named to the user; never one from memory.

   A tool without a verified reference is not installed or run before the user confirms it. Stop
   and show: the package name, its registry page URL, the exact version, the exact install
   command and the docs cited for it; wait for a yes (no: remove the worktree, record nothing).
   That install runs with lifecycle scripts off where the package manager has a flag for it:
   `--ignore-scripts` on `npm install`, `pnpm add`, `yarn add` and `bun add`; `pip install
   --only-binary :all:` ("Do not use source packages", so no `setup.py` runs). Flags as each
   `--help` lists them (npm 12.2.3, pnpm 12.18.0, yarn 1.22.22, bun 1.4.5, pip 26.2.2, read
   2026-12-13); their effect on a package with an install script was not run here: unverified.
   Any other package manager: its current docs, cited, or say that scripts were not disabled.
   A tool that does not work without its install script: report it and ask before rerunning
   with scripts on.
5. **Baseline** the existing findings with the tool's native command, or the identity list of
   the [contract](#contract) when it has none. Ask who owns the baseline
   (who decides when an entry may be added); false positives go to config, not the baseline.
6. **Negative control**, in the scratch worktree, each command and exit code recorded:
   1. the gate command on the baselined tree exits 0;
   2. with the reference's deliberate violation it exits nonzero and its output names the
      violation (a crash or usage error is not a fail: the tool must have run);
   3. with the violation removed it exits 0 again. Removing means restoring the exact content
      saved before step 2 to `<repo root>/.factory/tmp/guardrails-<tool>.control` (`cp -p`;
      outside the scratch worktree, so step 8's diff cannot hold it; copied back, then deleted),
      never `git checkout -- <file>`, which also drops this adoption's own edits to that file.

   Any other result: stop, report it, propose nothing.
7. **CI step**, advisory: added to the workflow that already runs the repo's checks, after its
   install step, with `continue-on-error: true` on the step, so the job, the commit's rollup and
   everything that reads them (branch protection, the factory's `base-red` skip and its revert)
   stay as they are ("Set to `true` to allow a job to pass when this step fails",
   <https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax>). No
   GitHub Actions: propose the same command for the repo's CI system as text, marked unverified.
   Agree a promotion criterion with the user (default: 20 pull-request runs with no failure the
   baseline owner calls a false positive; a step that failed under `continue-on-error` still
   reads `conclusion: success` in `gh run view --json jobs`, so failures are counted from the
   step's log, `gh run view <id> --log`); promotion is dropping `continue-on-error` and adding
   the job to the required checks, both the user's to do.
8. **Diff**: `git add -A && git diff --cached --binary HEAD` in the scratch worktree is the proposed
   change: manifest and lockfile, config, baseline file, CI step. Show it with the negative
   control's three results.
9. **Apply** after the user confirms: `git apply` that diff at the repo root, then
   `git worktree remove --force .factory/tmp/guardrails-<tool>`. Declined: remove the worktree,
   record nothing. Commit, branch or PR only when the user asks now.
10. **Record** the `Guardrails` line in the profile as `pending` (applied, not committed), with
    the section's `Updated` date at the `HEAD` SHA, and say what the user still has to do (commit,
    open the PR, later promotion). It becomes `adopted at <short SHA>` when the commit is asked
    for in step 9, or on the next run's step 1.

## Legacy APIs

No category reference: each tool is *unverified* ([Invocation](../SKILL.md#invocation)), adopted
per the contract. The user names the legacy pattern, never the model, and the rule kind follows
from what it is:

| Kind | When | Tools |
| --- | --- | --- |
| Deprecated symbol | the code's owner can mark the symbol itself | `@typescript-eslint/no-deprecated` with `@deprecated`; pyright `reportDeprecated` with `warnings.deprecated` (Python 3.13 or later) or `typing_extensions.deprecated`; staticcheck `SA1019` |
| Import or API ban | the symbol is third-party, or the ban is on a module or call shape | ESLint `no-restricted-imports`; Ruff `TID251` (banned-api); golangci-lint `depguard`, `forbidigo` |

Existing uses are baselined like any other finding; the gate stops new ones.

## Test kinds

Property-based, fuzzing, snapshot or golden, model-based, differential, contract, mutation,
integration and end-to-end tests are assessed by fit in [audit](audit.md). Adopting their tooling
follows the contract above for the gate only; what to test and how comes from
`testing-best-practices` ([Rules](../SKILL.md#rules)). No scheduled run generates property tests.

For property tests and fuzzing that is its "Property tests and fuzzing" section. With no fuzz
reference, `guardrails adopt <fuzzer>` is *unverified* ([Invocation](../SKILL.md#invocation)) and
departs from this contract in two ways: no baseline (a crash found at adoption is fixed or
adoption stops), and the per-PR gate replays the corpus only.
Its negative control is a seeded crashing input the replay must fail on.
