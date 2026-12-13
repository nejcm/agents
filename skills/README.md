# Skills

Reusable, invocable capabilities that agents can call during a session. Each
skill lives in its own subdirectory with a `SKILL.md` and optional `config/`,
`references/`, `scripts/`, or `assets/` directories.

Skills contain procedures and output contracts. Keep role capabilities and
tool permissions in `agents/`.

## Structure

```
skills/
  <skill-name>/
    SKILL.md          # Skill definition and instructions
    config/           # Tool configs used by the skill (optional)
    references/       # Reference documents the skill uses (optional)
    agents/openai.yaml  # Codex metadata; required when SKILL.md sets disable-model-invocation: true
```

## How It's Used

The build system copies `skills/` directly into `generated/[PLATFORM]/skills/`
at the repo root. No transformation is applied, so keep each `SKILL.md`
self-contained and avoid platform-specific assumptions unless documented.

## Adding a New Skill

1. Create `skills/<name>/SKILL.md` with the skill instructions
2. Add a `config/` directory if the skill uses tool-specific configuration files
3. Add a `references/` directory for any reference documents the skill reads
4. For a user-invoked skill (`disable-model-invocation: true`), add
   `agents/openai.yaml` with `policy.allow_implicit_invocation: false` so Codex
   matches it
5. Run `ulis build --source .` from the repo root — the skill will be included automatically
6. Invoke it with `/<name>`, or let the agent pick it up from its description
