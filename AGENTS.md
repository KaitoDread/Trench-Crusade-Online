# Development notes

This is an original, unofficial rules-assisted virtual tabletop. Keep all work focused on a configurable tabletop helper. Do not recreate proprietary game assets, interfaces, artwork, lore or rulebooks. Never add the user's private rulebook, credentials or external protected material to this public repository.

## Start here

- Read [PROJECT.md](PROJECT.md) for scope, architecture and how to run.
- Read [RULES.md](RULES.md) for implemented behavior, user-approved house rules, approximations and manual exceptions.
- Read [ROADMAP.md](ROADMAP.md) for current progress, proposed milestones and the playtest backlog.
- Read the relevant code and tests before editing. The actual branch state and tests are the source of truth for implementation. Later user instructions supersede older planning notes.

## Implementation conventions

- Use the existing Node.js and vanilla browser stack. No runtime npm dependencies currently; introduce dependencies only where they provide a concrete benefit.
- Keep `engine.cjs` authoritative for actions and randomized outcomes; use injected RNG for deterministic tests. Keep shared measurements in `public/geometry.js`.
- Keep room revisions strictly increasing, including on Undo. Preserve grouped checkpoints for complete actions. Validate input, roles, stages and stale commands server-side.
- For every new dice-requiring action, keep the existing staged process: applicable opponent marker decision before the model's Success Roll, then the owner's explicit roll. Use the staged injury sequence after eligible attacks.
- Do not treat side selection as authentication. Keep secret scenario choices outside the public room state until reveal. Public internet hosting requires actual access controls.
- Preserve top-down, 2.5D and 3D orbit agreement, fit-to-view, live drag LOS and confirm/cancel/retry. Use inch-based base geometry and keep camera projection separate. Keep full kit visible when a model is selected, with compact map labels.
- Preserve hotseat testing as well as separate A/B client prompts. Keep unsupported effects manually adjudicable and clearly labeled. User-approved house rules belong in RULES.md, scoped to their applicable scenarios.
- Use current relevant reference materials when checking an uncertain rule. Record assumptions and fidelity gaps. Never upload the user's private references or distribute proprietary source content.

## Project memory for both maps

- For future mid-action choices, use the compact on-board decision bar from Move previews, ledges and Free Strikes. Keep the map visible, show remaining allowance and consequences, and offer relevant alternatives and Undo. Preserve opponent ownership and explicit dice rolls.
- Keep camera controls local to each client. Test elevated picking after Q/E rotation and right-drag tilt. A small terrain-only alignment on descent within 0.35″ must still allow the full 6″ safe option. Never waive collision or engagement checks.

- Preserve the shared ledge house rule in RULES.md. Move, Dash and Disengage offer a stop, a 6″ safe crossing or a 3″ Climb check in either direction. Downward movement also offers a 0″ Jump check. Failed Climb stays at the starting ledge. Failed Jump lands Down. Both failures end activation.
- Keep High Ground objectives at 6″ with adjacent 3″ terraces. The open-step exception was retired. Keep edge assistance, full-base support and the 2.5D x-ray cue consistent with the shared geometry.

## Verify and publish

- Run `npm test` before each commit. Add regression tests when changing behavior: engine/geometry, marker limits, invalid actor or stage, stale requests, undo, and preview or HTTP integration as relevant.
- Reproduce playtest bugs from coordinates/state and the reported action if possible. UI simulation does not replace actual browser verification; report what was tested.
- Before publishing, verify the current GitHub branch head, avoid overwriting unrelated changes and inspect the commit for secrets or private assets. Use the established GitHub update workflow. Avoid force-pushing.
- For a gameplay release, synchronize the package and visible version labels; update README.md, RULES.md and ROADMAP.md as appropriate. For a docs-only change, preserve the gameplay version.
- Keep documentation current at the end of implementation. Report the tested version, known limitations, commit or branch, and simple Git Bash update steps. Note that restarting the current server clears live matches.
