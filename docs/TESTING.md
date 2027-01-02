# Batch verification

For [current roster coverage](v0.18/ROSTERS.md), run `npm test` and `python tests/tactical_ui.py` from the repository root. Private parity tests skip missing exports. The tactical check falls back to the corresponding public preset. Legacy 707674 scenarios still exercise duplicate clubs, flamethrowers and Treat.

Run `npm test` from the root. Use injected dice for reproducible checks.

| Change | Test file | Check |
|---|---|---|
| Effects and movement | tests/engine.test.cjs | Eligibility, exact boundary, failure, cost, consumption, reset, undo |
| Injury and recovery | tests/recovery.test.cjs | Protection, immunity, marker decisions, healing, regeneration, wrong seat, stale keys and Undo |
| Weapon actions | tests/weapons.test.cjs | Item selection, activation limits, Heavy and Assault, target grouping, Scatter, Blast and injury modifiers |
| Room commands | tests/integration.test.cjs | Both seats, stale revisions, wrong actor, reconnect, SSE parity |
| Editor and input | tests/preview.test.cjs | Draft recovery, duplicate items, cancellation and action choices |
| Scenario | tests/high-ground.test.cjs | Deployment, private priorities, score and prevented eliminations |

Run `python tests/acceptance.py` with Playwright and Chromium for the [current rosters](v0.18/ROSTERS.md). The script replays five turns through the browser command interface in hotseat and two independent clients, swapping sides. It reloads during setup and undoes and repeats turn-five scoring. A disposable server fixes each die at four. Use the separate smoke suite for pointer and layout checks.

For visible changes run `python tests/browser_smoke.py` in a disposable environment and check the affected flow in a real browser. Include hotseat and separate clients.

For each required rule record the ID, source, expected behavior, status and test reference. Separate metadata and the two excluded mine actions from automated effects. Record untested cases explicitly in [progress](v0.18/PROGRESS.md). See Batch 12 for final acceptance.
