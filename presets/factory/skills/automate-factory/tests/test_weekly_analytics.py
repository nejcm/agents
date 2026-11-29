import os
import re
import subprocess
import tempfile
import unittest

CATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "catalog", "weekly-agent-analytics.md")


class WeeklyAnalyticsTest(unittest.TestCase):
    def test_an_unset_run_log_token_skips_the_section_with_a_note(self):
        with open(CATALOG) as f:
            fetch = re.search(r'^    if \[ -n "\$log" \].*?fi$', f.read(), re.M | re.S)[0].replace("<token var>", "RUN_LOG_TOKEN")
        script = f'set -eu\nview=$1 log=http://hub.invalid/runs since=2026-11-22 runs=()\n{fetch}\necho "runs=${{#runs[@]}}"'
        env = {k: v for k, v in os.environ.items() if k != "RUN_LOG_TOKEN"}
        with tempfile.TemporaryDirectory() as view:
            r = subprocess.run(["bash", "-c", script, "bash", view], capture_output=True, text=True, env=env)
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, "runs=0\n", "run log skipped: RUN_LOG_TOKEN is not set\n"))


if __name__ == "__main__":
    unittest.main()
