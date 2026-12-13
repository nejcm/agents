---
name: software-research
description: Research libraries, frameworks, and system designs
disable-model-invocation: true
---

# Software Research

Turn a software question into a report an engineer can act on: a
recommendation, the evidence behind it, what it costs, and what would change
the answer. Prefer a few primary sources read closely over many secondary
sources skimmed. Model memory about libraries and APIs goes stale fast; treat
it as a lead to verify, never as a finding.

## Workflow

1. **Frame the decision.** Write down what is being decided, the constraints
   that bind it (language, runtime, platform, license, scale, latency,
   compliance, team size, existing stack, budget, deadline), what a good
   outcome looks like, and how reversible the choice is. If the user supplied a
   codebase, read enough of it to know the real constraints; a library that
   fails on the project's Node version or bundler is not a candidate.
   Ask now, not later: if a missing constraint would change the candidate
   list, ask the user up to three targeted questions before gathering. For a
   consequential or hard-to-reverse decision, offer the `grilling` skill to
   stress-test the framing first. Once research starts, do not stop to ask;
   label assumptions and report which answers would flip the recommendation.
2. **Enumerate candidates.** List the serious options, including "do nothing",
   "write it ourselves", and the incumbent. Say why each made or missed the
   list. Stop at the handful that can plausibly win; ranking twelve options
   shallowly helps nobody.
3. **Plan sources before reading.** Pick the sources that can settle each
   question (see source hierarchy). Pin the version you are evaluating.
4. **Gather evidence** and record for each claim: source, version, date,
   and whether it is a documented promise, observed behavior, a benchmark, or
   someone's opinion.
5. **Verify by running when it is cheap.** A ten-minute spike — install,
   minimal example, one measurement under the user's constraint — outranks
   any blog post. Record the exact command and environment. Skip when the
   setup cost exceeds the value of certainty.
6. **Weigh and synthesize.** Score only dimensions that matter to the
   decision. Separate facts, measurements, inference, and preference. Stop
   when another source would not change the recommendation.
7. **Report** in the structure below, then say what would flip the answer.

## Source hierarchy

Higher rows settle disputes with lower rows. A lower-row claim that
contradicts a higher one is a lead to investigate, not evidence.

1. The code and its tests, at the pinned version. Read the implementation of
   the feature you are relying on; tests show what is actually guaranteed.
2. Official documentation, changelogs, release notes, migration guides,
   and deprecation notices. Fetch current docs with the documentation tool
   available in the session (such as the find-docs skill) or the web; do not quote an
   API from memory.
3. Issue tracker, pull requests, discussions, and security advisories. Open
   bugs with many reactions, stale maintainer responses, and "won't fix"
   decisions are first-hand evidence of behavior and priorities.
4. Specs, RFCs, ADRs, and design documents from the project or standards body.
5. Reproducible benchmarks with published methodology and code.
6. Engineering blog posts from teams who ran the thing in production, with the
   scale and date stated.
7. Comparison articles, forum answers, tutorials, and model recollection.
   Use only to discover leads and vocabulary.

Use `gh` to search and read repositories, issues, and release data directly
instead of relying on third-party summaries.

## What to evaluate

Pick from these; drop what the decision does not touch.

**Libraries, frameworks, tools**

- Fit: does it solve the actual problem without bending the design around it?
- API stability: semver discipline, breaking-change history, deprecation policy.
- Maintenance: release cadence, time-to-response on issues, number of active
  maintainers, funding, whether the last release is a bug-fix or a silence.
  Stars and downloads are popularity, not health.
- License and its compatibility with the user's distribution model.
- Security: advisories, dependency count and depth, supply-chain practices.
- Weight: install size, bundle or binary size, cold-start and memory cost.
- Platform and version support matrix against the user's targets.
- Performance under the user's workload shape, with evidence or a spike.
- Documentation and error quality: can an engineer self-serve?
- Exit cost: how much code touches it, and what migrating away would take.

**Architecture and system design**

- Requirements as numbers: throughput, latency percentiles, data volume,
  consistency and durability needs, availability target, growth horizon.
- Candidate designs with their key tradeoffs, named explicitly.
- Failure modes: what breaks first, blast radius, recovery path, how it is
  observed.
- Operational cost: services to run, on-call burden, infrastructure spend,
  skills the team must hold.
- Reversibility: what is cheap to change later and what is load-bearing.
- Prior art at comparable scale, with the differences from the user's case.
- Simplest design that meets the requirements; justify every added part.

## Evidence rules

- Every claim carries a version and a date. "Supports streaming" without a
  version is not a finding.
- Put the citation next to the claim it supports, with a link.
- Distinguish what the docs promise from what you observed; the two diverge.
- Report benchmarks only with workload, hardware, version, and whether you
  reproduced them. Vendor benchmarks are marketing until reproduced.
- Flag stale sources: anything older than the current major version, or
  older than a year for fast-moving ecosystems.
- Check for deprecations and successor projects before recommending.
- Never invent sources, version numbers, benchmark figures, or maintainer
  statements. If browsing or tool access is missing, say what you could not
  verify and recommend conditionally.
- When the user's existing stack or codebase was available, name the
  constraints it imposed and where you looked.

## Report structure

Use this shape unless the request calls for something smaller. For a quick
question, the recommendation and evidence sections alone are enough.

1. **Recommendation** — one paragraph: what to choose, for what, with the
   confidence level and the single biggest caveat.
2. **Decision and constraints** — what was decided, binding constraints,
   assumptions made.
3. **Candidates considered** — included and excluded, with reasons.
4. **Findings** — per candidate or per design, evidence inline, versions pinned.
5. **Comparison** — a table on the dimensions that mattered, nothing else.
6. **Risks and unknowns** — what could go wrong, what remains unverified,
   what would change the recommendation.
7. **Next step** — the smallest action that reduces the largest uncertainty
   (usually a spike with an exact command).
8. **Sources** — links with version and date accessed.

Write the report to a file when the user asks for one or when it is too long
for chat; otherwise answer in chat.

## Cross-model research

When the decision is consequential or hard to reverse, sources disagree, a
single-model report came back with low confidence, or the user asks for it,
read [`references/cross-model.md`](references/cross-model.md) and run that
protocol. Skip it for routine lookups.
