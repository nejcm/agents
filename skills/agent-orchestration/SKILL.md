---
name: agent-orchestration
description: Decide whether to delegate work to another model and how to structure it — model defaults, capability roles, effort selection, delegation patterns, staged plan/build/review/fix phases, delegation packets, and independent review. Use whenever work may be handed to another model or split across several agents.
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

- Route by uncertainty, scope, and correctness risk, not file count. Simple work
  has a clear spec and a cheap, decisive check. Medium work needs integration
  judgment. Complex work crosses architectural boundaries, has ambiguous
  requirements, or carries high blast radius.
- Escalate Luna to Sol, then Sol to Opus and Fable when the work exceeds its tier
  or one corrected retry still fails. Do not keep a complex task on Sol merely
  because the local host only exposes GPT models.
- Verify tools and isolation before choosing a model. Complex design can go to
  Fable or Opus separately.
- Discover capacity before a fallback. Prefer another capable model in the
  required tier; if only a lower tier is available, disclose the limitation and
  leave work blocked when it cannot meet the requirements reliably.
- User choices override defaults. Never review a delegate's work in that same
  delegate session. Never use Luna or a thin wrapper as the substantive reviewer.

## Capability roles

| Role | Routing |
| ---- | ------- |
| Planner | Fable, then Opus for complex or ambiguous plans; Opus or Sol for medium plans; Opus or Sonnet for simple task breakdowns |
| Builder | Sonnet or Luna for very simple work; Opus or Sol for medium work; Opus for complex work |
| Reviewer/Judge | Select from the author's family using the review routing below |
| Verifier | Opus or Sol when computer-use is needed; Sonnet or Luna for CLI or API checks. Read-only; reports evidence, never fixes |
| Security reviewer | Only when the user asks: read-only reviewer that loads `security-code-review`; pick the model via review routing at `high`. Otherwise the Reviewer/Judge's general security pass covers it |
| Cheap worker | Sonnet or Luna for search, inventory, log summaries, mechanical checks and for a CLI wrapper when needed |

When Fable is not available default to Opus.

## Review routing

Review cross-family, chosen from the actual author of each artifact: Claude
(Fable, Opus, Sonnet) work goes to GPT Sol or Antigravity Neon, GPT work to
Opus or Antigravity Neon. Any other family defaults to a Claude reviewer. For
very complex work or changes touching crucial systems, add a second reviewer
from a different family than the first; prefer Fable.

Apply this to plans, implementations, and substantive fixes. Track the actual
model that authored the artifact, including after a fallback; a GPT wrapper
launching Fable makes Fable the author. A role name or CLI is not a model family.
Use a fresh reviewer session with the requirements, artifact, and evidence.

For mixed-family work, split review by authorship when the scopes are separable.
For coupled changes, use one reviewer from each family and give both the full
integration context. For unknown authorship or standalone reviews, prefer Fable,
then Opus; report when cross-family independence cannot be established.

If the opposite family is unavailable, disclose it. Use a fresh, capable
same-family reviewer only as a fallback and label the reduced independence.
Do not describe that result as cross-family review. Explicit user model choices
may override this routing; report the actual model and any lost independence.

## Effort

Choose effort from risk and ambiguity, independently of role. Reasoning effort
controls thought per step, not how long an agent may continue. Skill names are
advisory signals, not automatic model switches.

| Effort   | Use                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------- |
| `low`    | Mechanical, bounded, easily verified work: exploration, status, documentation, formatting, validation |
| `medium` | Routine implementation, refactoring, and analysis                                                     |
| `high`   | Architecture, planning, ambiguity, security, adversarial review, code review, difficult debugging     |
| `xhigh`  | One narrow, high-stakes decision where extra reasoning has clear value  |
| `max`    | Extra-depth execution for a bounded Builder task routed to Luna when latency and token cost are acceptable |

Default Planner and Reviewer/Judge roles to `high` when the work benefits from
it. Use at most one automatic `xhigh` delegate. Use `max` only for an explicitly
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
2. A non-interactive CLI of a *different* host — see the reference table in
   `model-dispatch`.
3. Local work, disclosing any lost specialization or independent review.

Local fallback is unavailable during the staged workflow below, where phase
independence is part of the contract.

Use the smallest useful pattern:

- **Specialist** — one bounded task needing distinct expertise or tools.
- **Fan-out** — independent, read-only surveys or reviews; synthesize after.
- **Staged implementation** — plan → per phase: build → independent
  review/fix loop → live verification → fix and re-verify.
- **Second opinion** — preferably a cross-family challenge for a consequential,
  disputed, low-confidence, or hard-to-reverse decision. Disclose when only a
  same-family fallback is available.

A single delegated call needs no pattern at all — dispatch it and stop.

## Running the Fleet

Parallelize only independent work. Keep dependent phases sequential. Use no
more than three distinct automatic delegates and at most one per role unless
scopes differ. Avoid duplicate assignments. Within a phase, resume that phase's
Builder for fixes rather than creating another worker; each new phase gets a
fresh Builder that replaces the last, so it counts as the same role. Resume an
interrupted delegate by id/name to preserve context.

Give genuinely wrong output one corrected retry, then stop and re-plan.
Launch and quota failures use the separate bounded retry policy in
`model-dispatch`; they are not model-quality failures or unlimited retries.

## Staged Implementation

Use the full staged pattern only when independent review materially reduces
risk. In that pattern, the current session coordinates only: it dispatches,
passes artifacts, resumes agents, tracks progress, requests decisions, and
reports. It does not inspect or edit implementation files, author or adjudicate
phase work, perform review, apply fixes, or run verification. Phase agents
perform all repository inspection, planning, edits, review, and checks. The one
exception: the orchestrator may fix a docs- or comment-only review nit itself,
but that commit goes back to the Reviewer/Judge before it is pushed or attested.

Before every dispatch and every commit, re-read the plan file (its path is
the one fact to carry through compaction) and this section. The plan file's
phase table is the phase state, not your memory or a summary.

1. **Plan:** assign a Planner. Without a plan, it produces scope, success
   criteria, risks, checks, the testing seams, and ordered phases, each a
   separately reviewable unit with its own success criteria and checks. With a
   user-supplied plan, it checks rather than rewrites: every phase has success
   criteria and checks, the seams are named, the order works; the plan's own
   phases stay, but it adds any missing `Live:` lines. Either way it returns
   open questions instead of guessing at them, and every phase gets a `Live:`
   line naming at least one check a
   Verifier runs that the test suite does not already cover (the CLI, server,
   script or sandbox run against scratch config or data), or a step-4 skip
   reason. "Nothing beyond tests", "in-process" or a restated test command is
   neither. Ask the user the open questions in one grilling round in this
   session, then get the plan approved once. Save it outside the repo and pass
   it to delegates by path. The plan keeps one roles-and-caps block (model per
   role, one review cap value), edited in place when the user changes it, never
   appended to. After approval, append this run block to the plan file
   verbatim and update the table after each step, so the gate survives
   compaction even when this skill's text does not:

   ```markdown
   ## Run state
   Per phase: build → review loop until Clean → Verifier runs `Live:` (or
   record skip reason) → commit. No cell may be filled from memory.

   | Phase | Build SHA | Clean-review SHA | Verify report or skip reason | Commit SHA |
   | ----- | --------- | ---------------- | ---------------------------- | ---------- |
   ```

   Then run every phase without further checkpoints; only the
   stops the caller defines and step 3's escalations interrupt. Run steps 2–5
   per phase, sequentially; phase N+1 starts only after phase N's row is
   complete. Step 6 runs once, after the last phase.
2. **Build:** assign a fresh Builder to the phase scope, passing pointers (the
   plan, earlier phase commits, report paths) rather than a prior Builder's
   session; require changed files and executed checks. Steps 3–5 resume this
   same Builder.
3. **Review & fix loop:** assign an independent Reviewer/Judge with the plan,
   phase, and diff, briefed per `code-review`. Its `Verify with:` lists the
   phase's checks; reviewers run only those, never a full suite alongside
   another agent's, unless the packet asks. Resume the Builder with actionable
   findings. The Builder validates each against the code, confirms, corrects,
   or rejects it with evidence, and fixes only confirmed findings. The
   Reviewer/Judge re-reviews and adjudicates rejected findings. The cap is 5
   reviews per phase, or 8 for a complex phase (spans repos, or changes an
   auth, session, concurrency or persistence boundary); the plan's
   roles-and-caps block holds the one value. After the PR opens, CI and bot
   rounds continue the last phase's count; live-verification fixes (step 5)
   count separately. Each re-review finding carries `caused-by-last-fix:
   yes/no` and `adds-mechanism: yes/no`. Stop and take it to the user, with
   the area and a design alternative, when:
   - a Critical or Important (High or Medium) finding has `yes` in either
     field; the reviewer's call stands, don't re-judge it. This covers a fix
     that adds a module, store or protocol, which is a plan change;
   - the last allowed review still has confirmed findings. At the cap, stop:
     checking the fixes yourself is not a review round.

   A Builder that needs a new module, store or protocol asks before adding it.
   Port a fix to sibling repos only after its own re-review is clean, then
   review each port. Carry confirmed, rejected, and unresolved findings forward
   with their evidence and resulting changes in the existing review report.
4. **Live verify:** a Verifier dispatch, once per phase, right after the review
   loop ends clean (or the user lets it continue past the cap), never after
   each fix round. It runs the plan's `Live:` checks and exercises the change
   by running the app, CLI, TUI, server, or browser flow. It does not edit
   code. It applies whenever the phase's diff touches anything that can be
   executed or seen: CLI commands, servers, daemons, API/HTTP/webhook handlers,
   tracker or other external-service integrations, DB schema or migrations,
   scripts, config loading, sandbox profiles, UI.
   - Verification skill: if the repo has one (`verify-*` under `.claude/skills/`,
     `.agents/skills/` or `.cursor/skills/`), follow it; otherwise use the `run`
     skill. If neither gives a recipe, use these defaults instead of skipping:
     1. Read the diff and the phase's success criteria; list each runnable
        behavior they change.
     2. Find how to run it from the README, docs, package scripts and tests;
        use an already running instance, else start a local one in a scratch
        directory or throwaway repo (never the user's real data or accounts).
     3. Exercise each behavior end to end (happy path plus the failure edge the
        diff targets); for an external service, use a local container or fake
        if the plan or docs allow, else call the real API read-only.
     4. UI work: screenshots, console and network errors.
     5. Clean up what it started.
   - Authorization: starting local processes, containers and scratch repos
     needed for the check is pre-authorized. Real credentials, paid or shared
     accounts, and destructive actions need the user.
   - Returns what it exercised, observed evidence (output, screenshot paths),
     failures, and what it could not run and why.
   - Skip only when the diff changes nothing runnable (docs, comments, pure
     types, formatting) or the Verifier cannot run it (missing credentials,
     service or hardware). "Tests pass" is not a reason to skip. Record the
     reason in the phase table and the report to the user; never skip silently.
5. **Live-verification fix:** skipped when step 4 passes or is skipped.
   Otherwise resume the Builder with the failures, validated as in step 3. The
   Reviewer/Judge inspects the fix diff, then the Verifier reruns only the
   failed and affected flows, once the fixes are in. Repeat until they pass or
   a blocker is reported (at most step 3's cap, then escalate as in step 3). Run a
   full review again only when the fix changed scope or affected boundaries.
6. **Final review:** with more than one phase, assign a fresh Reviewer/Judge
   (review routing) to the whole branch diff against the plan's success
   criteria, looking for what per-phase reviews could not see: integration
   between phases, leftovers, and scope drift. Findings go to a fresh Builder
   through step 3's loop. Its approval of the final head is the run's review
   approval. With one phase, the last Reviewer/Judge approval of the head (step 3
   or 5) is that approval. Either way the reviewer returns the SHA it approved.

   Every approving review also returns a merge-danger call: **one-way door**
   (an irreversible data change, a removed public API or protocol, anything a
   revert cannot undo) or **two-way door**, with one line of reasoning.

### Commit gate

Commit a phase, in the orchestrator and scoped to that phase, only when its
row shows:

1. **Review:** the last review is Clean (no confirmed or unresolved findings
   left), with its SHA. A last review that is
   not Clean needs the user's explicit OK, recorded in the row.
2. **Verify:** a step-4 Verifier report path, or a recorded skip reason.
   Review rounds, the Builder's own checks and your typecheck or test run are
   not verification.
3. **Fill the row** with the commit SHA before the next dispatch.

Never push or open a PR without explicit approval; an invoked `ship-it` skill is
that approval for its own task.

### Pushes, decisions and base facts

Before the first push, run the repo's prescribed pre-push checks; with none,
read the CI workflows and run their commands, grouped as CI groups them. A red
check or a missing install blocks. Once a
PR exists, watch its checks after every push; classify and handle failures per
[`../babysit-pr/SKILL.md`](../babysit-pr/SKILL.md) (manual-only, so read the
file). A failure this branch causes, or a CI job wired to the wrong base or
dependency ref, is a step 3 finding; a red check outside the task is reported,
not patched. Before reporting, re-read every open item you
raised with the user; unanswered ones go in the report.

Keep the orchestrator's context small.

Do not have a Builder decide objections to its own review. The Reviewer/Judge
adjudicates disputed findings. Ask the user when a product or safety decision
cannot be inferred: an irreversible or product choice. Anything else a delegate
researches (code, `find-docs`, `software-research`), decides reversibly, and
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
Role / effort: <selected above>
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

Delegates write the full report to a temporary or gitignored artifact directory
and return at most ~10 lines plus that path. The orchestrator reads the file only
when it needs the evidence, so a long report never enters the parent context.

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

For any assignment that writes code, carry the comment budget verbatim: **one
line, two if the reason needs it, never a paragraph; default zero; no JSDoc on
unexported functions.** It is the rule most often lost in delegation and the
easiest to check in the returned diff — reject output that ignores it rather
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

For persistent goals, track observable completion criteria; persistence never
authorizes rebases, branch changes, closing or merging PRs, deployments, or
other external effects without the user's explicit approval. Under `ship-it`,
merging stays with the repo's merge gate, never the agent.

Watching background runs, collecting artifacts, and diagnosing a stalled
delegate are `model-dispatch` mechanics.
