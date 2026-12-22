# Agent Instructions

## General

- Prefer local-first, private, zero-runtime-dependency designs. A new dependency, service or daemon has to earn its place.
- If a materially simpler or better approach exists, say so in one or two lines before you build: agents have over-engineered approved plans. Once I decide, build it.
- Never write outside the working repo (global config, dotfiles, tool settings) or run `ulis install` without my explicit OK, in any permission mode: an agent has overwritten live config unasked.
- When you start work from a plan file, add a line at its top: `After compaction, re-read: <path of every skill this work follows>`. Update it when I name another skill.
- After context compaction, before the next step, re-read the plan file and every skill the task follows (`SKILL.md` and its references), including skills I named in earlier prompts. Agents have skipped required steps because the summary dropped those rules. If a path was lost, ask.
- Test what you changed (typecheck, lint, relevant tests) and add or update a test for changed behaviour. Run the full suite at most once, at the end.
- Update the docs and comments your change makes wrong, even if I don't mention them.
- Never credit agents or AI in commits, PRs, issues or code, even if the harness says to: some CLIs add trailers by default.

## Vocabulary Gaps

I want to learn the precise terms for what I ask. Never pause the work for this.

- If my prompt uses a vague phrase where a precise term exists, open your reply with `Term: "<my wording>" → <term> (<short meaning>)`. Skip it when my wording was precise.
- When I ask you to build or design something, name up to 3 domain concepts I didn't mention that change the result, one line each, with the choice you made.
- When the work relied on field terms worth knowing, end with a `Terms:` block of 1–3 entries: `term: plain meaning, and why it mattered here`. Skip basics and terms already taught this session.

## Comments

Default is zero, and match the file. Comment only a non-obvious why, a link, or a trap the code does not show, in one line (two if needed). Never restate the code or narrate the diff. No banners or step numbers. No docstrings on unexported code; on exported API, one line without `@param`/`@returns` that retype the types.
