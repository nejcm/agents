# agents

My global [ULIS](https://github.com/nejcm/ulis) configuration source for AI coding clankers.

This repo is a single source of truth that generates native config for:

- [Claude Code](https://claude.ai/code)
- [OpenCode](https://opencode.ai)
- [Codex](https://github.com/openai/codex)
- [Cursor](https://cursor.com)
- [ForgeCode](https://forgecode.dev/docs/)

## What is ULIS?

ULIS (Unified LLM Interface Specification) is a CLI that lets you write agent configuration once and publish it to multiple AI tools. See the [`nejcm/ulis`](https://github.com/nejcm/ulis) repo for full documentation.

## Repo layout

The tree mirrors a global `~/.ulis/` source directory:

| Path | Purpose |
| ---- | ------- |
| [`config.yaml`](./config.yaml) | Project identity and version |
| [`mcp.yaml`](./mcp.yaml) | MCP server definitions |
| [`permissions.yaml`](./permissions.yaml) | Per-platform read/write/bash rules |
| [`skills.yaml`](./skills.yaml) | External skill installs |
| [`extensions.yaml`](./extensions.yaml) | External CLI extension installs |
| [`agents/`](./agents/) | Agent definitions (Markdown with YAML frontmatter) |
| [`skills/`](./skills/) | Reusable skill definitions (`SKILL.md`) |
| [`commands/`](./commands/) | OpenCode slash commands |
| [`presets/`](./presets/) | Skill presets (see [Presets](#presets)) |
| [`raw/`](./raw/) | Platform-native fragments copied verbatim into generated output |
| [`tools/`](./tools/) | Build-time helper scripts |
| [`tender/`](./tender/) | [tender](https://github.com/nejcm/agent-workflow) profile: task types, their instructions and [intake scripts](#tender-intake); not part of ULIS |

## Quick start

Install the ULIS CLI:

```bash
bun add -g @nejcm/ulis
# or
npm i -g @nejcm/ulis
```

Build configs without installing:

```bash
ulis build --source .
```

Generated output lands in [`generated/`](./generated/) (gitignored).

Install to global tool directories:

```bash
ulis install --global --source . --yes
```

This deploys to `~/.claude/`, `~/.codex/`, `~/.cursor/`, `~/.config/opencode/`, and `~/.forge/`.

## Adding configuration

- **Agents**: add a Markdown file under [`agents/`](./agents/) with YAML frontmatter.
- **Skills**: create a directory under [`skills/`](./skills/) with a `SKILL.md`; use them for reusable procedures rather than execution policy.
- **Slash commands**: add a Markdown file under [`commands/`](./commands/).
- **Raw platform overrides**: place files in [`raw/<platform>/`](./raw/) to copy them verbatim into generated output.

Each directory has its own `README.md` with format details.

## Platform support

| Platform | Generated target | Notes |
| -------- | ---------------- | ----- |
| OpenCode | `generated/opencode/` | Native `opencode.json` + skills/commands |
| Claude Code | `generated/claude/` | Rules, agents, and MCP config |
| Codex | `generated/codex/` | `config.toml` + instructions |
| Cursor | `generated/cursor/` | Rules and MCP allowlists |
| ForgeCode | `generated/forgecode/` | ForgeCode-compatible output |

## Presets

[`presets/`](./presets/) contains skill bundles that can be layered on top of this base config:

- `react-web` — React, Next.js, shadcn/ui, frontend design
- `react-native` — React Native, Expo, best practices
- `web-growth-audit` — SEO, quality audit, optimization
- `ui` — landing pages, frontend design and taste, animations, view transitions
- `writing` — technical writing
- `interesting` — teardown
- `factory` — prepare a repo for unattended agent work (see [Factory preset](#factory-preset))

ULIS resolves preset names only from `~/.ulis/presets/` and its bundled presets; a bundled preset
with the same name (`react-web`, `react-native`, `web-growth-audit`) is used unless you link this
repo's copy. Link a preset once, then install:

```bash
mkdir -p ~/.ulis/presets
ln -s /path/to/this/repo/presets/factory ~/.ulis/presets/factory
ulis install --global --source . --preset factory
```

## Factory preset

[`presets/factory/`](./presets/factory/) bundles five user-invoked skills and pstack's
`create-verification-skill` and `maintain-verification-skill`:

- [`setup-factory`](./presets/factory/skills/setup-factory/SKILL.md) — profiles a repo for unattended agent work in `.factory/profile.md`
- [`automate-factory`](./presets/factory/skills/automate-factory/SKILL.md) — schedules recurring agent runs from a catalog; what each run may do and what stays locked is in [safety.md](./presets/factory/skills/automate-factory/references/safety.md)
- [`fix-issues`](./presets/factory/skills/fix-issues/SKILL.md) — triages, reproduces, fixes and verifies tracker issues
- [`guardrails`](./presets/factory/skills/guardrails/SKILL.md) — audits which rules a repo enforces with tools and adopts one enforcement tool at a time
- [`agent-analytics`](./presets/factory/skills/agent-analytics/SKILL.md) — agent usage numbers from run records and local transcripts

ULIS does not track external installs, so verification skills from an earlier root install stay
until you remove them.

## Important notes

- Generated output is ignored by Git. Run `ulis build` to regenerate it.
- YAML config files reference the published ULIS schemas, so autocomplete works with the global CLI installation.
- Back up existing tool configs before running `ulis install --global`, or use `--backup`.
- This configuration is a living baseline. Review generated files in `generated/` before installing if you have existing customizations.

## Firecrawl web research

The global install includes a lean Firecrawl skill for all targets. Its wrapper
invokes the globally installed CLI, keeps page content in the OS temporary
directory, and only returns search metadata or a local file path to the agent.

Install the CLI, authenticate, then run the normal global install:

```bash
npm install -g firecrawl-cli
firecrawl login
ulis install --global --source . --yes
```

For non-interactive environments, set `FIRECRAWL_API_KEY` instead of using
`firecrawl login`. No Firecrawl MCP server or official all-agent skill install is
required.

## Context7 docs lookup

Library docs come from the `find-docs` skill, which calls the Context7 CLI. No
Context7 MCP server is configured. Run once per machine:

```bash
npx ctx7@latest setup
```

## tender intake

[`tender/intake/self-report.ts`](./tender/intake/self-report.ts) files tender's own recurring warnings as issues. It runs as an operator rule in the hub's `tender.json` (`hub.intake.rules`, with `"inputs": ["warnings"]` and `"recheck": true`): one finding per warning code and its data (key `run-file.invalid/file:parked`) seen in at least `--threshold` runs (default 3) within `--days` (default 7), each with facts `code` and `runs` for `autoLabel` (e.g. `[{ "minRuns": 3 }]` makes every report ready, `{ "code": "run_file.invalid" }` one code), and `--recheck` answers `still` once that same cause recurs that often after Done. When the snapshot does not cover the window (`--days` past its 90 days, or a truncated snapshot), collect exits non-zero and a recheck never answers an unproven `gone`; a recheck that already sees enough recurrences after Done still answers `still` and reopens the ticket. `--detail` adds the affected repos and tickets, capped with an omitted count: use it only on a rule with `"private": true`, never for a public repo such as `nejcm/tender`. Tests: `bun test tender/intake/` (also runs its output through tender's own parsers when `TENDER_DIR`, default `~/Work/tender`, is a tender checkout).

## Links

- [ULIS CLI repository](https://github.com/nejcm/ulis)
- [ULIS documentation](https://nejcm.github.io/ulis/)
