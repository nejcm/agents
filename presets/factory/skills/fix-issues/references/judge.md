# Judge

For each item, in its section of the report (heading and last line per the stage prompt):

1. **Read** the whole item and its comments: expected and observed behavior, version and
   environment, frequency and trigger, error signature, linked issues, PRs or commits, and anyone
   saying they are fixing it. Name attachments you could not read; never guess their content.
2. **Trace** the reported action to the symptom in `repo/`: likely code path, whether the symptom
   belongs to it or a dependency below it. Stop at the file and function producing the symptom, or
   say not found. Label facts and hypotheses.
3. **Classify**: bug, performance, feature request, question or feedback. When bug versus
   feature is unclear, the verdict is `needs-info` with the one missing fact.
4. **Dedupe** against `input/issues.json` and `input/context/` (when present), never against the
   item itself, by signature, area, trigger and symptom: confident duplicate, possibly related, or
   no match. A long-closed match, or the commit or PR that introduced the bug, is a regression lead,
   not a duplicate or related match. Between two new items, the earliest
   created is the original; only the later one is the `duplicate`.
5. **Existing fix**: an open or merged PR in `input/prs.json`, or a commit in
   `input/commits.txt`, whose change plausibly fixes this; prefer a PR whose
   `closingIssuesReferences` names the item. A claim without a PR or commit is not a fix; a person
   who says they are fixing it without one makes the item `owned`.
6. **Feature**: the file in the feature map whose journey covers the reported path, or `none`.
7. **Verdict**, exactly one:
   - `new-bug`: bug or performance, clearly broken, live, no confident or possible match, no fix.
   - `fixed`: an existing fix from step 5; `ref` names it.
   - `duplicate`: confident match; `ref` names it.
   - `related`: possible match; `ref` names it. A person decides.
   - `owned`: someone claimed the fix without an artifact.
   - `not-a-bug`: feature request, question or feedback.
   - `needs-info`: the one missing fact, as a question for the reporter.
8. **Spec**, for `new-bug` and `fixed` with a feature: preconditions and data, the steps through
   the feature's journey, the expected final state, the broken final state that tells them apart,
   frequency, environment. In your own words; quote only error signatures, in code blocks. Never
   put a guessed cause in the spec.
