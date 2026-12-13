# Audit

Read-only. Which layers the repo enforces in code it owns (types, lints, tests, proofs, runtime
checks), and which are left to prose. Each enforced layer makes results more predictable and
saves tokens; only the last layer, agent judgment, should be left over, and it has to earn its
place through evals.

## Steps

1. **Orient**: languages, frameworks, size, what the project does, how it is built, tested and
   deployed; the config files (manifests, CI workflows, lint, type and test config, `AGENTS.md`
   and the like, skills, rules). From the profile when present: `Repo` for all of it.
2. **Per checklist item**, record:
   - **Status**: present, partial, missing or not applicable.
   - **Evidence**: file paths, config keys or command output. Without one it is a guess, and
     says so. The profile's `Enforcement` line gives where typecheck, lint, format, tests, import
     boundaries and dead code run (CI job, required or not, hook, local script only, none), and
     `Guardrails` what this skill adopted.
   - **Fit**: worth it for this repo or not. Formal methods and deterministic simulation are
     overkill for most projects: say so instead of recommending them by default. Fuzzing fits only
     with the parser or decoder of untrusted input named as evidence; without one it is `not
     applicable`, not `missing`.
3. **Run the cheap checks** (typecheck, lint, tests) and time them; a slow or flaky loop is a
   finding. No dev servers, no long builds, and nothing that installs: only a check-only command
   that runs against the dependencies already present. With a profile, those are the commands of
   the `Check recipe` and `Test recipe` after their leading install or bootstrap command, each on
   its own; that leading command is never run (`npm ci` removes an existing `node_modules` and
   runs lifecycle scripts, <https://docs.npmjs.com/cli/commands/npm-ci>). A command whose
   dependencies are missing, or that cannot be split from its install, is reported `not run:
   needs install`. `Baselines` timings and rerun counts at the current SHA stand in for a run.
4. **Agent-facing text** (`AGENTS.md`, `CLAUDE.md`, skills, rules, cursor rules, contributing
   docs): for every rule, whether a layer above could enforce it. Flag rules a tool could check,
   rules that restate the code, and rules with no eval showing they help. The profile's `Prose
   to convert` line is the starting list; it does not cover the user's global instruction files.
5. **Patterns agents copy wrongly**: duplicated ways of doing one thing, legacy APIs still in
   use, dead code, weak module boundaries.

## Checklist

1. **Codebase shape** (the right thing is the easy thing)
   - Type systems, illegal states unrepresentable, refinement types
   - Refactoring, deep modules, clear module boundaries
   - Codemods for repo-wide changes, with tools that edit the syntax tree, not find-and-replace
   - Dead code and legacy APIs deleted, so agents cannot copy the wrong pattern (report the
     per-language rows from [dead-code.md](dead-code.md#detect-the-stack) before recommending a tool)
2. **Static analysis** (catches problems before anything runs)
   - Type checking, custom lint rules, formatters
   - Architecture and import-boundary checks, dependency rules
   - Dead code and unused-export detection
3. **Testing** (checks behaviour on examples), each kind judged by fit, not presence
   - Integration and end-to-end tests (fewer unit tests)
   - Snapshot/expect and golden tests
   - Property-based testing; fuzzing only where untrusted or structured input is parsed (fuzz
     targets are detected, never run)
   - Model-based testing, differential testing (two implementations compared), contract tests
   - Mutation testing: whether the tests would catch a bug
4. **Formal methods** (proves behaviour on all inputs)
   - Model checking with TLA+
   - Proof assistants (Lean, Coq)
   - SMT solvers (Z3), design by contract
5. **Runtime** (checks what happens in production)
   - Runtime verification, assertions, invariants
   - Deterministic simulation testing, record and replay
   - Observability and tracing, feature flags, canary releases
6. **Feedback loop** (what makes the above usable by agents)
   - CI gates, hermetic and reproducible builds, sandboxed environments
   - Fast test loops, evals
7. **Agent judgment**
   - Rules, skills, prompts and code review, only for what no tool above can decide
   - Each rule or skill has an eval showing it improves outcomes; with no eval suite, propose a
     minimal one on the harness the repo already has

## Report

In the reply; no file.

1. **Summary**: one paragraph on where the repo stands and the biggest lever.
2. **Scorecard**: one row per checklist item with status, evidence and fit.
3. **Top improvements**: 5 to 10, ranked by payoff over effort. Each: the problem with evidence,
   the concrete change (tool, rule or test, named for this stack), effort (S/M/L), what it
   replaces or prevents, and `guardrails adopt <tool>`, marked *unverified* unless the tool has a
   verified reference ([Invocation](../SKILL.md#invocation)). Tools already installed or in the
   standard toolchain come before new dependencies.
4. **Prose to convert**: agent-facing rules that should become a lint, type, test or CI check,
   and rules to delete.
5. **Not worth it**: checklist items skipped for this repo, one line each on why. Layer 4 goes
   here unless the repo has a protocol, concurrency or safety property that examples cannot cover.
6. **Open questions**: what could not be determined, and how to find out.

Teach as you go: for each technique recommended, two or three lines on what it is and why it
fits here, so the user can implement it themselves.
