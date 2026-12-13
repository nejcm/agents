---
name: testing-best-practices
description: "Use when writing, adding, fixing, or structuring tests in any language (unit, integration, e2e, TDD, mocking, flaky tests), or when asked whether something needs a test."
---

# Writing tests

Default to fewer tests. Every test is code to maintain; add one only if it earns its place.

## 1. Decide if a test is warranted

Test behaviour that can break and matters:
- branching logic, parsing, state transitions
- money, security, data loss
- a bug being fixed (write the failing reproduction first, then fix; keep it as the regression test)
- public contracts (API, CLI output, file formats)

Do NOT test:
- trivial getters/setters, constants, simple data holders
- framework, library, or language behaviour
- private helpers already exercised through the public API
- pure wiring or glue with no logic
- a restatement of the implementation
- permutations of the same code path

Coverage is a gap finder, not a target. If nothing above applies, write no test and say so.

## 2. Budget

- One test per distinct behaviour.
- Extend an existing test or table before adding a new one; add a new file last.
- Mirror the repo's test style, helpers, and fixtures.
- No new test framework, library, or dependency.

## 3. How

- Test through the public interface. Assert outputs and observable effects, not internals or call order.
- Real over mocked for what you own: temp dirs, local DB, in-process services. Mock what you don't own (third-party APIs, email, payment, external queues), and only via your own thin wrapper. Never mock the unit under test or its pure collaborators.
- Mocks mirror the real shape (all fields downstream code reads). Never assert on the mock itself.
- If mock setup outweighs the test, test one level up with real parts instead.
- Deterministic: freeze time and TZ, seed randomness, no real network. Wait on a condition with a timeout, never a fixed sleep (unless timing is the behaviour under test).
- A test that replaces a global (fetch, timers, env, crypto) restores it in teardown (or uses a scoped patch).
- Isolated: no order dependence, no shared mutable state. Use unique IDs rather than relying on cleanup; always tear down long-lived resources (containers, processes, cloud resources).
- No test-only methods in production code; put helpers in test utils.
- Edge cases worth it: boundaries (both sides of a threshold, off-by-one), empty/invalid input at trust boundaries, error paths that prevent data loss. Skip speculative cases with no plausible failure.
- Arrange, Act, Assert. No logic in tests (loops, conditionals, recomputing the expected value); use literal expected values, and tables for input/output variants.
- Build data with factories/builders; override only the fields the test cares about. Use realistic values, not `foo`.
- A flaky test is a bug: find the cause (race, shared state, time, ordering). Don't add retries. To find the cause, use `debugging`.
- Levels: many fast unit tests for logic, fewer integration tests for wiring and I/O (Testcontainers for real services), few e2e tests for critical user flows (Playwright).
- UI: query like a user (role, label, text); `data-testid` last. Assert what the user sees.
- Name tests by behaviour: `rejects expired token`, not `test_validate_2`.
- Failures must be readable: assert with actual vs expected diff or a message. One behaviour per test (table/subtests are fine).

## 4. Property tests and fuzzing

- Property tests come first: roundtrips, normalizers, sort/compare and other pure functions with an invariant (roundtrip, idempotence, ordering). Usual libraries: Hypothesis, fast-check, proptest; Go's native fuzz targets double as property tests.
- Fuzz only code that parses or decodes untrusted or structured bytes (parsers, decoders, protocol handlers, deserializers). For most app code a property test pays more.
- A good fuzz target is fast and deterministic, with no global state, network or real filesystem. It asserts an invariant (roundtrip, or no crash plus a checkable property), not only "doesn't panic". Commit the seed corpus.
- The budget in §2 holds: use the PBT library the repo has. Every fuzzer except Go's native one is a new dependency, so it needs the user's agreement, and adopting one as a CI gate goes through `/guardrails adopt` if the repo has the guardrails skill; ask the user to run it.
- Go: a crasher saved under `testdata/fuzz/` runs in plain `go test`, so committing one keeps the test job red until fixed. PRs replay the committed corpus; time-boxed fuzzing runs on a schedule or main, never as a per-PR gate (results vary run to run, and a crash is usually a pre-existing bug).
- Pure Python: Hypothesis recommends [HypoFuzz over an external fuzzer](https://hypothesis.readthedocs.io/en/latest/how-to/external-fuzzers.html).

## 5. Self-check before keeping a test

- A new test must fail once against broken code (for a bug fix, against the unfixed code).
- Mutate the code in your head (flip a comparison, change rounding, drop a branch) or run mutation testing if the repo has it. If the test still passes, it is worthless: fix or delete it.
- Would a harmless refactor break it? If yes, it is coupled to the implementation: rewrite it against behaviour.
- Is it a near-duplicate of another test? Merge or delete.

## 6. Finish

- Iterate on focused tests; before pushing, run the repo's pre-push checks ("Before the first push" in `../agent-orchestration/SKILL.md`). In CI, run fast unit tests first.
- Report what is tested and what was deliberately not tested.
