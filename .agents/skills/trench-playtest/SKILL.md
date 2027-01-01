---
name: trench-playtest
description: Reproduce a tabletop bug, run deterministic game and multiplayer checks, or capture comparable browser screenshots.
---

Work from the repository root. Never use a live match for a destructive test.

1. Use the AGENTS.md reading map and identify the affected scenario. Write down model IDs, side, base, position, elevation, camera, current action, spend and expected outcome.
2. Run `npm test`. Narrow failures with `node --test --test-name-pattern="pattern" tests/high-ground.test.cjs` or the relevant test file.
3. With Python Playwright and Chromium installed, run `TRENCH_SCREENSHOTS=.visual-checks/before python tests/browser_smoke.py` in Git Bash. The script starts its own disposable server. After edits repeat with a fresh output folder such as .visual-checks/after.
4. Run `python tools/compare_ui.py .visual-checks/before .visual-checks/after` and open `.visual-checks/comparison.html`. Compare deployment, prone, actions, xray and ledge PNGs at actual size. Check clipping, missing controls, legibility, wrong camera cues and private information. The captures support manual review. They do not automatically certify a pixel match.
5. For gameplay changes, test both the success and failure branches, then undo and repeat. Check that another client sees the final state. Exercise a complete affected activation, including End activation, if the change touches sequencing.
6. Report failures with exact steps, expected and actual outcomes. Separate browser checks, simulated tests and human balance testing. Keep generated images out of Git.
