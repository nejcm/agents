# Phase 7: Hand-off

Suggestions only: nothing is written outside `.factory/` and no tool is installed.

1. Summarize the profile in five lines or fewer.
2. List what stayed unavailable or unverified.
3. List, as suggestions the user can add to their agent config:
   - the profile's missing `Agent setup` items, plus unknown ones the interview found uncovered;
   - its `Prose to convert` rules, each with the check that would replace it;
   - the `Enforcement` checks that run as a local script only or in a CI job not known to be
     required;
   - its `Feature workflow`: the chain found, or the missing step.
4. For the `Enforcement` gaps and `Prose to convert` rules, point to `guardrails audit` (the full
   read-only checklist) and `guardrails adopt <tool>` (one tool per confirmed diff; it stops on
   tracked edits, so the user commits or stashes this run's tracked changes first). A dead-code
   gap names one tool per language the repo uses, detected and picked per guardrails'
   [dead-code stack detection](../../guardrails/references/dead-code.md#detect-the-stack), as
   `guardrails adopt <tool>` with its docs link; every tool but knip (JS/TS) is marked unverified.

   Any other gap is named without a tool.
5. Offer to schedule recurring work, saying that the automations that read the verify skill
   (`issue-pipeline`, `new-error-triage`, `maintain-verification`) stay unavailable until the user
   commits it to the default branch; this skill never commits. The same holds for attended
   `fix-issues`: before either spends a model call, the frozen base SHA is refreshed from the remote
   default branch and `git cat-file -e "$base_sha:.cursor/skills/verify-<app>/SKILL.md"` passes. On yes, load `automate-factory` by
   path (see [loading other skills](../SKILL.md#loading-other-skills)) and follow it from its first
   step; it reads the profile just written.
