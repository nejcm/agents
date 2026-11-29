import datetime
import json
import os
import shutil
import subprocess
import unittest
import unittest.mock

import test_pipeline
import test_pr_babysitting
from test_pr_babysitting import pr

HERE = os.path.dirname(os.path.abspath(__file__))
INTAKE_TS = os.path.join(HERE, "..", "assets", "tender-intake.ts")
GH_EDIT = '''elif cmd == "issue edit":
    issues[pos[0]]["labels"] += [{"name": x} for x in opt["add-label"].split(",")]
    save()
elif cmd == "issue comment":'''


class PrBabysittingWithTenderTest(unittest.TestCase):
    B = test_pr_babysitting.PrBabysittingTest
    setUp_repo, git, write, calls, tick, records, model_calls, listing, quiet, fired = (
        B.setUp_repo, B.git, B.write, B.calls, B.tick, B.records, B.model_calls, B.listing, B.quiet, B.fired)
    tearDown = B.tearDown

    def setUp(self):
        self.B.setUp(self)
        os.makedirs(f"{self.repo}/.tender")

    def agent_pr(self, n, **kw):
        return dict(pr(n, self.other_sha, **kw), headRefName=f"agent/T-{n}")

    def test_an_agent_branch_pr_never_fires(self):
        self.quiet([self.agent_pr(1)])
        self.assertEqual(self.fired([self.agent_pr(1), pr(2, self.other_sha, minutes=30)]), ["pr-2"])
        r = self.tick([self.agent_pr(3)], dry=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("no event to analyze", r.stdout)

    def test_without_tender_an_agent_branch_pr_still_fires(self):
        os.rmdir(f"{self.repo}/.tender")
        self.assertEqual(self.fired([self.agent_pr(1)]), ["pr-1"])

    def test_schedule_mode_drops_agent_branches(self):
        with open(f"{self.tmp.name}/bin/gh", "w") as f:
            f.write(test_pr_babysitting.GH.replace("printf '%s\\n' ${PRLIST:-}", 'printf "%b" "$PRLINES"'))
        r = self.tick([], trigger="schedule", env={"PRLINES": "4 b4\\n6 agent/T-6\\n7 feat/agent/x\\n"})
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn('gh pr list --state open --limit 200 --json number,headRefName --jq .[] | "\\(.number) \\(.headRefName)"',
                      self.calls())
        self.assertTrue({"input/4/pr.json", "input/7/pr.json"} <= set(self.listing()))
        self.assertFalse([p for p in self.listing() if p.startswith("input/6/")])


class IssuePipelineWithTenderTest(unittest.TestCase):
    P = test_pipeline.PipelineTest
    setUp_repo, git, write, calls, gh_state, gh, run_pipeline, outcome, report, stage_calls, spec_calls, gh_writes, rows = (
        P.setUp_repo, P.git, P.write, P.calls, P.gh_state, P.gh, P.run_pipeline, P.outcome, P.report, P.stage_calls,
        P.spec_calls, P.gh_writes, P.rows)
    tearDown = P.tearDown
    ERR = {"err-sentry": [{"id": "C1", "title": "e", "body": "b", "url": "https://s.invalid/C1",
                           "created": "2026-11-01T00:00:00Z", "updated": "2026-11-01T00:00:00Z", "labels": []}]}

    def setUp(self):
        self.P.setUp(self)
        with open(f"{self.tmp.name}/bin/gh", "w") as f:
            f.write(test_pipeline.GH.replace('elif cmd == "issue comment":', GH_EDIT))
        with open(test_pipeline.PIPELINE_SH) as f:
            filled = f.read().replace("<ready labels>", "agent,host:box")
        path = f"{self.tmp.name}/issue-pipeline.sh"
        with open(path, "w") as f:
            f.write(filled)
        patch = unittest.mock.patch.object(test_pipeline, "PIPELINE_SH", path)
        patch.start()
        self.addCleanup(patch.stop)
        os.makedirs(f"{self.repo}/.tender")

    def labels(self, n):
        return [x["name"] for x in self.gh()["issues"][str(n)]["labels"]]

    def test_a_github_issue_gets_the_ready_labels_and_no_stage_branch_or_pr(self):
        self.gh_state({1: {}}, [])
        r = self.run_pipeline({"1": {}}, flow="ticket")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.outcome("1"), ("delegated", "tender", "none"))
        self.assertEqual(self.labels(1), ["agent", "host:box"])
        self.assertEqual(self.stage_calls() + self.spec_calls(), [])
        self.assertEqual(self.gh_writes(), ["gh issue edit 1 --repo o/r --add-label agent,host:box"])
        self.assertEqual(self.gh()["comments"], [])
        self.assertEqual(self.rows("linked.tsv"), ["1 tender"])
        r = self.run_pipeline({"1": {}}, flow="ticket")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.outcome("1")[:2], ("skipped", "linked"))
        self.assertEqual(self.gh_writes(), [])

    def test_an_error_group_is_filed_as_a_labelled_ticket(self):
        r = self.run_pipeline({"err-sentry-C1": {}}, trust=("err-sentry",), agent=self.ERR, flow="ticket",
                              extra_fetch="agent_fetch_new err-sentry < /dev/null; ")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.outcome("err-sentry-C1"), ("delegated", "tender", "none"))
        ticket = self.gh()["issues"]["100"]
        self.assertEqual(ticket["body"].splitlines()[-1], "fix-issues-error: sentry-C1")
        self.assertIn("## Broken final state", ticket["body"])
        self.assertEqual(self.labels(100), ["agent", "host:box"])
        self.assertEqual(self.rows("tickets.tsv"), ["sentry-C1 100"])
        self.assertEqual(len(self.spec_calls()), 1)
        self.assertEqual(self.stage_calls(), [])
        self.assertEqual(self.gh()["prs"], [])

    def test_a_dry_run_writes_nothing(self):
        self.gh_state({1: {}}, [])
        r = self.run_pipeline({"1": {}}, flow="ticket", dry=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.gh_writes(), [])
        self.assertEqual(self.rows("linked.tsv"), [])
        self.assertIn("dry run: 1 deferred dry-run", r.stdout)

    def test_a_dry_run_records_no_existing_ticket(self):
        self.gh_state({100: {"body": "s\nfix-issues-error: sentry-C1"}}, [])
        r = self.run_pipeline({"err-sentry-C1": {}}, trust=("err-sentry",), agent=self.ERR, flow="ticket", dry=True,
                              extra_fetch="agent_fetch_new err-sentry < /dev/null; ")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("dry run: err-sentry-C1 deferred dry-run", r.stdout)
        self.assertEqual(self.rows("tickets.tsv") + self.gh_writes(), [])

    def test_the_flow_follows_tender(self):
        self.gh_state({1: {}}, [])
        for flow in ("fix", "repro-only"):
            r = self.run_pipeline({"1": {}}, flow=flow)
            self.assertNotEqual(r.returncode, 0)
            self.assertIn(f"gate: tender runs this repo (.tender/): flow {flow} overlaps it; use flow ticket", r.stderr)
            self.assertEqual(self.stage_calls() + self.spec_calls() + self.gh_writes(), [])
        os.rmdir(f"{self.repo}/.tender")
        r = self.run_pipeline({"1": {}}, flow="ticket")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("gate: flow ticket needs tender (.tender/)", r.stderr)
        self.assertEqual(self.gh_writes(), [])

    def test_unfilled_ready_labels_fail_before_any_write(self):
        with open(test_pipeline.PIPELINE_SH, "w") as f, open(os.path.join(HERE, "..", "assets", "issue-pipeline.sh")) as src:
            f.write(src.read())
        r = self.run_pipeline({"1": {}}, flow="ticket")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("gate: ready labels <ready labels> are not comma-separated label names", r.stderr)
        self.assertEqual(self.gh_writes(), [])


@unittest.skipUnless(shutil.which("bun"), "bun not installed")
class TenderIntakeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = self.enterContext(__import__("tempfile").TemporaryDirectory())
        self.script = f"{self.tmp}/factory-daily-test-coverage.ts"
        shutil.copy(INTAKE_TS, self.script)
        with open(f"{self.tmp}/factory-daily-test-coverage.md", "w") as f:
            f.write("# test: cover risky untested changes\n\nRead the coverage report.\nAdd tests.\n")

    def collect(self, *args):
        return subprocess.run(["bun", self.script, *args], capture_output=True, text=True, cwd=self.tmp, timeout=60)

    def test_one_line_keyed_by_the_period_start(self):
        today = datetime.datetime.now(datetime.timezone.utc).date()
        for period, start in (("day", today), ("week", today - datetime.timedelta(days=today.weekday()))):
            r = self.collect(period)
            self.assertEqual(r.returncode, 0, r.stderr)
            [line] = r.stdout.splitlines()
            self.assertEqual(json.loads(line), {
                "key": f"factory-daily-test-coverage:{start}",
                "title": f"test: cover risky untested changes ({period} of {start})",
                "body": "Read the coverage report.\nAdd tests.", "facts": {"kind": "recurring"}})

    def test_an_unknown_period_fails_and_prints_nothing(self):
        r = self.collect("month")
        self.assertNotEqual(r.returncode, 0)
        self.assertEqual(r.stdout, "")


if __name__ == "__main__":
    unittest.main()
