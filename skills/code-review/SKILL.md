---
name: code-review
description: Spec-and-standards review of code, a branch, a PR or recent changes — does it do what was asked, and is it correct and ready to merge. Also use after finishing a major feature and before merging to main. Reports findings; fixes only when asked. To check findings someone else produced use validate-external-review.
---

# Code Review

A delegated subagent reviewer reviews its assigned scope directly. Coordinators pass crafted work-product context, never session history.

Review on two axes:

1. **Spec**:

- Missing or partial requirements
- Scope creep or behavior not requested
- Requirements that appear implemented incorrectly
- Quote or cite the requirement for each finding when possible

2. **Standards/Quality**: Does the implementation meet repo conventions and engineering quality?

- Violations of documented repo standards
- Architecture and separation of concerns
- Error handling, edge cases, security, performance
- Security, as a general pass: validation at trust boundaries, authz checks, injection, secrets in code or logs, risky new dependencies. `security-code-review` runs only when the user asks for it
- Type safety where applicable
- Tests that verify real behavior
- Migration/backward compatibility if schemas or APIs changed
- Dependency bumps: changelog read, one package per change, lockfile diff reviewed
- Possible code smells: the smell baseline in step 3

Cover both axes in one review by default. A coordinator may split distinct,
substantial scopes across independent terminal reviewers when useful and allowed.

Severity:

- Critical: bugs, security issues, data loss, broken required behavior
- Important: missing requirements, weak architecture, poor error handling, meaningful test gaps
- Minor: style, documentation, small maintainability issues

For every issue include:

- File:line
- What is wrong
- Why it matters
- How to fix, if not obvious
- On a re-review after fixes: `caused-by-last-fix: yes/no` and `adds-mechanism: yes/no` (the finding
  concerns, or its fix needs, a module, store, sweep or protocol the plan does not have)

Before reporting a finding, check it against the callers, guards and tests that reach the changed
code, and drop it if they rule it out. Label defects the base already has separately from
regressions this change introduces. Zero findings is a valid result.

Ask for a test only when you name the realistic regression and why the existing checks miss it;
asking for a test of a rare edge case or UI polish, or a bare "add a test", is Minor (a real bug in
that edge case keeps its own severity). Flag unneeded code, guards and low-value tests this diff
adds, and say whether to delete, trim, or fold each; never ask to remove an existing test.

## 1. Pin The Range

Resolve the fixed point:

- If the user supplied a commit, branch, tag, or ref, use it.
- If they did not, `git fetch` and use `origin/<default>` (or the previous task commit). Never a local `main`.
- If no reasonable baseline exists, ask for one.

Validate before dispatching:

```bash
git rev-parse <fixed-point>
git diff --quiet <fixed-point>...HEAD; echo $?
git log --oneline <fixed-point>..HEAD
```

Use merge-base diff for branch review:

```bash
git diff --stat <fixed-point>...HEAD
git diff <fixed-point>...HEAD
```

For explicit SHA-to-SHA review, use the exact range the user requested.

Before running tests or probes on a committed ref or PR, confirm `git status --short` is empty and
`git rev-parse HEAD` is the reviewed ref; for an uncommitted diff, say the run used the working tree.
Name that ref in the review.

## 2. Find Review Context

Find the spec or requirements in this order:

1. User-provided plan, PRD, issue, or file path.
2. Issue references in commits or branch name.
3. Matching files under `docs/`, `specs/`, `.scratch/`, or plan/task directories.
4. If none exists, review the Spec axis as "no spec available" and focus on visible intent from commits and diff.

## 3. Standards

Find standards sources:

- `AGENTS.md`, `CONTRIBUTING.md`, `CODING_STANDARDS.md`, `README.md`
- language-specific style guides, lint configs, test conventions
- repo-local rules or agent instructions

Avoid restating clean lint/type/test output; flag failures, bypasses, weakened checks, or gaps.

On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below — a fixed set of code smells, mostly Fowler's (_Refactoring_, ch.3), that applies even when a repo documents nothing. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation — and, like any standard here, skip anything tooling already enforces.

Each smell reads _what it is_ → _how to fix_; match it against the diff:

- **Mysterious Name** — a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code** — the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy** — a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps** — the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession** — a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches** — the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery** — one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change** — one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality** — abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains** — long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man** — a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest** — a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.
- **Relocated Complexity** — a refactor that leaves the number of concepts a reader must hold unchanged, only moved. → prefer the version where branches, modes, or layers disappear.
- **Misplaced Feature Logic** — feature logic added to a shared module, or a near-duplicate of a canonical helper. → move it to the module that owns the concept; call the canonical helper.
- **Bolted-on Conditional** — a new conditional tangled into an unrelated flow. → give it its own helper, state, or policy.
- **Growing Large File** — the change grows an already-large file instead of decomposing it. → extract helpers or modules first, then add.

## 3b. Required sections (answer each, even with "none")

1. Behaviour removed or replaced vs `{BASE_REF}`, in every changed hunk whatever its line counts;
   for each substantive one, the commit that added it.
2. Config and secret defaults: can a development default reach a deployed environment?
3. Failure reporting: each upstream failure → what the operator logs, what the user sees.
4. Surfaces: each new state × each place it is shown or gated.
5. Plan contracts: the full list still holds, not only the last round's findings.
6. Tests: each behavioural fix's test fails with the fix reverted (in a scratch checkout, or say
   why it can't run); no global (fetch, timers, env) left patched. Mutation check, when the change
   adds a condition and the packet allows running tests, in the same scratch checkout: invert one
   and run the tests that cover it, then the full suite once only if any mutation stays green; one
   that still stays green and changes observable behaviour is a finding naming the missing test.
   Otherwise say why it was skipped.
7. Ports: code copied across repos or modules behaves the same in each; list the differences.

"Accepted" items are context, not a gag: re-raise one when the base's code or comments contradict
it. A reference implementation is code under review, not ground truth. Every third review of the
same change, run a breadth pass with no "attack especially" list.

## 4. Assign review scope

Review directly when already assigned. Otherwise select the reviewer through
`agent-orchestration` using the author's actual model family, then use
`model-dispatch` to confirm a supported native or cross-provider mechanism.
Review both axes together, splitting only for distinct scopes. Include "Do not
delegate further."

Pass the relevant work-product context:

- `{DESCRIPTION}`: brief summary of what changed.
- `{PLAN_OR_REQUIREMENTS}`: what the work should do, or "no spec available".
- `{BASE_REF}`: fixed point.
- `{HEAD_REF}`: usually `HEAD`, unless the user requested an exact range.
- The step 3b sections, pasted in full, in one reviewer's brief (the standards reviewer when split); the report answers each.

**Standards brief** — include:

- The full diff command and commit list.
- The list of standards-source files you found in step 3, **plus the smell baseline from step 3** pasted in full — the sub-agent has no other access to it.
- The brief: "Report — per file/hunk where relevant — (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls — documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Report every finding; keep each to its location, evidence and fix, without restating the diff."

**Spec brief** — include:

- The diff command and commit list.
- The path or fetched contents of the spec.
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Report every finding; keep each to the spec line, the gap and its location."

If the spec is missing, report that limitation. Treat supplied claims as
unverified; check evidence provenance and whether reproductions match the
production path. Carry prior finding dispositions and evidence into follow-ups,
as context per step 3b.

After fixes, every re-review gets the whole branch range plus the fix range and
is told: "attack the fixes themselves: what does each fix break, and does every
plan contract still hold?", never only the finding list. Review the whole flow
each fix touches (every entry point into the state it changes) against the
change's invariants (e.g. "no token issued before event X works after X"; with
none written, state them first); a patch to one path of a state machine usually
leaves its siblings open (step 3b item 6 covers the tests).
Brief any reviewer with the code and the original finding verbatim, never with
our conclusion ("we believe it is closed") or fix design to confirm. Fix rounds
stop at the cap in step 3 of `../agent-orchestration/references/staged.md`, then escalate to the user.

## 5. Aggregate

Do **not** merge or rerank findings — the two axes are deliberately separate. The Recommendations section may list a cross-axis fix order.

Output:

## Spec

### Critical

### Important

### Minor

## Standards/Quality

### Critical

### Important

### Minor

## Required sections

## Recommendations

## Assessment

Ready to merge: Yes | No | With fixes
Reasoning: 1-2 sentences.
Don't pick a single winner across axes in the findings; use Recommendations for fix order.

## 6. Act On Feedback

Report findings first; only fix them when the user asked for review-and-fix or explicitly approves.

- A change being small or "simple" is not a reason to skip review before merge.
- Fix Critical issues immediately.
- Fix Important issues before proceeding unless there is a documented reason not to.
- Track Minor issues only if they are worth doing now.
- Push back on incorrect findings with code, tests, or clear reasoning.
