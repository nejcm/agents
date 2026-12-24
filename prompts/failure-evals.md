---
description: Turn recurring agent failures into a reproducible Claude Code eval, then iterate on prompts, skills and tools to raise the score
---

# Failure evals

Go through my entire agent history, take the failures that keep recurring, and turn them into an eval we can use to improve this project's agent tooling. Reproduce each failure point with everything that shaped it (system prompt, CLAUDE.md, AGENTS.md, skills, tools) in a test environment that is simple to edit. Confirm the cases still fail the way they did for real, then iterate until the score is as high as it can honestly go.

Run the eval on Claude Code itself, headless (`claude -p`), on my subscription. My limit resets in **<hours> hours**: parallelize heavily and get as far as you can before then.

## Mine

- Search all harnesses and every machine I give you access to. Say which you could not reach. If a friction audit already exists, start from it.
- A case needs at least two real occurrences. Record for each: what the agent was asked, what it did, what it should have done, and the source sessions.
- Transcripts can hold secrets and personal data. Strip both before anything becomes a fixture.

## Build

- One directory per case: a minimal repo fixture, the prompt or conversation up to the failure point, and a grader. Shared config (instructions, skills, tools) sits in one editable place that a run copies in, so a variant is a diff.
- Each run gets a fresh copy of the fixture and only the config under test. Keep my live config and real repos out of reach: nothing outside this repo gets written, and nothing with side effects (push, publish, messages) can happen.
- Authentication must stay on the subscription: `--bare` skips OAuth, and an `ANTHROPIC_API_KEY` in the environment would bill the API instead. Verify with one run before fanning out.
- Grade with code (files, diffs, commands run, exit codes) wherever possible. Use a separate judge model only for what code cannot decide, and check its verdicts by hand on a sample.
- Use `claude plugin eval` or an existing eval setup if it fits, before writing a harness.

## Reproduce

Run each case at least 5 times on the current config and record the failure rate. A case that does not fail the way it did in real use gets fixed or dropped, not counted. Pin model and effort, and record the Claude Code version.

## Improve

- Before iterating, set aside some cases as a held-out set that you never tune against.
- Change one thing per variant: system prompt, instructions, skill or tool. Compare against the baseline on the same cases with enough repeats to beat noise.
- Fix the cause, not the case: no text that names a fixture or its answer. Prefer a tool, hook or script over more prose, and try deleting text as well as adding it.
- Keep a change only if the target score rises and no other case drops.
- Add a few cases that pass today as regression guards.

## Time budget

Get one case working end to end first, then fan out. Save results to disk after every run so a hit limit or restart loses nothing, and leave enough time to write the report.

## Report

Per case: baseline and final pass rate with run counts, on the tuned and held-out sets. List the changes worth applying as a diff, the ones that did not help, the dropped cases, and how to rerun the eval. Do not apply anything to my live config without asking.
