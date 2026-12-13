# Cross-model research

It costs several delegated sessions; say so before starting.

Model, effort, and reviewer selection come from `agent-orchestration`:
research and review are Planner and Reviewer/Judge work at `high`. Invocation
mechanics come from `model-dispatch`: host-native subagents for the host's own
family, a thin wrapper around another family's CLI otherwise. Read both before
the first dispatch. Every delegate gets a fresh session; a session never
reviews its own output.

Phases are sequential; the two sides of each phase run in parallel.

1. **Independent research.** Dispatch the same research packet to one
   Claude-family researcher (Fable, then Opus) and one GPT-family researcher
   (Sol). Each follows this skill's workflow and report structure in a
   read-only workspace with the same tool access. Researchers must not see
   each other's output, so their agreement means something.
2. **Cross review.** Swap the reports. A fresh GPT-family reviewer reviews the
   Claude report; a fresh Claude-family reviewer reviews the GPT report, per
   the review routing in `agent-orchestration`. The reviewer checks each
   material claim against the cited source, hunts for missing candidates,
   stale versions, misread docs, and unsupported inference, and returns
   findings with evidence and a confirmed / rejected / unverifiable
   disposition for each.
3. **Synthesis.** The coordinator merges the two reports and both reviews into
   one draft. Mark each finding as confirmed by both researchers, found by one
   and confirmed in review, or disputed. Resolve disputes by reading the
   primary source yourself or running the spike; do not settle them by vote
   or by trusting the stronger model.
4. **Adversarial review.** Send the draft to a fresh reviewer from the family
   that did not write the synthesis, using the `adversarial-review` skill.
   When stakes warrant it, add a second adversary from the other family so
   both families have attacked the recommendation. Adversaries pressure-test
   the recommendation itself: load-bearing assumptions, unhappy paths, exit
   cost, and whether the question was framed correctly.
5. **Final report.** Fold confirmed adversarial findings into the report. Add
   a short provenance section: which models researched, reviewed, and
   attacked; what each phase changed; disagreements that remain open and
   what would settle them.

Delegation packet for each phase, built from the template in
`agent-orchestration`:

- Objective, decision, and constraints exactly as framed in step 1 of
  ../SKILL.md, so both researchers answer the same question.
- Candidate list if the user fixed it; otherwise instruct the researcher to
  enumerate.
- The evidence rules and report structure from this skill, quoted. Delegates
  do not inherit your instruction files.
- Tool access: which documentation, web, and repository tools exist in the
  delegate's environment, and the workspace path if a codebase is in scope.
- For reviewers: the report under review, the packet it was built from, and
  the instruction to verify claims at the source rather than from memory.
- Return format: the report structure in ../SKILL.md, plus a list of claims with the
  evidence type for each, so review can target them.

If the other family is unavailable, say so, fall back to a fresh same-family
delegate, and label the result as reduced independence rather than calling it
cross-model. Track the actual model that produced each artifact, including
after fallbacks.
