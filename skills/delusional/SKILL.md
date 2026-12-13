---
name: delusional
description: Attempt a moonshot improvement on the codebase — 100x faster, half the code deleted, every past bug as a property test, implicit invariants proven or broken. Invoke with a target or let it pick one.
argument-hint: "[speed|delete|bugs|invariants|deps|types|build|<free-form goal>] [path]"
disable-model-invocation: true
---

# Delusional

Aim at an absurd target and actually try to hit it. The point is the structural change that makes the target reachable, not incremental polish. Missing the target honestly beats faking it.

## Moonshots

Run the one named in the arguments. With none, survey the codebase, propose the three with the most leverage (one line each), and ask which to run. A free-form goal works too.

| Key | Target | Common levers |
| --- | ------ | ------------- |
| `speed` | Hot path 100x faster | Algorithm, per-item work done once, I/O in loops, unread work |
| `delete` | Delete half the code, nothing breaks | Dead code, single-implementation abstractions, hand-rolled stdlib |
| `bugs` | Every fixed bug as a property test | `fix:` commits and issue refs in `git log` |
| `invariants` | Prove every implicit invariant or refute it | Asserts, "always/never/must" comments, ordering and non-null assumptions |
| `deps` | Remove most dependencies | Deps used for one function or duplicating the stdlib |
| `types` | Make illegal states unrepresentable | Runtime checks a type could carry, boolean state machines |
| `build` | Build and test time 10x faster | Serial steps, redundant work, uncached setup |

## Approach

Measure a baseline first; no baseline, no claim. Then find your own way to the target — the structural change that closes most of the gap, not a pile of micro-optimizations. Make sure tests cover what you touch before changing it, and re-measure after.

Evidence standards:

- A regression property should fail on the code before the fix, where practical.
- An invariant is proven (state the scope and assumptions), refuted with a concrete counterexample, or unsettled with the reason.
- Before and after measurements use the same input, machine, and conditions.
- Code is deleted only once it is shown to be unused.

## Guardrails

- Hit the target with tests, assertions, and features intact.
- Don't game the metric: no deleting or skipping tests, weakening assertions, caching invalid results, dropping features, or moving code into a dependency.
- Keep public API and observable behavior unless the user approves a break.
- Ask before a rewrite of more than one module, adding a dependency or tool, or changing a data format on disk or over the wire.
- Don't commit or open a PR unless asked.

## Report

```text
Target:    <moonshot>
Baseline:  <number + method>
Result:    <number, same method> (<multiplier or % of target>)
Lever:     <what made the difference>
Wall:      <what stopped further progress, what it would take>
Changed:   <files, net lines>
Verified:  <checks and results>
Next:      <the change that gets closest to the rest>
```

A clearly explained 6x with the wall named is a good outcome.
