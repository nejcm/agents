---
description: Replace agent-facing prose with code/lints/tests, leave AGENTS.md as an index of docs, and test that agents still cope
---

Audit all unstructured agent-facing text in this repo (AGENTS.md, skills, cursor rules, architecture/spec markdown docs) and replace as much of it as possible with executable code, types, lints, and tests.

1. Inventory: list every doc, rule, and skill file, its byte size, and classify each claim into:

   - Restates code or types (delete)
   - Mechanically enforceable (convert into a linter, compiler check, typed API, or test, then delete the prose)
   - Irreducible judgment call (candidate to keep, only if concise)
2. Prune and enforce: move enforceable rules into CI/lints/tests first, delete the dead prose, and shrink root instructions to only what automated checks cannot catch. A new check's error message names what to use instead. Before deleting the prose it replaces, show in temporary files that the banned case fails, the recommended one passes and a legitimate use outside its scope still passes, then remove those files. If existing code breaks the new check widely, stop on that rule and give me a rollout plan; do not add suppressions or leave CI red. Do not add prose that describes or names the new checks.
3. Lay out what is left: AGENTS.md holds a one or two line description of the repo, only the traps an agent must see before it could know to look them up, and links to topic docs, each saying when to read it. Detail goes in those docs; link existing ones instead of copying them. Use plain links, not `@` imports.
4. Test that agents can still do the work. Write the tasks and what counts as failure before running any:

   - 2 to 3 small real tasks from this repo, at least one that the old text had no checklist for, and together touching the riskiest traps you kept or cut.
   - Run each twice with the new text, in fresh agents on isolated copies that cannot reach real data or services. Check the transcripts for which docs were opened and for leaks of the old text.
   - Automated checks and probe tests decide. A reviewer's finding counts only if you can reproduce it or point to the line in the diff.
   - For each failure, run the same task with the old text. If the old text avoids it, fix only that cause: a check if possible, else a better "read when" line, else one line of prose. Then rerun. Never restore the old text wholesale.
   - A doc no task opened is not proof it is useless. Cut it only if its claims are also covered by code or checks.
5. Have a fresh agent, preferably from another model family, review the diff without your reasoning or verdict. Its job is to find traps that are now nowhere, claims the code contradicts, and new checks that do not fail on the banned case. Fix what it can prove, and report what you disagree with.
6. Report first: bytes before and after, for always-loaded text and for all agent text. Both must shrink. If either did not, say so in the first line and do not open a PR. Then list the tasks and results, what you added back and why, and what the tests did not cover.
