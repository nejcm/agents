import os
import shutil
import subprocess
import tempfile
import unittest

PROBE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "probe.sh")
ALL = {"python3": "Python 3.12.1", "bash": "GNU bash, version 5.2.37(1)-release", "timeout": "timeout (GNU coreutils) 9.5",
       "node": "v22.1.0", "git": "git version 2.47.1", "gh": "gh version 2.63.0 (2024-11-27)"}


class ProbeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.sh = shutil.which("sh")
        self.utils = self.dir("utils", {})
        for n in ("sed", "uname"):
            os.symlink(shutil.which(n), f"{self.utils}/{n}")

    def tearDown(self):
        self.tmp.cleanup()

    def dir(self, name, tools):
        d = f"{self.tmp.name}/{name}"
        os.makedirs(d)
        for n, version in tools.items():
            with open(f"{d}/{n}", "w") as f:
                f.write(f"#!{self.sh}\necho '{version}'\n")
            os.chmod(f"{d}/{n}", 0o755)
        return d

    def probe(self, *dirs, extra="none"):
        r = subprocess.run([self.sh, PROBE, f"{self.tmp.name}/{extra}"], capture_output=True, text=True,
                           env={"PATH": os.pathsep.join([*dirs, self.utils])})
        self.assertEqual(r.stderr, "")
        return r.returncode, {l.split("\t")[0]: l.split("\t")[1:] for l in r.stdout.splitlines()}

    def test_all_present_passes_with_paths_and_versions(self):
        a = self.dir("a", ALL)
        rc, got = self.probe(a)
        self.assertEqual(rc, 0)
        self.assertEqual(got, {"python3": ["pass", f"{a}/python3", "3.12.1"], "bash": ["pass", f"{a}/bash", "5.2.37"],
                               "timeout": ["pass", f"{a}/timeout", "9.5"], "node": ["pass", f"{a}/node", "22.1.0"],
                               "git": ["pass", f"{a}/git", "2.47.1"], "gh": ["pass", f"{a}/gh", "2.63.0"]})

    def test_a_too_old_first_hit_is_passed_over_for_a_later_one(self):
        old = self.dir("old", {"python3": "Python 3.9.6", "bash": "GNU bash, version 3.2.57(1)-release"})
        new = self.dir("new", ALL)
        rc, got = self.probe(old, new)
        self.assertEqual((rc, got["python3"], got["bash"]),
                         (0, ["pass", f"{new}/python3", "3.12.1"], ["pass", f"{new}/bash", "5.2.37"]))

    def test_a_passing_first_gh_wins_over_a_later_one(self):
        a, b = self.dir("a", ALL), self.dir("b", {"gh": "gh version 2.70.0"})
        rc, got = self.probe(a, b)
        self.assertEqual((rc, got["gh"]), (0, ["pass", f"{a}/gh", "2.63.0"]))

    def test_the_extra_directory_is_tried_after_path(self):
        old = self.dir("old", {**ALL, "python3": "Python 3.10.14"})
        brew = self.dir("brew", {"python3": "Python 3.11.0"})
        rc, got = self.probe(old, extra="brew")
        self.assertEqual((rc, got["python3"]), (0, ["pass", f"{brew}/python3", "3.11.0"]))

    def test_old_and_missing_tools_fail_with_a_hint(self):
        a = self.dir("a", {"python3": "Python 3.10.14", "bash": "GNU bash, version 3.2.57(1)-release", "node": "v18.2.0",
                           "git": "git version 2.47.1"})
        rc, got = self.probe(a)
        self.assertEqual(rc, 1)
        self.assertEqual(got["python3"][:3], ["fail", f"{a}/python3", "3.10.14"])
        self.assertIn("needs 3.11 or later: ", got["python3"][3])
        self.assertIn("needs 4.0 or later: ", got["bash"][3])
        self.assertIn("needs 18.3 or later: ", got["node"][3])
        self.assertNotIn("bun", got)
        for t in ("timeout", "gh"):
            self.assertEqual(got[t][:3], ["fail", "-", "-"], t)
            self.assertTrue(got[t][3].startswith("not found: "), t)
        self.assertEqual(got["git"][0], "pass")

    def test_gtimeout_and_bun_stand_in(self):
        a = self.dir("a", {k: v for k, v in ALL.items() if k not in ("timeout", "node")} | {"gtimeout": "x", "bun": "1.1.38"})
        rc, got = self.probe(a)
        self.assertEqual(rc, 0)
        self.assertEqual(got["timeout"], ["pass", f"{a}/gtimeout", "-"])
        self.assertEqual(("node" in got, got["bun"]), (False, ["pass", f"{a}/bun", "1.1.38"]))

    def test_an_old_node_with_bun_is_one_passing_line(self):
        a = self.dir("a", ALL | {"node": "v16.20.0", "bun": "1.1.38"})
        rc, got = self.probe(a)
        self.assertEqual((rc, "node" in got, got["bun"][0]), (0, False, "pass"))

    def test_a_shim_whose_version_fails_does_not_pass(self):
        broken = self.dir("broken", {n: f"{v}'; exit 1; echo '" for n, v in ALL.items()})
        rc, got = self.probe(broken)
        self.assertEqual(rc, 1)
        for t, row in got.items():
            self.assertEqual(row[:2], ["fail", f"{broken}/{t}"], t)
            self.assertTrue(row[3].startswith("--version failed: "), t)
        good = self.dir("good", ALL)
        rc, got = self.probe(broken, good)
        gh = got.pop("gh")
        self.assertEqual((rc, {row[1] for row in got.values()}), (1, {f"{good}/{t}" for t in ALL if t != "gh"}))
        self.assertEqual(gh[:2], ["fail", f"{broken}/gh"])
        self.assertTrue(gh[3].startswith("--version failed: ") and gh[3].endswith(f"; also on PATH: {good}/gh"), gh)


if __name__ == "__main__":
    unittest.main()
