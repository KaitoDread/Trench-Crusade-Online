---
name: trench-rules
description: Audit tabletop rules, homebrew interactions, movement geometry, action resolution, marker spending, visibility, scoring or undo.
---

Use the AGENTS.md reading map; inspect only relevant sections of docs/IMPLEMENTED-RULES.md and applicable approved rules/decisions. Identify the scenario and classify the behavior as homebrew, automated, partial or manual. Apply current user decisions. Cite a rule source only if actually checked.

- Trace input from public/index.html through room.cjs to engine.cjs. Check public/geometry.js for shared projections and high-ground.cjs for scenario logic.
- Build the smallest deterministic fixture using injected dice. Check exact cost, one step short, failure, cancellation and grouped undo. For example, a model at the lip with 6″ available must be able to descend without rolling.
- For opposed decisions, test both seats, the wrong actor, stale revisions and marker limits. Ensure private priorities stay out of public state.
- For terrain, test base support, tangent corners, the 60 mm Anchorite and equivalent firing lanes in both directions. Camera changes must leave game state untouched.
- Keep agreed manual corrections available. Add a regression for the reported position and update docs/IMPLEMENTED-RULES.md if behavior changes. State uncertainties rather than inventing an official ruling.
