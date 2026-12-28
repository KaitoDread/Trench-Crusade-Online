# Trench-Crusade-Online
An attempt to play online Trench Crusade with friends

# Trench Tabletop v0.2
An unofficial, rules-light, configurable virtual tabletop for private games. It contains no official artwork, rulebook text, or roster database; demo profiles are illustrative. v0.2 builds on the v0.1 prototype, with a new shared dice workflow and a top-down display with height metadata.

## Run
Requires Node.js 18+ and no npm dependencies. Stop the old server with Ctrl+C, extract this ZIP into a new location, open a terminal in the extracted `trench-tabletop` directory, and run:

```sh
npm start
```

Open http://localhost:3000/?room=demo . Two tabs at that address share state. Use New room to create a separate room. On a trusted LAN friends can use the host computer's LAN address instead of localhost if a firewall permits TCP port 3000. Internet hosting is not configured. Both players may edit everything, including rolls and markers. Room state is in memory and resets on server restart. This is not an authenticated competitive platform.

Run `npm test` for engine and real HTTP/SSE synchronization tests.

## New roll flow
- Select and activate a model. Click Dash, Risky action, Shoot or a dice-tray option. The shared modal appears, with unrolled dice and a specific action description. No dice are generated yet.
- Check suggested modifiers, adjust the base modifier if necessary, and enter agreed blood/blessing expenditure. The prompt shows the number of dice and keeps the high or low pair as appropriate. The independent raw dice tray sums all dice.
- Click **Roll dice**. The server generates results and broadcasts them; the UI shows a short roll animation, retained faces, discarded faces, result, and any consequences. Another click cannot repeat the resolved prompt.
- A failed risky check during activation ends it; a normal failed shot does not. A successful Dash unlocks movement. For weapons with a risky effect, tick Risky attack in the shooting prompt. A standalone risky action lets players handle unimplemented abilities or climb checks without automatic resolution of their special effects.
- A successful shot opens an independent injury prompt after the result. A critical adds a suggested injury die, and the base injury modifier uses target armour. Confirm the basic injury outcome to update the target, or choose manual resolution for exceptional keywords (Tough, Deadly, Bloodbath, fire, etc.). Use the raw dice tray and edit markers/status as necessary. A model that starts activation Down stands and uses half movement for the turn. A manual Down/Out status on the active model ends its activation.
- Blood/blessing are capped at six. Spending in a roll is committed only on the actual Roll dice command. In this trust-based prototype either participant may press it; agree who rolls and spends markers first.

## Battlefield
- 36×36 inch map, 1 inch grid. Movement and range are continuous, not grid-locked.
- Wall: opaque, blocks movement. Low cover: short traversable obstacle; blocks low sight rays. Difficult ground: movement across it costs twice the horizontal distance. Platform: raised level; nested platforms make stepped elevations/contour bands. Add rectangles in Battlefield editor.
- Every model has an editable base radius, body height, base elevation, movement, ranged dice, max weapon reach, and armour. Manual place sets elevation to the terrain surface at the clicked point; Edit profile can set an explicit elevation for special situations.
- The LOS engine samples height-aware rays (39 sample points) from a simplified eye position to the target's approximate body. It checks terrain prisms. Partial blockage by eligible terrain near the target suggests Cover. It is not an exact physical-model silhouette or official cover adjudication. Models are not LOS blockers, and window/door/overhang geometry is not supported.
- Shooting suggests long range, cover and elevated modifiers; the editable prompt is the final authority. Target list includes visible and blocked/out-of-range enemies; override by agreement. Shooting into melee and other exceptions require manual adjudication before override. A normal Move/Dash stops near enemy engagement boundaries. Charge, free strikes and retreat are manual.
- Click Move or successful Dash, then a destination. Route move/dash allows intermediate waypoints, with reachable endpoint preview. Movement cost stops at the limit and detectable obstacles. Steps of no more than 1 inch can be traversed, while steeper elevation changes stop movement for manual resolution. Terrain contact/coverage, surface transitions, vertical cost, collision and narrow gaps are approximate. Manual place can override them for climbing, flight, forced movement and other agreed exceptions. The ruler measures horizontal point-to-point distance, while target range incorporates height difference.
- Use the roster for blood/blessing, status and editable stats. Use the battle log for manual rulings, and Next turn to reset activations. Initiative, compulsory actions, morale, wounds from ledges, repeat/action exceptions, terrain danger, and faction rules are not automatically enforced.

## Architecture
- `engine.cjs`: authoritative action state, dice, pending prompts, basic injury review, markers.
- `public/geometry.js`: common geometry for client previews and server enforcement.
- `server.cjs`: synchronized rooms via JSON commands and server-sent events; revision checks prevent duplicate stale actions.
- `public/index.html`: browser interface.
- `engine.test.cjs` and `integration.test.cjs`: test suite.

## Tested and limitations
19 engine tests and 1 actual server synchronization test passed. The browser interface passed JavaScript syntax validation; the workspace did not contain a working Chromium binary, so graphical interaction and rendering could not be tested end-to-end. Please test the modal, dice result and terrain editing in your browser.

This is an original virtual tabletop tool with a subset of common 1.1 mechanics. The maintained rule reference and current community summary consulted:
- https://trench-companion.com/compendium/comprehensive-rules/success-rolls
- https://trench-companion.com/compendium/comprehensive-rules/ranged-attacks
- https://trench-companion.com/compendium/comprehensive-rules/injuries
- https://trench-companion.com/compendium/comprehensive-rules/moving-over-terrain
- https://atrollinthetrenches.com/wp-content/uploads/2026/12/trench-crusade-rule-summary-v1.1-en.pdf

## Recommended next milestones
1. Combat basics: configurable weapon list, charge selection/explicit d6, melee and retreats, tracked action limitations, single/multiple attacks and common weapon tags.
2. User-provided warband JSON import, model abilities visible in a reference panel, named weapon profiles; keep unsupported rule effects manual.
3. Gameplay improvements: role/turn ownership, undo by agreement, save/load/export, map builder with ramps/trenches, automatic routing and stronger LOS test cases.
4. Scenario scoring and private internet hosting, then campaign management after a complete 700D battle is playable.
