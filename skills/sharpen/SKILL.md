---
name: sharpen
description: Rewrite a rough prompt in precise domain terminology and surface the domain concepts it does not mention but should decide, or give a vocabulary primer for a field before building in it. Does not execute the prompt.
argument-hint: "[rough prompt] | primer <domain or thing being built>"
disable-model-invocation: true
---

# Sharpen

The user knows what they want but not always the field's words for it, and so cannot ask for what they don't know exists. Close both gaps. Never run the prompt.

With no arguments, sharpen the user's previous message. Stay read-only: skim the repo only to match its stack and conventions.

## Mode: prompt (default)

First work out which domain(s) the prompt touches; don't print that step. Then output:

1. **Terms.** Map each vague or non-standard phrase to the precise term. One line each: `"<their words>" → <term>: <meaning in under 10 words>`.
2. **Decisions.** List the domain concepts and ambiguities the prompt leaves open that change what gets built, at most 5, ranked by impact. Each gets a suggested choice. Example, for a racing game: rubber banding (AI catch-up), input buffering, frame-rate-independent physics. For a sync service: idempotency, retries with backoff, conflict resolution. Skip textbook-generic items like "add tests" or "handle errors".
3. **Rewritten prompt.** Put it in a fenced block, ready to paste. Keep the user's intent and scope, and make it no longer than it needs to be. Write in only the choices that change the result. Include goal, constraints, and what "done" means when they can be inferred.

## Mode: primer

Triggered only by `primer <topic>`.

Give the 10–15 concepts a practitioner would use when building it, grouped by concern (behavior, performance, failure modes, UX feel, data, …). One line each: the term, what it means, and when it matters. Mark the 3–5 the user should decide up front. End with 2–3 example sentences that use the terms the way a strong request would.

## Rules

- Use the field's standard terms, ones that can be searched. Coin none.
- Don't pad. If the prompt is already precise, say so and change only what needs changing.
- Ground the concepts in the user's actual goal, not a generic checklist for the domain.
