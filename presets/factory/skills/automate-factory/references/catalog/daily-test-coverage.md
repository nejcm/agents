# Daily test coverage

- **Trigger**: daily, 06:00 on weekdays.
- **Requires**: `gh` logged in; a coverage report uploaded as a CI artifact on the default branch (profile's `CI`
  or `Baselines`); without one the entry is unavailable, since running the suite here would
  execute code outside the view.
- **Runners**: local, external ticket (at `pr`, as a [ticket spec](../runners.md#external-runners) with period `day` or `week`).
- **Input**: the latest default-branch coverage artifact, the SHA its run measured, and the paths
  changed in the day before that commit's date and not since, so every listed path is the code the
  coverage describes. Trusted: the repo's own CI output and tracked files.
- **Writes**: report to `.factory/reports/daily-test-coverage/<date>.md`; at `draft-pr` or
  `pr`, new tests as one PR.
- **Write levels**: report, draft-pr and pr. `allow`: test paths only (`tests/*`,
  `*.test.*`, `*_test.go`, the repo's own pattern).
- **Steps**: fetch, read-only. `pull_request*` runs are dropped, as in
  [failed-ci-triage](failed-ci-triage.md): a fork PR's branch can share the base's name. A failed
  path listing blocks the run. A coverage run whose SHA is not an ancestor of the checkout (the
  checkout is behind, or the branch was rewritten) ends the run `skipped` `coverage-not-ancestor`
  with one report line and no model call. A path changed after that SHA is left out until a later
  coverage run measures it:

  ```bash
  fetch() {
    local id sha
    read -r id sha <<< "$(gh run list --branch <base> --workflow <workflow> --status success --limit 50 \
      --json databaseId,headSha,event \
      --jq '[.[] | select(.event | startswith("pull_request") | not)][0] | "\(.databaseId) \(.headSha)"')"
    [[ $sha =~ ^[0-9a-f]{40}$ ]] || block "no successful <workflow> run on <base>"
    if ! git merge-base --is-ancestor "$sha" "$ref" 2> /dev/null; then
      echo "skipped: coverage-not-ancestor: run $id measured $sha, not an ancestor of $ref" | tee -a "$report_md"
      run_outcome=skipped run_reason=coverage-not-ancestor
      exit 0
    fi
    gh run download "$id" --name <coverage-artifact> --dir "$view/input/coverage"
    printf '%s\n' "$sha" > "$view/input/coverage.sha"
    git log "$sha" --since="$(($(git log -1 --format=%ct "$sha") - 86400))" --format= --name-only | sort -u \
      > "$view/measured.txt" || block "git log failed"
    git diff --name-only --no-renames "$sha" "$ref" | sort -u > "$view/since.txt" || block "git diff failed"
    comm -23 "$view/measured.txt" "$view/since.txt" > "$view/input/changes.txt"
  }
  ```

- **Choices**: workflow and artifact name.

## Prompt

```text
From the coverage report in input/coverage/, measured at the commit in input/coverage.sha, and
the paths in input/changes.txt (changed in the day before that commit, unchanged since it), list
changed code in repo/ with no test covering it, riskiest first, with file and lines, and for each a
one-line test idea that needs no mock of the unit under test. Name the coverage commit in the
report. Judge no path outside input/changes.txt. Change nothing.
```

## Edit prompt

```text
Read report.md and profile.md. For at most 3 of the riskiest gaps, add tests in the repo's existing
style that pass on the current code and would fail if the covered behaviour broke. Change no
non-test file and no existing test. Run the profile's test recipe. Stop if no gap can be covered
that way.
```

## Ticket

The body of `.factory/tickets/daily-test-coverage.md`, with `<workflow>`, `<coverage-artifact>`,
`<base>` and `<period>` (`day` or `week`, its `Period` line) filled; title
`test: cover risky untested changes`:

```markdown
Download the `<coverage-artifact>` artifact of the latest successful `<workflow>` run on `<base>`
whose event is not `pull_request` or `pull_request_target` (a fork PR's branch can share the
base's name; `gh run list --json databaseId,headSha,event`, `gh run download`) and note that run's
`headSha`. If it is not an ancestor of your checkout
(`git merge-base --is-ancestor`), stop. List the paths changed on `<base>` in the <period> before that SHA's
commit date, minus those changed since it (`git diff --name-only <sha> <base>`; if either listing
fails, stop). Pick at most 3 of the
riskiest changed lines no test covers, from those paths only. Add tests in the repo's existing style that pass on the
current code and would fail if the covered behaviour broke. Change no non-test file and no
existing test. Name the coverage SHA in the PR body. If the download fails or no gap can be
covered that way, stop without pushing or opening a PR.
```

## Follow-up (attended)

At `report`, the user picks a gap and asks their harness to write that test and open a draft PR.
