---
name: guardrails
description: Use when the user asks to audit which rules a repo enforces with tools rather than prose (types, lints, tests, CI gates, agent rules a check could replace), or to adopt one enforcement tool with a baseline, a negative control and an advisory CI job (first tool is knip, for JS/TS)
category: workflow
disable-model-invocation: true
---

# Guardrails

Move what agents are told in prose into checks the repo runs itself, one tool at a time.
`setup-factory` detects (facts in `.factory/profile.md`, nothing installed); this skill adopts,
attended, one change per confirmed diff; scheduled entries that maintain an adopted tool are not
part of it yet. Run from the target repo's root.

## Invocation

- `guardrails` or `guardrails audit`: [`references/audit.md`](references/audit.md). Read-only:
  the seven-layer checklist and its report, in the reply. Writes nothing, `.factory/` included.
- `guardrails adopt <tool>`: [`references/adopt.md`](references/adopt.md), then the tool's
  reference. One tool, one enforcement change per run.

| Tool | For | Reference |
| --- | --- | --- |
| `knip` | unused files, exports and dependencies in JS/TS | [`references/knip.md`](references/knip.md) |

Any other tool has no reference yet: say so, name the tools above and stop rather than improvise
its commands. Next, not implemented: ESLint bulk suppressions, vulture (Python dead code), and
the [legacy-API rules](references/adopt.md#legacy-apis).

Works without a profile. With `.factory/profile.md`, its `Repo` (`Stack`, `Scripts`, `CI`,
`Enforcement`, `Prose to convert`), `Run` (`Test recipe`, `Check recipe`), `Baselines` and
`Guardrails` sections are the starting facts, each checked against the tree only where its
`Updated` SHA is behind `HEAD` on the files it names; nothing is re-explored that the profile
already sources.

## Rules

`setup-factory`'s [Rules](../setup-factory/SKILL.md#rules) apply as written (Writes, Secrets,
Evidence, Other repos, Untrusted text), and other skills load per its
[loading other skills](../setup-factory/SKILL.md#loading-other-skills). Added here:

- **Audit** changes nothing and installs nothing.
- **Adopt** writes freely only under `.factory/` (the scratch worktree in `.factory/tmp/`, the
  profile's `Guardrails` section). The change to the repo is one proposed diff, applied after the
  user confirms it. No commit, push or PR unless the user asks at that step; branch protection
  and required checks are never changed, only proposed.
- **Tool facts**: every command, flag and file name comes from the tool's reference here or its
  current docs, cited; one that cannot be verified is reported as unverified, never guessed.
- **Tests**: this skill adopts gates, it does not write tests. For test tooling (property-based,
  fuzzing, snapshot, mutation and the rest) load `testing-best-practices` by path as above and
  follow it for what to test and how; not found: say so and stop at the gate.
