---
description: Audit a repo against a ladder of deterministic checks, from codebase shape to agent judgment, and report gaps with prioritized improvements
---

Audit this repo against the checklist below and give me a report with improvements and suggestions. Read-only: change nothing.

The idea behind the checklist: push agent judgment into determinism. Each layer the codebase enforces in code (types, lints, tests, proofs, runtime checks) makes results more predictable and saves tokens, because the codebase governs itself instead of relying on prose rules. Everything should be code the repo owns, not a vendor's proprietary product. Only the last layer, agent judgment (rules, skills, prompts), should be left over, and it has to earn its place through evals.

## How to audit

1. Get oriented: languages, frameworks, size, what the project does, how it is built, tested, and deployed. Read the config files (package manifests, CI workflows, lint/type/test config, AGENTS.md or similar, skills, rules).
2. For each item in the checklist, record:
   - **Status**: present, partial, missing, or not applicable.
   - **Evidence**: file paths, config keys, or command output. If you cannot point at something, say it is a guess.
   - **Fit**: is it worth it for this repo? Formal methods or deterministic simulation are overkill for most projects; say so instead of recommending them by default.
3. Run the existing cheap checks (type check, lint, tests) and time them. A slow or flaky loop is a finding. Do not start dev servers or run long builds.
4. Read the agent-facing text (AGENTS.md, CLAUDE.md, skills, rules, cursor rules, contributing docs). For every rule, ask whether a layer above could enforce it instead. Flag rules that are mechanically checkable, rules that restate the code, and rules with no eval showing they help.
5. Look for the patterns agents copy wrongly: duplicated ways of doing the same thing, legacy APIs still in use, dead code, weak module boundaries.

## Checklist

1. Codebase shape (the right thing is the easy thing)

- Type systems, making illegal states unrepresentable, refinement types
- Refactoring, deep modules, clear module boundaries
- Codemods for repo-wide changes, done with tools that edit the syntax tree instead of find-and-replace
- Deleting dead code and legacy APIs so agents can't copy the wrong pattern

2. Static analysis (catches problems before anything runs)

- Type checking, custom lint rules, formatters
- Type-aware lint for unhandled and misused promises; `@ts-ignore` banned, `@ts-expect-error` only with a reason
- Architecture and import-boundary checks, dependency rules
- Dead code and unused-export detection

3. Testing (checks behavior on examples)

- Integration, and end-to-end tests (less unit tests)
- Snapshot/expect and golden tests
- Property-based testing, fuzzing
- Model-based testing, differential testing (comparing two implementations), contract tests
- Mutation testing, which checks whether your tests would actually catch a bug

4. Formal methods (proves behavior on all inputs)

- Model checking with TLA+
- Proof assistants like Lean or Coq
- SMT solvers like Z3, design by contract

5. Runtime (checks what actually happens in production)

- Runtime verification, assertions, invariants
- Deterministic simulation testing (FoundationDB and Antithesis do this), record and replay
- Observability and tracing, feature flags, canary releases

6. The feedback loop (what makes all of the above usable by agents)

- CI gates, hermetic and reproducible builds, sandboxed environments
- Fast test loops, evals

7. Agent judgment

- Rules, skills, prompts, and code review, only for things no tool above can decide
- Each rule or skill is eval-ed to confirm it actually improves outcomes; if there is no eval suite, propose a minimal one using whatever harness the repo already has

## Report

1. **Summary**: one paragraph on where the repo stands and the biggest lever.
2. **Scorecard**: one table row per checklist item with status, evidence, and fit.
3. **Top improvements**: 5 to 10, ranked by payoff over effort. For each: the problem with evidence, the concrete change (tool, rule, or test, named for this stack), effort (S/M/L), and what it replaces or prevents. Prefer tools already installed or in the standard toolchain over new dependencies.
4. **Prose to convert**: agent-facing rules that should become a lint, type, test, or CI check, and rules to delete.
5. **Not worth it**: checklist items you deliberately skip for this repo, with one line why.
6. **Open questions**: things you could not determine, and how to find out.

Teach as you go: for each technique you recommend, give a two- or three-line explanation of what it is and why it fits here, so I can implement it myself.
