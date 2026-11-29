import json
import os
import re
import shutil
import subprocess
import tempfile
import unittest

from test_agent_analytics import run, write

# Hub-api's merged-and-parked-per-week check, on the same log.
JQ = ('group_by(.finished_at | fromdate | strftime("%G-W%V")) | map({week: (.[0].finished_at | fromdate | '
      'strftime("%G-W%V")), merged: map(select(.merged)) | length, parked: map(select(.parked)) | length})')


def attempt(finished, merged=False, parked=False, cost=None, repo="o/demo"):
    return {"task": "T-1", "attempt_id": "a", "external_ref": "github:o/demo#1", "repo": repo, "kind": "bug",
            "attempts": 1, "cli": "claude", "model": None, "tokens_in": None, "tokens_out": None, "cost_usd": cost,
            "rounds": 0, "end_reason": "completed", "handoff": False, "parked": parked, "merged": merged,
            "started_at": finished, "finished_at": finished}


LOG = [attempt("2026-11-23T09:00:00Z", merged=True, cost=0.5), attempt("2026-11-24T10:00:00Z", parked=True),
       attempt("2026-11-29T23:59:59Z", merged=True, cost=0.25, repo="o/web"), attempt("2026-11-30T00:00:00Z"),
       attempt("2026-12-31T12:00:00Z", merged=True), attempt("2027-01-02T12:00:00Z", parked=True)]


def weeks(report):
    return [{"week": m[1], "merged": int(m[2]), "parked": int(m[3])}
            for m in re.finditer(r"^\| (\d{4}-W\d\d) \| \d+ \| (\d+) \| (\d+) \|", report, re.M)]


class TenderRunsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.log = write(self.tmp.name, "runs.jsonl", LOG, raw="not json\n")

    def test_weekly_counts_match_the_hub_api_jq_check(self):
        report = run("--tender-runs", self.log)
        self.assertEqual(weeks(report), [{"week": "2026-W48", "merged": 2, "parked": 1},
                                         {"week": "2026-W49", "merged": 0, "parked": 0},
                                         {"week": "2026-W53", "merged": 1, "parked": 1}])
        self.assertIn("| 2026-W48 | 3 | 2 | 1 | 0.75 |", report)
        self.assertIn("| 2026-W49 | 1 | 0 | 0 | unavailable |", report)
        self.assertIn("- Repos in the log: o/demo, o/web.", report)
        if not shutil.which("jq"):
            self.skipTest("jq not installed")
        with open(self.log) as f:
            lines = "".join(x for x in f if x.startswith("{"))
        jq = subprocess.run(["jq", "-sc", JQ], input=lines, capture_output=True, text=True, check=True)
        self.assertEqual(weeks(report), json.loads(jq.stdout))

    def test_since_and_bad_lines(self):
        write(self.tmp.name, "runs.jsonl", LOG + [{"finished_at": "yesterday"}, {"merged": True}])
        report = run("--tender-runs", self.log, "--since", "2026-12-01")
        self.assertEqual([w["week"] for w in weeks(report)], ["2026-W53"])
        self.assertIn("- Lines without a valid `finished_at` skipped: 2.", report)
        self.assertIn("No finished attempts in the period.", run("--tender-runs", self.log, "--since", "2027-02-01"))

    def test_without_the_flag_the_report_has_no_tender_section(self):
        self.assertNotIn("## Tender runs", run())

    def test_an_unreadable_log_fails(self):
        with self.assertRaises(SystemExit):
            run("--tender-runs", os.path.join(self.tmp.name, "missing.jsonl"))


if __name__ == "__main__":
    unittest.main()
