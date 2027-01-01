---
name: trench-ui
description: Design, critique or change the Trench Tabletop interface, battlefield, miniatures, action panels or input flow.
---

Use the AGENTS.md reading map and only relevant sections of docs/DESIGN.md (including playtest invariants for affected surfaces). Reproduce the player's task before editing. Record the seat, viewport, action, scroll position and first confusing moment.

1. Capture the baseline with the trench-playtest workflow. Identify which decision must stay visible. Count required clicks and scrolls to reach it.
2. For visual hierarchy, consult the installed impeccable/reference/audit.md or critique.md. For accessibility or interaction questions, consult ui-ux-pro-max/data/ux-guidelines.csv. These optional references live beside this skill. Use docs/DESIGN.md when absent. Keep any external recommendations consistent with this game's existing style and dependencies.
3. Change the smallest relevant UI surface. Keep rules in engine.cjs and distances in public/geometry.js. Preserve manual and hotseat paths.
4. Exercise keyboard, pointer and rotated views. Check a crowded melee, a large base, a Down model and a name long enough to wrap. Verify the opponent sees no deployment draft.
5. Compare captures and report the measurable improvement. For review-only requests, return prioritized findings with reproduction steps and leave code unchanged.
