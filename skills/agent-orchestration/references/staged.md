# Staged Implementation

Use the full staged pattern only when independent review materially reduces
risk. In that pattern, the current session coordinates only: it dispatches,
passes artifacts, resumes agents, tracks progress, requests decisions, and
reports. It does not inspect or edit implementation files, author or adjudicate
phase work, perform review, apply fixes, or run verification. Phase agents
perform all repository inspection, planning, edits, review, and checks. The one
exception: the orchestrator may fix a docs- or comment-only review nit itself,
but that commit goes back to the Reviewer/Judge before it is pushed or attested.

Before every dispatch and every commit, re-read the plan file and this file.
Carry both paths through compaction. The plan file's
phase table is the phase state, not your memory or a summary.

1. **Plan:** assign a Planner. Without a plan, it produces scope, success
   criteria, risks, checks, the testing seams, and ordered phases, each a
   separately reviewable unit with its own success criteria and checks. With a
   user-supplied plan, it checks rather than rewrites: every phase has success
   criteria and checks, the seams are named, the order works; the plan's own
   phases stay, but it adds any missing `Live:` lines. Either way every phase
   gets a `Tier:` line (risk tier per `../SKILL.md`, with the trigger or one
   line of reason), and it returns
   open questions instead of guessing at them, and every phase gets a `Live:`
   line naming at least one check a
   Verifier runs that the test suite does not already cover (the CLI, server,
   script or sandbox run against scratch config or data), or a step-4 skip
   reason. "Nothing beyond tests", "in-process" or a restated test command is
   neither. Ask the user the open questions in one grilling round in this
   session, then get the plan approved once. Save it outside the repo and pass
   it to delegates by path. The plan keeps one roles-and-caps block (the risk
   tier table with any user overrides: model, effort, reviewer count and review
   cap per tier), edited in place when the user changes it, never appended to. After approval, append this run block to the plan file
   verbatim, with the path filled in, and update the table after each step, so the gate survives
   compaction even when this skill's text does not:

   ```markdown
   ## Run state
   After compaction, first re-read this file, <absolute path of this staged.md>,
   and <absolute path of every other skill this run follows, e.g. ship-it>; a
   summary is not a substitute. Before every dispatch and commit, re-read this
   file and staged.md. Per phase: build → review loop until Clean → Verifier runs `Live:` (or
   record skip reason) → commit. No cell may be filled from memory. Every
   dispatch passes the model and effort for the phase's tier from the
   roles-and-caps block. A tier only rises; record the reason when it does.

   | Phase | Tier | Build SHA | Clean-review SHA | Verify report or skip reason | Commit SHA |
   | ----- | ---- | --------- | ---------------- | ---------------------------- | ---------- |

   Final (multi-phase): approved head SHA | final verify report or skip reason, same SHA
   ```

   Then run every phase without further checkpoints; only the
   stops the caller defines and step 3's escalations interrupt. Run steps 2–5
   per phase, sequentially; phase N+1 starts only after phase N's row is
   complete. Step 6 runs once, after the last phase.
2. **Build:** assign a fresh Builder to the phase scope, passing pointers (the
   plan, earlier phase commits, report paths) rather than a prior Builder's
   session; require changed files and executed checks. Steps 3–5 resume this
   same Builder.
3. **Review & fix loop:** assign the phase tier's independent Reviewer/Judges
   with the plan, phase, and diff, briefed per `code-review`. Its `Verify
   with:` lists the phase's checks; reviewers run only those, never a full suite alongside
   another agent's, unless the packet asks. Resume the Builder with actionable
   findings. The Builder validates each against the code, confirms, corrects,
   or rejects it with evidence, and fixes only confirmed findings. The
   Reviewer/Judge re-reviews and adjudicates rejected findings; with two
   reviewers, a round is Clean only when both are. The cap is the phase tier's
   review cap from the roles-and-caps block; a tier raised mid-phase raises
   the cap and reviewer count from the next round. After the PR opens, CI and bot
   rounds continue the last phase's count; live-verification fixes (step 5)
   count separately. Each re-review finding carries `caused-by-last-fix:
   yes/no` and `adds-mechanism: yes/no`. Stop and take it to the user, with
   the area and a design alternative, when:
   - a Critical or Important (High or Medium) finding has `yes` in either
     field; the reviewer's call stands, don't re-judge it. This covers a fix
     that adds a module, store or protocol, which is a plan change;
   - the last allowed review still has confirmed findings. At the cap, stop:
     checking the fixes yourself is not a review round;
   - review fixes have grown the diff meaningfully past what the plan scoped (compare
     `git diff --shortstat origin/<base>...HEAD` after each fix round with the round before).
     Scope creep from reviewers is a plan change.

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
     skill where the harness has one. If neither gives a recipe, use these
     defaults instead of skipping:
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
     service or hardware), or when a `low`-tier phase of a multi-phase plan
     defers its `Live:` checks to step 6 (record "deferred to final verify"). "Tests pass" is not a reason to skip. Record the
     reason in the phase table and the report to the user; never skip silently.
5. **Live-verification fix:** skipped when step 4 passes or is skipped.
   Otherwise resume the Builder with the failures, validated as in step 3. The
   Reviewer/Judge inspects the fix diff, then the Verifier reruns only the
   failed and affected flows, once the fixes are in. Repeat until they pass or
   a blocker is reported (at most step 3's cap, then escalate as in step 3). Run a
   full review again only when the fix changed scope or affected boundaries.
6. **Final review and verify:** with more than one phase, assign fresh
   Reviewer/Judges (review routing, at the highest phase tier) to the whole
   branch diff against the plan's success criteria, looking for what per-phase
   reviews could not see: integration between phases, leftovers, and scope
   drift. Findings go to a fresh Builder through step 3's loop. Its approval of
   the final head is the run's review approval. With one phase, the last
   Reviewer/Judge approval of the head (step 3 or 5) is that approval. Either
   way the reviewer returns the SHA it approved.

   With more than one phase, once the review is Clean, dispatch a Verifier on
   that head to run every runnable plan success criterion, including deferred
   `Live:` checks and flows that cross phases, under step 4's evidence, authorization and skip rules. Record
   the SHA, report path and any uncovered criteria in the run state. Failures
   go through step 5 at the highest phase tier, with their own cap. After any
   fix, repeat the whole-branch review and the full final verification on the
   new head, carrying round counts forward. Finish only when the review
   approval and the verification (or its recorded skip) name the same head.

   Every approving review also returns a merge-danger call: **one-way door**
   (an irreversible data change, a removed public API or protocol, anything a
   revert cannot undo) or **two-way door**, with one line of reasoning.

## Commit gate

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
