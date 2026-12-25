---
description: Replace agent-facing prose with code/lints/tests and leave AGENTS.md as an index of docs
---

Audit all unstructured agent-facing text in this repo (AGENTS.md, skills, cursor rules, architecture/spec markdown docs) and replace as much of it as possible with executable code, types, lints, and tests.

1. Inventory: list every doc, rule, and skill file, its byte size, and classify each claim into:

   - Restates code or types (delete)
   - Mechanically enforceable (convert into a linter, compiler check, typed API, or test, then delete the prose)
   - Irreducible judgment call (candidate to keep, only if concise)
2. Prune and enforce: move enforceable rules into CI/lints/tests first, delete the dead prose, and shrink root instructions to only what automated checks cannot catch. A new check's error message names what to use instead. Before deleting the prose it replaces, show in temporary files that the banned case fails, the recommended one passes and a legitimate use outside its scope still passes, then remove those files. If existing code breaks the new check widely, stop on that rule and give me a rollout plan; do not add suppressions or leave CI red. Do not add prose that describes or names the new checks.
3. Lay out what is left: AGENTS.md holds a one or two line description of the repo, only the traps an agent must see before it could know to look them up, and links to topic docs, each saying when to read it. Detail goes in those docs; link existing ones instead of copying them. Use plain links, not `@` imports.
4. Report first: bytes before and after, for always-loaded text and for all agent text. Both must shrink. If either did not, say so in the first line and do not open a PR.
