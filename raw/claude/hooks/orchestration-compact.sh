#!/usr/bin/env bash
# SessionStart(compact): compaction drops an invoked skill's body, so re-inject agent-orchestration's staged section.
skill="${ORCHESTRATION_SKILL:-$HOME/.claude/skills/agent-orchestration/SKILL.md}"
transcript=$(grep -o '"transcript_path" *: *"[^"]*"' | sed 's/.*"\([^"]*\)"$/\1/')
[ -f "$transcript" ] || exit 0
grep -q -e '<command-name>/agent-orchestration</command-name>' -e '"skill" *: *"agent-orchestration"' "$transcript" 2>/dev/null || exit 0
echo "This session used the agent-orchestration skill. Before the next dispatch or commit, re-read the plan file's phase table; the skill's Staged Implementation section follows (full skill: $skill)."
[ -f "$skill" ] && awk '/^## |^### Pushes/{on=($0=="## Staged Implementation")} on' "$skill"
exit 0
