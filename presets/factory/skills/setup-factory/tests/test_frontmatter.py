import glob
import os
import re
import unittest

SKILLS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")


class FrontmatterTest(unittest.TestCase):
    def test_every_skill_frontmatter_is_plain_yaml_scalars(self):
        paths = sorted(glob.glob(os.path.join(SKILLS, "*", "SKILL.md")))
        self.assertTrue(paths)
        for path in paths:
            with self.subTest(skill=os.path.basename(os.path.dirname(path))):
                with open(path, encoding="utf-8") as f:
                    m = re.match(r"---\n(.*?)\n---\n", f.read(), re.S)
                self.assertIsNotNone(m, "no frontmatter")
                keys = []
                for line in m[1].splitlines():
                    kv = re.fullmatch(r"([A-Za-z][A-Za-z0-9_-]*): (.+)", line)
                    self.assertIsNotNone(kv, line)
                    keys.append(kv[1])
                    v = kv[2]
                    if v[0] in "'\"" and v[-1] == v[0] and len(v) > 1:
                        continue
                    # A plain scalar ends at ": " or " #" and cannot start with an indicator.
                    self.assertNotRegex(v, r": | #|:$|^[\[\]{}&*!|>'\"%@`,#?-]", f"{kv[1]} needs quoting")
                self.assertEqual(len(keys), len(set(keys)), "duplicate key")
                self.assertLessEqual({"name", "description"}, set(keys))


if __name__ == "__main__":
    unittest.main()
