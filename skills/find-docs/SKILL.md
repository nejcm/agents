---
name: find-docs
description: >-
  Use for any question about a library, framework, SDK, CLI tool, or cloud
  service (API syntax, config, setup, version migration, library behavior),
  even well-known ones: fetches current docs via Context7. Prefer it over web
  search for library docs.
---

# Documentation Lookup

Retrieve current documentation and code examples for any library using the Context7 CLI.
Run commands with `npx ctx7@latest` so setup always uses the latest CLI without a global install.

Optionally install globally if you prefer a bare `ctx7` command:

```bash
npm install -g ctx7@latest
```

## Workflow

Two-step process: resolve the library name to an ID, then query docs with that ID.

```bash
# Step 1: Resolve library ID
npx ctx7@latest library <name> "<query>"

# Step 2: Query documentation
npx ctx7@latest docs <libraryId> "<query>"
```

You MUST call `library` first to obtain a valid library ID UNLESS the user explicitly provides a library ID in the format `/org/project` or `/org/project/version` (the leading `/` is required).

IMPORTANT: Do not run these commands more than 3 times per question. If you cannot find what you need after 3 attempts, use the best result you have.

Never put sensitive or confidential information (API keys, passwords, credentials, personal data, proprietary code) in a query.

## Step 1: Resolve a Library

Use the official library name with proper punctuation (e.g., "Next.js" not "nextjs", "Customer.io" not "customerio", "Three.js" not "threejs"). If results look wrong, try alternate spellings such as `next.js` before changing the query.

Always pass a `query` argument — it is required and directly affects result ranking. Use the user's intent to form the query, which helps disambiguate when multiple libraries share a similar name.

Pick the closest name match, weighing snippet count, source reputation and benchmark score. If no result fits, say so and suggest a refined query; for an ambiguous query, ask before picking.

### Version-specific IDs

If the user mentions a specific version, use a version-specific library ID:

```bash
# General (latest indexed)
npx ctx7@latest docs /vercel/next.js "How to set up app router"

# Version-specific
npx ctx7@latest docs /vercel/next.js/v16.2.9 "How to set up app router"
```

The available versions are listed in the `library` command output. Use the closest match to what the user specified.

## Step 2: Query Documentation

If you know the programming language the user writes in, add `--language` so code examples in that language rank first:

```bash
npx ctx7@latest docs /websites/twilio "How to send an SMS" --language Ruby
```

### Writing good queries

Be specific and include relevant details, but keep each query to one topic — if the question spans multiple distinct concepts, run a separate `docs` command per concept instead of combining them, unless the question is about how the concepts interact.

| Quality         | Example                                                    |
| --------------- | ---------------------------------------------------------- |
| Good            | `"How to set up authentication with JWT in Express.js"`    |
| Good            | `"React useEffect cleanup function with async operations"` |
| Bad (too vague) | `"auth"`                                                   |
| Bad (too vague) | `"hooks"`                                                  |
| Bad (too broad) | `"routing and auth and caching in Next.js"`                |

Describe what to look up in the library's documentation, rather than the task to complete.

## Authentication

Works without authentication. For higher rate limits:

```bash
# Option A: environment variable
export CONTEXT7_API_KEY=your_key

# Option B: OAuth login
npx ctx7@latest login
```

## Error Handling

If a command fails with a quota error ("Monthly quota reached" or "quota exceeded"):

1. Inform the user their Context7 quota is exhausted
2. Suggest they authenticate for higher limits: `npx ctx7@latest login`
3. If they cannot or choose not to authenticate, answer from training knowledge and clearly note it may be outdated

Do not silently fall back to training data — always tell the user why Context7 was not used.
