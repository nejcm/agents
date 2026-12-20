# Raw

Platform-specific source fragments that are injected verbatim into generated configs during the build. Unlike `agents/`, `commands/`, and `skills/` (which are transformed), files here bypass transformation and land directly in the target platform's output.

## Directory Structure

```
raw/
├── all/        # Injected into every platform's generated output
├── claude/     # Claude Code-specific injections
├── codex/      # Codex-specific injections
└── opencode/   # OpenCode-specific injections
```

Other platforms ULIS supports (`cursor/`, `forgecode/`) are picked up the same way if their directory is created.

## How It's Used

During `ulis build --source .`, the build system reads each subdirectory and copies its contents into the corresponding platform's generated output directory:

| Source dir       | Destination            |
| ---------------- | ---------------------- |
| `raw/all/`       | All platform outputs   |
| `raw/claude/`    | `generated/claude/`    |
| `raw/codex/`     | `generated/codex/`     |
| `raw/<platform>/` | `generated/<platform>/` |

Files in `raw/all/` are copied to **every** platform's generated directory.

## Current Files

### `AGENTS.md`

Cross-platform agent instructions injected into every tool's config and installed as the global `AGENTS.md`. Sections: what I optimize for, communication style, vocabulary gaps, commands, comments, general rules, no agent attribution.

## When to Use `raw/` vs Other Directories

| Use case                                              | Where to put it   |
| ----------------------------------------------------- | ----------------- |
| New agent with cross-platform support                 | `agents/`         |
| New OpenCode slash command                            | `commands/`       |
| New reusable skill                                    | `skills/`         |
| Platform-specific config block with no transformation | `raw/<platform>/` |
| Shared instruction text injected into all platforms   | `raw/all/`        |

## Adding a Raw Fragment

1. Create the file in the appropriate subdirectory (`raw/all/`, `raw/claude/`, etc.)
2. Run `ulis build --source .` — the file will be copied into the generated output
3. Run `ulis install --global --source . --yes` to deploy
