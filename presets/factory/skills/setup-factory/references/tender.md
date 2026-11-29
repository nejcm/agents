# Tender

Optional. [tender](https://github.com/nejcm/tender) is a ticket runner: it claims tickets labelled
ready, runs one sandboxed session per ticket and gates the merge through CI. When it runs this
repo, factory leaves fixing tickets to it and keeps reporting, triage and measurement. Without
tender, nothing in this file applies and the factory works as before.

## When this phase runs

- `.tender/` exists at the repo root, or the user says yes when asked once whether tender runs
  this repo. Otherwise write `- Tender: not used (no .tender/, user, interview)` to the profile and
  stop.
- Ask once for the path to the user's tender checkout (the directory holding `tender.ts`) and for
  the labels that make a ticket ready: the source's `readyLabel` (`agent` by default) plus
  `host:<host>` on a standalone host without `defaultHost`; a node host (`tender node`) needs no
  `host:` label. Never read the host's `tender.json` or `.env`.
- Ask whether a tender hub serves `/v1/runs` for analytics: its URL and the name of the env var
  holding a token with `runs:read`. Record the name only, never the value.

## Repo config

Map profile facts to `.tender/config.yaml` and show it as a proposed diff (Writes rule). Keep
every key an existing file already sets; add only what is missing. Globs take `*`, `**` and `?`
only: a glob with `{`, `}` or a leading `!` fails tender's config load, so expand it into several.
Tender's `*` stops at `/` while factory's crosses it, so a risk path `src/billing/*` becomes
`src/billing/**`.

| Profile fact | Config key |
| --- | --- |
| `Interview` risk paths | `criticalPaths` |
| Test directories explore found outside tender's built-in test paths (`**/test/**`, `**/tests/**`, `**/spec/**`, `**/*.test.*`, ...) | `testPaths` |
| `Verification` feature paths, one entry per feature | `scopes`: the feature name, lowercased to `[a-z][a-z0-9-]` and at most 32 characters, to its globs |
| Automations that move to tender ([runners](../../automate-factory/references/runners.md#tender)) | `intake` rules |

```yaml
criticalPaths: ["src/billing/**", "migrations/**"]
testPaths: ["qa/**"]
scopes:
  api: ["src/api/**"]
  web: ["web/**"]
```

After the user applies it, run `bun <tender checkout>/tender.ts check .` and record its exit and
first error line. A failed check means the diff is reverted or fixed before the phase ends; tender
starts no ticket for a repo whose config is invalid.

## What changes for the automations

- `issue-pipeline` takes flow `ticket`: it files or labels the ticket with tender's ready labels
  and opens no branch or PR.
- `new-error-triage` hands its groups to `issue-pipeline` flow `ticket`; it opens no PR.
- `pr-babysitting` never watches an `agent/*` branch: tender delivers that PR's feedback itself.
- Recurring PR-level jobs whose inputs a session can reach become tender intake rules; the rest
  stay on factory's own runner.
- `weekly-agent-analytics` adds tender's `/v1/runs` log when a hub URL is recorded.
