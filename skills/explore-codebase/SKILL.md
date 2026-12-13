---
name: explore-codebase
description: Use when the user asks how something in a repo works or where it lives, asks to trace a request, feature, or data flow through the code, or wants to get oriented in an unfamiliar repo.
category: workflow
---

# Explore a codebase

The answer is a **map**: every claim cites `path:line`, and every trace ends at the concrete
handler, query, or side effect.

1. **Scope**: name what must be found (a flow's start and end, a symbol's home, the repo's
   shape). When the question is ambiguous, state your reading in one line and go on.
2. **Orient**: read `AGENTS.md`/README, the manifest, and the layout to find the entry points
   (main, server bootstrap, route table, CLI dispatcher, job runner). An orientation question
   ends here: report the entry points, the top-level modules and what each owns, the stack (data
   store, auth, deploy target), and the build and test commands.
3. **Search, then read**: grep for the route, command, event name, error text, or symbol; read
   each hit's definition and its callers in bounded sections.
4. **Trace** hop by hop from the entry point, through middleware, DI wiring, config, event
   dispatch, and generated code, recording each hop as `path:line` and what it does. A trace
   ends at the handler, query, external call, or state write that does the work. When a hop
   can't be resolved by reading (dynamic dispatch, reflection, config-driven wiring, a
   dependency's internals), name the exact place the trail is lost and what would resolve it.
5. **Report** the map: the answer in one to three sentences, then the hops or modules with
   `path:line`, inferences marked as inferred, and the open ends. Quote code only when a line's
   exact text is the answer.

Done when every claim cites a `path:line` read in this session, and every trace ends at a
concrete handler, query, or side effect or names where it was lost.
