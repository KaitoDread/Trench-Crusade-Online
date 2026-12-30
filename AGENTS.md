# Development notes

This is an original, unofficial rules-assisted virtual tabletop. Keep all work focused on a configurable tabletop helper. Do not recreate proprietary game assets, interfaces, artwork, lore or rulebooks. Never add the user's private rulebook, credentials or external protected material to this public repository.

## Start here

- Read [PROJECT.md](PROJECT.md) for scope, architecture and how to run.
- Read [RULES.md](RULES.md) for implemented behavior, user-approved house rules, approximations and manual exceptions.
- Read [ROADMAP.md](ROADMAP.md) for current progress, proposed milestones and the playtest backlog.
- Read the relevant code and tests before editing. The actual branch state and tests are the source of truth for implementation. Later user instructions supersede older planning notes.

## Working on v0.18

Open the requested batch in [the execution plan](docs/v0.18/ROADMAP.md) and its row in [progress](docs/v0.18/PROGRESS.md). Read only the relevant supporting sections.

- [Architecture](docs/ARCHITECTURE.md) and [testing](docs/TESTING.md) map tasks to code and checks.
- [Rulings](docs/DECISIONS.md), [effect targets](docs/RULES.md) and [equipment](docs/EQUIPMENT.md) describe intended behavior. Root RULES.md records existing support.
- [Roster checks](docs/v0.18/ROSTERS.md) cover the two acceptance fixtures. Keep private inputs local.
- Stop after the requested batch. Update progress with evidence and remaining gaps. Do not publish gameplay changes without approval.

## Project skills

Read the relevant local SKILL.md before working on each task. These files also work as checklists in clients without skill discovery.

- [$trench-ui](.agents/skills/trench-ui/SKILL.md) for interface and artwork changes. Read [DESIGN.md](DESIGN.md) first.
- [$trench-rules](.agents/skills/trench-rules/SKILL.md) for gameplay and rules questions.
- [$trench-playtest](.agents/skills/trench-playtest/SKILL.md) for reproductions, browser verification and screenshot comparisons.
- [$trench-release](.agents/skills/trench-release/SKILL.md) for release checks and authorized publishing.

Optional design references and setup are described in [PROJECT.md](PROJECT.md#design-tools). Keep game-specific instructions and player preferences in force when using external references.

## Implementation conventions

- Use the existing Node.js and vanilla browser stack. No runtime npm dependencies currently; introduce dependencies only where they provide a concrete benefit.
- Keep `engine.cjs` authoritative for actions and randomized outcomes; use injected RNG for deterministic tests. Keep shared measurements in `public/geometry.js`.
- Keep room revisions strictly increasing, including on Undo. Preserve grouped checkpoints for complete actions. Validate input, roles, stages and stale commands server-side.
- For every new dice-requiring action, keep the existing staged process: applicable opponent marker decision before the model's Success Roll, then the owner's explicit roll. Use the staged injury sequence after eligible attacks.
- Do not treat side selection as authentication. Keep secret scenario choices outside the public room state until reveal. Public internet hosting requires actual access controls.
- Preserve top-down and fixed 3D view agreement, fit-to-view, live drag LOS and confirm/cancel/retry. Use inch-based base geometry and keep camera projection separate. Keep full kit visible when a model is selected, with compact map labels.
- Preserve hotseat testing as well as separate A/B client prompts. Keep unsupported effects manually adjudicable and clearly labeled. User-approved house rules belong in RULES.md, scoped to their applicable scenarios.
- Use current relevant reference materials when checking an uncertain rule. Record assumptions and fidelity gaps. Never upload the user's private references or distribute proprietary source content.

- Keep deployment previews local until confirmed. Use shared snapping geometry. Preserve inline roster activation and keep crowded model labels off the board.

- Keep action choices above reference information during battle. Verify at desktop heights of 720 and 885 pixels.

## High Ground terrain
- Keep terrain names and markings faction-neutral. Either warband can deploy on either side.

- Preserve equivalent shooting lanes and cover on both sides. Decorative ground marks never affect movement or sight. Keep Down figures prone with only the base clickable.

- Keep at least 3″ of ground between independent terrain pieces and at the board edge. Keep the L-shaped sandbag returns joined and outside deployment. Leave both cross lanes usable by 60 mm bases. Verify shelter with actual sight lines and keep equivalent options for both sides.

## Project memory for both maps

- Clear same-level Move and Dash drags commit on release. Shift keeps a preview. Keep choices for crossings, capped moves and reactions. Dropping onto an enemy proposes a charge and never rolls automatically.
- Sample heights in millimetres by base diameter are 25 → 36, 32 → 40, 50 → 70 if used, and 60 → 100 for both Anchorites. Keep custom heights editable.

- For future mid-action choices, use the compact on-board decision bar from Move previews, ledges and Free Strikes. Keep the map visible, show remaining allowance and consequences, and offer relevant alternatives and Undo. Preserve opponent ownership and explicit dice rolls.
- Keep camera controls local to each client. Use fixed horizontal and vertical views with 90° Q/E turns. Recalculate x-ray outlines on every turn. Top down exits 3D. A small terrain-only alignment on descent within 0.35″ must still allow the full 6″ safe option. Never waive collision or engagement checks.

- Lookout ladders are legacy only. Orient sandbags to shelter models from left-to-right and right-to-left fire.
- Preserve the shared ledge house rule in RULES.md. Move, Dash and Disengage offer a stop, a 6″ safe crossing or a 3″ Climb check in either direction. Downward movement also offers a 0″ Jump check. Failed Climb stays at the starting ledge. Failed Jump lands Down. Both failures end activation.
- Keep High Ground objectives, redoubts and deployment ruins at 3″ without adjacent terraces or towers. The open-step exception was retired. Keep edge assistance, full-base support and the camera-specific x-ray cue consistent with the shared geometry.

## Verify and publish

- Run `npm test` before each commit. Add regression tests when changing behavior: engine/geometry, marker limits, invalid actor or stage, stale requests, undo, and preview or HTTP integration as relevant.
- Reproduce playtest bugs from coordinates/state and the reported action if possible. UI simulation does not replace actual browser verification; report what was tested.
- Before publishing, verify the current GitHub branch head, avoid overwriting unrelated changes and inspect the commit for secrets or private assets. Use the established GitHub update workflow. Avoid force-pushing.
- For a gameplay release, synchronize the package and visible version labels; update README.md, RULES.md and ROADMAP.md as appropriate. For a docs-only change, preserve the gameplay version.
- Keep documentation current at the end of implementation. Report the tested version, known limitations, commit or branch, and simple Git Bash update steps. Note that restarting the current server clears live matches.
