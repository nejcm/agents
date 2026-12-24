---
name: agent-orchestration
description: Use whenever work may be handed to another model or split across several agents, including staged implementation and independent review.
---

# Orchestration

This skill decides **which** model, role, and effort a piece of work gets, and
how work is structured across agents. The `model-dispatch` skill explains
**how** to call each provider CLI once that decision is made — read it before
the first delegated call. User and repository instructions override both.

Model names here are preferences, not guarantees. Discover the available
providers, models, and effort levels before dispatching; if a selected model,
variant, or effort is unavailable, use the next capable fallback and disclose
it.

## After compaction

If you see a summary of earlier work instead of this skill's full text, your
first action is to re-read this file, then, in a staged run, the plan file and
[`references/staged.md`](references/staged.md). Do it before any dispatch, fix,
commit or push, even when the summary says exactly what comes next: agents that
trusted the summary skipped required steps. Name these paths in any
summary or handoff you write.

## Local or Delegated

Work locally when the current agent can complete the task reliably without
unnecessary coordination.

Delegate when doing so materially improves at least one of:

- Specialization or tool access.
- Independent verification.
- Parallel progress on independent work.
- Context reduction through a compressed survey.

Do not orchestrate solely because a task is non-trivial. Higher-priority host
policies and user instructions may restrict delegation.

## Model defaults

Use these workload preferences. They are routing policy, not benchmark claims.
Use family names here; `model-dispatch` resolves each to its latest release
and handles host compatibility and invocation. Explicit user model choices
override that.

How to apply:

- Route by the work's risk tier (below), not file count.
- When a Builder's corrected retry fails, raise its effort one step (Sonnet
  to `high`, Luna to `xhigh`) and retry once; if that fails too, or the work
  exceeds its tier, move to the next tier's Builder. Do not keep a `high`-tier
  task on Sol merely because the local host only exposes GPT models.
- Verify tools and isolation before choosing a model. Complex design can go to
  Fable or Opus separately.
- Discover capacity before a fallback. Prefer another capable model in the
  required tier; if only a lower tier is available, disclose the limitation and
  leave work blocked when it cannot meet the requirements reliably.
- User choices override defaults. Never review a delegate's work in that same
  delegate session. Never use Luna or a thin wrapper as the substantive reviewer.

## Risk tier

Rate each unit of work — a task, or each phase of a staged plan — `low`,
`medium` or `high`, by blast radius and correctness risk:

- `low`: clear spec and a cheap, decisive check.
- `medium`: needs integration judgment.
- `high`: crosses architectural boundaries, has ambiguous requirements, or
  carries high blast radius. Always `high` when it spans repos, changes an
  auth, session, concurrency or persistence boundary, or makes a one-way-door
  change (irreversible data change, removed public API or protocol).

The tier sets the defaults below; explicit user choices override them.

| Tier | Builder, at effort | Reviewers | Reviewer effort | Review cap |
| ---- | ------------------ | --------- | --------------- | ---------- |
| `low` | Sonnet `medium`, or Luna `high` | 1, cross-family | `medium` | 4 |
| `medium` | Opus, Sol or Neon, `medium` | 1, cross-family | `high` | 6 |
| `high` | Opus, Astra or Neon, `high` | 2: cross-family, plus Fable from another family than the first | `high` | 8 |

Builder effort belongs to the model, not the tier alone: a less capable model
runs at higher effort for the same work. A Luna `xhigh` retry does not count
toward the one automatic `xhigh` delegate.

The tier only rises. Any agent that finds a `high` trigger or more risk than
rated reports it; raise the tier and apply it from the next dispatch. Never
lower it after the plan is approved. A review spanning several units uses the
highest tier among them. The tier does not decide whether live verification
runs; whether the change is runnable does.

## Capability roles

| Role | Routing |
| ---- | ------- |
| Planner | Opus `xhigh` by default, including complex or ambiguous plans; Opus or Sol for medium plans; Sonnet for simple task breakdowns |
| Builder | By risk tier |
| Reviewer/Judge | Select from the author's family using the review routing below |
| Verifier | Opus or Sol when computer-use is needed; Sonnet or Luna for CLI or API checks. Read-only; reports evidence, never fixes |
| Security reviewer | Only when the user asks: read-only reviewer briefed to read `../security-code-review/SKILL.md`; pick the model via review routing at `high`. Otherwise the Reviewer/Judge's general security pass covers it |
| Cheap worker | Sonnet or Luna for search, inventory, log summaries, mechanical checks and for a CLI wrapper when needed |

When Fable is not available default to Opus.

## Review routing

Review cross-family, chosen from the actual author of each artifact: Claude
(Fable, Opus, Sonnet) work goes to GPT Astra or Antigravity Neon, GPT work to
Opus or Antigravity Neon. Any other family defaults to a Claude reviewer. The
risk tier sets the reviewer count; a `high` tier's second reviewer comes from
a different family than the first, preferring Fable.

Apply this to plans, implementations, and substantive fixes. Track the actual
model that authored the artifact, including after a fallback; a GPT wrapper
launching Fable makes Fable the author. A role name or CLI is not a model family.
Use a fresh reviewer session with the requirements, artifact, and evidence.

For mixed-family work, split review by authorship when the scopes are separable.
For coupled changes, use one reviewer from each family and give both the full
integration context. For unknown authorship or standalone reviews, default to
Opus; report when cross-family independence cannot be established.

If the opposite family is unavailable, disclose it. Use a fresh, capable
same-family reviewer only as a fallback and label the reduced independence.
Do not describe that result as cross-family review. Explicit user model choices
may override this routing; report the actual model and any lost independence.

## Effort

Builder effort comes paired with its model from the risk tier table. For
other roles, choose effort from risk and ambiguity. Reasoning effort
controls thought per step, not how long an agent may continue. Skill names are
advisory signals, not automatic model switches.

| Effort   | Use                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------- |
| `low`    | Mechanical, bounded, easily verified work: exploration, status, documentation, formatting, validation |
| `medium` | Routine implementation, refactoring, and analysis                                                     |
| `high`   | Architecture, ambiguity, security, adversarial review, code review, difficult debugging               |
| `xhigh`  | Planning, or one narrow, high-stakes decision where extra reasoning has clear value                   |
| `max`    | Extra-depth execution for a bounded Builder task routed to Luna when latency and token cost are acceptable |

Default the Planner to `xhigh`. Builder and Reviewer/Judge effort come from the
risk tier; a standalone review without one defaults to `high`. Pass the chosen effort
explicitly on every dispatch, host-native subagents included (Claude `Agent`
takes `effort`); an omitted effort runs at the host default, not the one chosen
here. This section is the instruction a tool's "set effort only when asked"
rule waits for. Besides the Planner, use at most one automatic `xhigh` delegate. Use `max` only for an explicitly
requested, bounded Luna task; never select an unbounded host mode such as
`ultracode`, or an effort that delegates on its own such as Codex `ultra`.
Verify supported efforts for the resolved release and host rather than
assuming a family keeps the same options. Preserve the requested effort when
supported; otherwise disclose the nearest supported choice before dispatch.

A wrapper agent — one that only launches another CLI and returns its artifact —
gets the cheapest model that can drive a CLI reliably, at `low` or `medium`.
The reasoning belongs in the delegate, not in the process that shells out to
it; never auto-select `xhigh` for a wrapper. Hosts may cap effort further than
this table allows.

## Choosing a Pattern

At each dispatch, confirm through `model-dispatch` that the chosen mechanism
supports the model, effort, tools, and isolation needed. Prefer:

1. A capable host-native subagent/workflow.
2. A non-interactive CLI of a *different* host — see the CLI traps in
   `model-dispatch`.
3. Local work, disclosing any lost specialization or independent review.

Local fallback is unavailable during the staged workflow, where phase
independence is part of the contract.

Use the smallest useful pattern:

- **Specialist** — one bounded task needing distinct expertise or tools.
- **Fan-out** — independent, read-only surveys or reviews; synthesize after.
- **Staged implementation** — plan → per phase: build → independent
  review/fix loop → live verification → fix and re-verify. Before its first
  dispatch, read [`references/staged.md`](references/staged.md).
- **Second opinion** — preferably a cross-family challenge for a consequential,
  disputed, low-confidence, or hard-to-reverse decision. Disclose when only a
  same-family fallback is available.

A single delegated call needs no pattern at all — dispatch it and stop.

## Running the Fleet

Use no more than three distinct automatic delegates and at most one per role
unless scopes differ. Avoid duplicate assignments. Within a phase, resume that phase's
Builder for fixes rather than creating another worker; each new phase gets a
fresh Builder that replaces the last, so it counts as the same role. Resume an
interrupted delegate by id/name to preserve context.

Give genuinely wrong output one corrected retry, then stop and re-plan.
Launch and quota failures use the separate bounded retry policy in
`model-dispatch`; they are not model-quality failures or unlimited retries.

## Pushes, decisions and base facts

Before the first push, run the repo's prescribed pre-push checks; with none,
read the CI workflows and run their commands, grouped as CI groups them. A red
check or a missing install blocks. Once a
PR exists, watch its checks after every push; classify and handle failures per
the failed-checks rules in step 2 of
[`../babysit-pr/SKILL.md`](../babysit-pr/SKILL.md) (manual-only, so read the
file). A failure this branch causes, or a CI job wired to the wrong base or
dependency ref, is a review finding (step 3 of [`references/staged.md`](references/staged.md)); a red check outside the task is reported,
not patched. Before reporting, re-read every open item you
raised with the user; unanswered ones go in the report.

Do not have a Builder decide objections to its own review. The Reviewer/Judge
adjudicates disputed findings. Ask the user when a product or safety decision
cannot be inferred: an irreversible or product choice. Anything else a delegate
researches (code, `find-docs`, `../software-research/SKILL.md`), decides reversibly, and
lists under Decisions in its Return. Direct coordination the user explicitly authorizes (such as
committing or pushing) may run in the orchestrator.

Facts about the base come from `git fetch`, then `git show origin/<base>:<path>`
or `git log origin/<base> -S<symbol>`, never the working tree. These go to the
user, never to an orchestrator ruling: every open question in a plan, any
choice that removes behaviour origin/<base> has or restores behaviour it
removed, unless the approved plan lists it (read the commit that added or
removed it first), and any decision outside the approved brief. "Do as you
think best" covers the listed questions only, not new ones.

## Delegation Packet

Send only the context needed to complete and verify the assignment:

```text
Objective: <specific outcome>
Success criteria: <observable result>
Role / effort: <role>, <low|medium|high|xhigh>, the same value passed as the dispatch call's effort
Target: <repo, exact base/head SHAs after `git fetch`; base is the remote base ref (e.g. origin/<base>), never a local branch>
Context: <relevant entry points, governing docs, facts, links>
Checked: <commands already run, results, and revision checked>
Constraints: <scope, user requirements, repository rules, safety, budget>
Style: <code-style rules, quoted, for any file this agent writes>
Workspace: <read-only or isolated writable worktree; for a worktree, paths relative to its root, never the main checkout's absolute path>
Do not: <explicit exclusions>
Delegation: <terminal worker by default; explicit child scope if needed>
Worker rules: <the Worker rules below, pasted verbatim>
Verify with: <exact allowed checks, required writable paths and network access>
Skills: <skills the delegate must load, e.g. debugging, performance, code-review>
Return: <outcome, evidence, changed files, checks, confidence, blockers, full report path>
```

Delegates write the full report to a file and return at most ~10 lines plus its
path; `model-dispatch` covers the artifact handling.

### Worker rules

Paste verbatim into every packet:

```text
- The packet's success criteria and checks are the whole bar. Add no check,
  gate, sign-off or review round above them. Reviewers still answer every
  `code-review` step 3b section.
- Blocking means a failing check at this head, a bug a user would hit, or a
  missing requirement. Report everything else once, as non-blocking.
- A blocking claim carries its proof: a reproduction you ran or the line that
  shows it. Without one, report it as non-blocking.
- A problem the base already has gets one line in Return, not a fix.
- Stay in scope. List out-of-scope problems in Return; don't fix them.
- Never edit or delete existing tests, CI config or policy files to get a pass.
- Don't ask the user. Research facts first (code, docs), then make reversible
  choices and say what you chose and why. An irreversible or product choice,
  or removing behaviour origin/<base> has or restoring behaviour it removed, is a blocker: return it.
  Return instead of pushing, merging, deleting data or messaging anyone.
```

### Instruction inheritance

A delegate does not reliably inherit your instruction files. An in-process
subagent can start without the global `AGENTS.md`; another provider's CLI reads
its own config, not yours. Any rule that shapes written output — comment budget,
naming, dependency policy, test conventions — travels in the packet or it does
not apply.

Quote the rule; never cite it by filename. A delegate that cannot see
`AGENTS.md` cannot open it either, and "follow AGENTS.md" reads as satisfied
without changing anything.

For any assignment that writes code, paste the global `AGENTS.md` Comments
section verbatim into `Style:`. It is the rule most often lost in delegation and
the easiest to check in the returned diff — reject output that ignores it rather
than reformatting it yourself.

Pass the accepted plan, result/diff report, and unresolved risks between phases.
Require only documents governing the affected behavior; expand
reading when evidence warrants it.
Label observed output, supplied claims, and inference. Give evidence artifacts'
generating command and revision, or mark provenance unknown. Verify reproductions
match the production path. Enforce `Return`; summarize rather than relay
transcripts or inline reports. Cite the written artifact by path.

## Results

Require cited test, repository-tool, or primary-source evidence. Treat broad or
slow fixes as higher-risk and give them additional Reviewer/Judge scrutiny.
Call a result independent only if another model actually produced it.

Judge other agents' claims and objections on evidence, not on who made them. One
with no reproduction or code line behind it does not stop the work: check it, then
act on it or report why not. In the staged pattern, send the check to a delegate.
This never overrides the user, permissions, or a required approval.

For persistent goals, track observable completion criteria; persistence never
authorizes rebases, branch changes, closing or merging PRs, deployments, or
other external effects without the user's explicit approval. Under `ship-it`,
merge only as its merge step allows, after its merge gate passes.

Watching background runs, collecting artifacts, and diagnosing a stalled
delegate are `model-dispatch` mechanics.
