import os
import re
import tempfile
import unittest

from test_agent_analytics import run, write


def line(finished, merged=False, parked=False, cost=None, repo="o/demo", **extra):
    return {"schema": 1, "finished_at": finished, "repo": repo, "merged": merged, "parked": parked, "cost_usd": cost,
            "runner_field": "ignored", **extra}


LOG = [line("2026-11-23T09:00:00Z", merged=True, cost=0.5), line("2026-11-24T10:00:00Z", parked=True),
       line("2026-11-29T23:59:59Z", merged=True, cost=0.25, repo="o/web"), line("2026-11-30T00:00:00Z"),
       line("2026-12-31T12:00:00Z", merged=True), line("2027-01-02T12:00:00Z", parked=True),
       line("2026-11-30T00:30:00+01:00", merged=True)]


def weeks(report):
    return [(m[1], int(m[2]), int(m[3]), int(m[4]))
            for m in re.finditer(r"^\| (\d{4}-W\d\d) \| (\d+) \| (\d+) \| (\d+) \|", report, re.M)]


class RunLogTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.log = write(self.tmp.name, "runs.jsonl", LOG, raw="not json\n")

    def test_weekly_counts_by_utc_iso_week(self):
        report = run("--runs-log", self.log)
        self.assertIn("## Run log", report)
        self.assertEqual(weeks(report), [("2026-W48", 4, 3, 1), ("2026-W49", 1, 0, 0), ("2026-W53", 2, 1, 1)])
        self.assertIn("| 2026-W48 | 4 | 3 | 1 | 0.75 |", report)
        self.assertIn("| 2026-W49 | 1 | 0 | 0 | unavailable |", report)
        self.assertIn("- Repos in the log: o/demo, o/web.", report)
        self.assertNotIn("Lines skipped", report)

    def test_other_schemas_and_bad_times_are_skipped(self):
        bad = [line("2026-12-02T00:00:00Z", schema=2), line("2026-12-02T00:00:00Z", schema=True),
               line("2026-12-02T00:00:00Z", schema="1"), {"finished_at": "2026-12-02T00:00:00Z"},
               line("yesterday"), line("2026-12-02T00:00:00"), line(None)]
        write(self.tmp.name, "runs.jsonl", LOG + bad)
        report = run("--runs-log", self.log, "--since", "2026-12-01")
        self.assertEqual([w[0] for w in weeks(report)], ["2026-W53"])
        self.assertIn("- Lines skipped (not schema 1, or no valid `finished_at`): 7.", report)
        self.assertIn("No finished runs in the period.", run("--runs-log", self.log, "--since", "2027-02-01"))

    def test_without_the_flag_the_report_has_no_run_log_section(self):
        self.assertNotIn("## Run log", run())

    def test_an_unreadable_log_fails(self):
        with self.assertRaises(SystemExit):
            run("--runs-log", os.path.join(self.tmp.name, "missing.jsonl"))


if __name__ == "__main__":
    unittest.main()
