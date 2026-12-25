---
description: Replace agent-facing prose with code/lints/tests, leave AGENTS.md as an index of docs, and test that agents still cope
---

Audit all unstructured agent-facing text in this repo (AGENTS.md, skills, cursor rules, architecture/spec markdown docs) and replace as much of it as possible with executable code, types, lints, and tests.

1. Inventory: list every doc, rule, and skill file, its byte size, and classify each claim into:

   - Restates code or types (delete)
   - Wrong or out of date (check against the code, then correct or delete)
   - Mechanically enforceable (convert into a linter, compiler check, typed API, or test, then delete the prose)
   - Irreducible judgment call (candidate to keep, only if concise)

   Leave installed third-party skills, generated files and historical records alone, and out of every total. Then, before editing anything, write the test tasks for step 4: 2 to 3 small real tasks that together cross the riskiest traps you found. Word them as I would, without naming a trap or a doc. For each, write the check or probe test that decides pass or fail.
2. Prune and enforce: move enforceable rules into CI/lints/tests first and delete the dead prose. A new check's error message names what to use instead. Before deleting the prose it replaces, show in temporary files that the banned case fails, the recommended one passes and a legitimate use outside its scope still passes, then remove those files. If existing code breaks the new check widely, stop on that rule and give me a rollout plan; do not add suppressions or leave CI red. Do not add prose that describes or names the new checks.
3. Lay out what is left: AGENTS.md holds a one or two line description of the repo, the command that runs the checks, what needs my approval, only the traps an agent must see before it could know to look them up, and links to topic docs, each saying when to read it. Detail goes in those docs; link existing ones instead of copying them. Use plain links, not `@` imports.
4. Test that agents can still do the work.

   - Run each task twice with the new text. Each run is a new CLI session, not your own subagent, in a copy outside this repo with your uncommitted changes but no git history, remote, secrets or local data. Keep the repo's own checks in the copy, and leave out only the probe tests you wrote in step 1. Sandbox it away from the rest of the disk; if you cannot, only ask it for a plan and say so. For a task that could destroy data, deploy or push, it lists the exact commands and runs none.
   - Check the transcripts for which docs were opened and for leaks of the old text.
   - For each failure, find the fact the agent missed. If the old text stated it, run the task twice with the old text on the new code. Only if both pass, fix that cause: a check if possible, else a better "read when" line, else one line in a topic doc. Then rerun twice. Otherwise add nothing and report it. Stop after two rounds, and never restore the old text wholesale.
5. Have a fresh agent, preferably from another model family, review the full diff, including uncommitted and new files, in a disposable copy. Give it this prompt but not your reasoning or verdict. Its job is to find traps that are now nowhere, claims the code contradicts, and new checks that do not fail on the banned case. Fix what it can prove, rerun the checks and any task the fix touches, and report what you disagree with. If you cannot start a reviewer, say the work is unreviewed.
6. Report first: bytes before and after, for always-loaded text and for all agent text. Both must shrink, and AGENTS.md must match step 3. If not, say so in the first line and do not open a PR. Then list the tasks and results, the docs each run opened and their bytes, what you added back and why, and what the tests did not cover.
