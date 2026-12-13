import json
import os
import re
import shutil
import time
import unittest

import test_run

CATALOG = os.path.join(test_run.HERE, "..", "references", "catalog", "daily-test-coverage.md")
GH = r"""#!/usr/bin/env bash
echo "gh $*" >> "$LOG"
[ "$1 $2" = "run list" ] || exit 0
[ -n "${RUNS:-}" ] || { echo "7 $COVERAGE_SHA"; exit; }
while [ "$1" != --jq ]; do shift; done
jq -r "$2" "$RUNS"
"""
GIT = r"""#!/usr/bin/env bash
[ "$1 $2 $3" != "diff --name-only --no-renames" ] || exit 1
exec %s "$@"
"""
CLAUDE = r"""#!/usr/bin/env bash
cat input/coverage.sha input/changes.txt > "$LOG.in"
echo report
"""


class CoverageTest(unittest.TestCase):
    setUp_repo = test_run.RunShTest.setUp
    tearDown = test_run.RunShTest.tearDown
    git = test_run.RunShTest.git
    write = test_run.RunShTest.write
    calls = test_run.RunShTest.calls
    records = test_run.RunShTest.records
    run_entry = test_run.RunShTest.run_entry

    def setUp(self):
        self.setUp_repo()
        for name, body in (("gh", GH), ("claude", CLAUDE)):
            with open(f"{self.tmp.name}/bin/{name}", "w") as f:
                f.write(body)
        with open(CATALOG) as f:
            block = re.search(r"```bash\n(.*?)```", f.read(), re.S)[1]
        self.fetch = ("  " + block).replace("\n  ", "\n").strip()
        for k, v in {"<base>": "main", "<workflow>": "ci.yml", "<coverage-artifact>": "coverage"}.items():
            self.fetch = self.fetch.replace(k, v)

    def commit(self, path, days_ago=0):
        self.n = getattr(self, "n", 0) + 1
        self.write(path, f"{self.n}\n")
        self.git("-C", self.repo, "add", "src")
        self.env["GIT_COMMITTER_DATE"] = f"{int(time.time() - days_ago * 86400)} +0000"
        self.git("-C", self.repo, "commit", "-qm", path)
        return self.git("-C", self.repo, "rev-parse", "HEAD").strip()

    def run_fetch(self, sha):
        return self.run_entry("report", subs=[("fetch() { :; }", self.fetch)], extra={"COVERAGE_SHA": sha})

    def test_changes_are_those_the_coverage_run_measured_and_nothing_changed_since(self):
        self.commit("src/measured")
        self.commit("src/both")
        sha = self.commit("src/other")
        self.commit("src/both")
        self.commit("src/after")
        r = self.run_fetch(sha)
        self.assertEqual(r.returncode, 0, r.stderr)
        with open(self.log + ".in") as f:
            self.assertEqual(f.read(), f"{sha}\nsrc/measured\nsrc/other\nsrc/v\ntests/a_test.sh\n")
        self.assertIn(f"gh run download 7 --name coverage --dir ", "\n".join(self.calls()))

    def test_the_day_is_counted_back_from_the_coverage_commit_not_from_the_run(self):
        self.commit("src/older", days_ago=5)
        self.commit("src/measured", days_ago=3.5)
        sha = self.commit("src/coverage", days_ago=3)
        r = self.run_fetch(sha)
        self.assertEqual(r.returncode, 0, r.stderr)
        with open(self.log + ".in") as f:
            self.assertEqual(f.read(), f"{sha}\nsrc/coverage\nsrc/measured\n")

    def test_coverage_from_a_commit_outside_the_checkout_skips_before_any_call(self):
        for sha in ("0" * 40, self.orphan()):
            r = self.run_fetch(sha)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertIn(f"skipped: coverage-not-ancestor: run 7 measured {sha}", r.stdout)
            self.assertEqual((self.records()[-1]["outcome"], self.records()[-1]["reason"]), ("skipped", "coverage-not-ancestor"))
        self.assertFalse(os.path.exists(self.log + ".in"))
        self.assertEqual([c for c in self.calls() if "download" in c], [])

    def orphan(self):
        self.git("-C", self.repo, "checkout", "-q", "-b", "side")
        sha = self.commit("src/side")
        self.git("-C", self.repo, "checkout", "-q", "main")
        return sha

    @unittest.skipUnless(shutil.which("jq"), "the gh stand-in filters with jq")
    def test_a_pull_request_run_on_a_branch_named_like_the_base_is_not_the_coverage_run(self):
        sha = self.commit("src/measured")
        runs = f"{self.tmp.name}/runs.json"
        with open(runs, "w") as f:
            json.dump([{"databaseId": 9, "headSha": self.orphan(), "event": "pull_request"},
                       {"databaseId": 8, "headSha": "0" * 40, "event": "pull_request_target"},
                       {"databaseId": 7, "headSha": sha, "event": "push"}], f)
        r = self.run_entry("report", subs=[("fetch() { :; }", self.fetch)], extra={"RUNS": runs})
        self.assertEqual(r.returncode, 0, r.stderr)
        with open(self.log + ".in") as f:
            self.assertEqual(f.read().splitlines()[0], sha)
        self.assertIn("gh run download 7 ", "\n".join(self.calls()))
        with open(runs, "w") as f:
            json.dump([{"databaseId": 9, "headSha": sha, "event": "pull_request"}], f)
        r = self.run_entry("report", subs=[("fetch() { :; }", self.fetch)], extra={"RUNS": runs})
        self.assertIn("gate: no successful ci.yml run on main", r.stderr)

    def test_a_failed_exclusion_diff_blocks_instead_of_listing_unmeasured_paths(self):
        sha = self.commit("src/measured")
        self.commit("src/measured")
        with open(f"{self.tmp.name}/bin/git", "w") as f:
            f.write(GIT % shutil.which("git"))
        os.chmod(f"{self.tmp.name}/bin/git", 0o755)
        r = self.run_fetch(sha)
        self.assertEqual(r.returncode, 1)
        self.assertIn("gate: git diff failed", r.stderr)
        self.assertFalse(os.path.exists(self.log + ".in"))

    def test_no_successful_run_blocks(self):
        r = self.run_fetch("null")
        self.assertEqual(r.returncode, 1)
        self.assertIn("gate: no successful ci.yml run on main", r.stderr)


if __name__ == "__main__":
    unittest.main()
