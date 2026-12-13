import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import ci_baseline  # noqa: E402


def run(sha, secs, attempt=1):
    return {"databaseId": ord(sha), "headSha": sha * 40, "attempt": attempt, "startedAt": "2026-11-01T10:00:00Z",
            "updatedAt": f"2026-11-01T10:{secs // 60:02}:{secs % 60:02}Z"}


class CiBaselineTest(unittest.TestCase):
    def test_empty_sample_is_unavailable(self):
        self.assertEqual(ci_baseline.summary([]), "unavailable: no successful runs")

    def test_odd_sample_takes_the_middle_run(self):
        self.assertEqual(ci_baseline.summary([run("c", 300), run("b", 100), run("a", 200)]),
                         "median 200s, max 300s over 3 runs, aaaaaaa..ccccccc; needed a rerun: 0 of 3 successful runs; latest run 99")

    def test_even_sample_averages_the_two_middle_runs(self):
        self.assertEqual(ci_baseline.summary([run("d", 101), run("c", 400), run("b", 100), run("a", 200)]),
                         "median 150.5s, max 400s over 4 runs, aaaaaaa..ddddddd; needed a rerun: 0 of 4 successful runs; latest run 100")

    def test_reruns_are_counted_and_left_out_of_the_timings(self):
        self.assertEqual(ci_baseline.summary([run("c", 3000, attempt=2), run("b", 100), run("a", 200, attempt=3)]),
                         "median 100s, max 100s over 1 runs, bbbbbbb..bbbbbbb; needed a rerun: 2 of 3 successful runs; latest run 98")
        self.assertEqual(ci_baseline.summary([run("a", 200, attempt=2)]),
                         "unavailable: no first-attempt success; needed a rerun: 1 of 1 successful runs")

    def test_a_run_that_did_not_succeed_is_not_sampled(self):
        self.assertEqual(ci_baseline.summary([dict(run("b", 900), conclusion="failure"), dict(run("a", 60), conclusion="success")]),
                         "median 60s, max 60s over 1 runs, aaaaaaa..aaaaaaa; needed a rerun: 0 of 1 successful runs; latest run 97")

    def test_a_run_whose_updated_at_was_bumped_later_is_dropped(self):
        bumped = dict(run("c", 100), updatedAt="2027-04-01T10:00:00Z")
        self.assertEqual(ci_baseline.summary([bumped, run("b", 100), run("a", 200)]),
                         "median 150s, max 200s over 2 runs, aaaaaaa..bbbbbbb; 1 dropped: updatedAt over 6h after start; "
                         "needed a rerun: 0 of 3 successful runs; latest run 98")
        self.assertEqual(ci_baseline.summary([bumped]),
                         "unavailable: no usable end time; 1 dropped: updatedAt over 6h after start; needed a rerun: 0 of 1 successful runs")


if __name__ == "__main__":
    unittest.main()
