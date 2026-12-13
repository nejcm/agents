---
name: guardrails
description: Audit a repo's deterministic checks and adopt one enforcement tool at a time
category: workflow
disable-model-invocation: true
---

# Guardrails

Move what agents are told in prose into checks the repo runs itself, one tool at a time.
`setup-factory` detects (facts in `.factory/profile.md`, nothing installed); this skill adopts,
attended, one change per confirmed diff. Run from the target repo's root.

## Invocation

- `guardrails` or `guardrails audit`: [`references/audit.md`](references/audit.md). Read-only:
  the seven-layer checklist and its report, in the reply. Writes nothing, `.factory/` included.
- `guardrails adopt <tool>`: [`references/adopt.md`](references/adopt.md), then the reference
  of the tool's category. One tool, one enforcement change per run.

| Category | For | Reference | Verified with |
| --- | --- | --- | --- |
| Dead code | unused files, exports, declarations and dependencies, any language | [`references/dead-code.md`](references/dead-code.md) | `knip` (JS/TS), [`references/dead-code-knip.md`](references/dead-code-knip.md) |

- A verified tool follows its own reference as written.
- Any other tool is *unverified*: every command, flag and file name comes from the tool's current
  docs, cited, and the result is reported `unverified` (in the reply and the profile line) until
  it has run on a real repo. In a category with a reference (vulture, `deadcode`, debride) it
  follows that reference's general part; with no reference, [adopt.md](references/adopt.md)'s
  contract alone.
- Either way the negative control and the confirmed diff gate it: a tool that cannot meet the
  contract (no baseline of either kind, no control that fails) is not adopted.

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
- **Unverified tools**: a tool without a verified reference is installed and run, even in the
  scratch worktree, only after the user confirms its package, registry URL, exact version and
  install command ([adopt.md](references/adopt.md#steps) step 4), with lifecycle scripts off
  where the package manager allows.
- **Tool facts**: from a verified reference here, else *unverified* ([Invocation](#invocation));
  never guessed.
- **Tests**: this skill adopts gates, it does not write tests. For test tooling (property-based,
  fuzzing, snapshot, mutation and the rest) load `testing-best-practices` by path as above and
  follow it for what to test and how; not found: say so and stop at the gate.
