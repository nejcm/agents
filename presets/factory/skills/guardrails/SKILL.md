---
name: guardrails
description: Use when the user asks to audit which rules a repo enforces with tools rather than prose (types, lints, tests, CI gates, agent rules a check could replace), or to adopt one enforcement tool with a baseline, a negative control and an advisory CI job (dead-code tools for any language; knip for JS/TS is the verified one)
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
- `guardrails adopt <tool>`: [`references/adopt.md`](references/adopt.md), then the reference
  of the tool's category. One tool, one enforcement change per run.

| Category | For | Reference | Verified with |
| --- | --- | --- | --- |
| Dead code | unused files, exports, declarations and dependencies, any language | [`references/dead-code.md`](references/dead-code.md) | `knip` (JS/TS) |

- A verified tool follows its section of the reference as written.
- Another tool in a category with a reference (vulture, `deadcode`, Periphery) follows that
  reference's general part, with every command, flag and file name from the tool's current docs,
  cited. The reference's examples are a starting point: check them against current docs and
  prefer a better-maintained tool when one exists.
- A tool in a category with no reference follows [adopt.md](references/adopt.md)'s contract
  alone, with commands from its current docs, cited.
- Either way the result is reported as `unverified` (in the reply and the profile line) until it
  has run on a real repo, and the negative control and the confirmed diff still gate it: a tool
  that cannot meet the contract (no baseline of either kind, no control that fails) is not
  adopted.

Next, not implemented: category references for lint suppressions (ESLint bulk suppressions) and
the [legacy-API rules](references/adopt.md#legacy-apis); a second verified dead-code tool.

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
- **Unverified tools**: a tool without a verified section is installed and run, even in the
  scratch worktree, only after the user confirms its package, registry URL, exact version and
  install command ([adopt.md](references/adopt.md#steps) step 4), with lifecycle scripts off
  where the package manager allows.
- **Tool facts**: every command, flag and file name comes from a verified section here or the
  tool's current docs, cited; one that cannot be verified is reported as unverified, never guessed.
- **Tests**: this skill adopts gates, it does not write tests. For test tooling (property-based,
  fuzzing, snapshot, mutation and the rest) load `testing-best-practices` by path as above and
  follow it for what to test and how; not found: say so and stop at the gate.
