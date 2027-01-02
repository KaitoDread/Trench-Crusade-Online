# Trench-Crusade-Online
An attempt to play online Trench Crusade with friends.

## Trench Tabletop v0.17.1 · The High Ground
Unofficial tabletop helper. No official art or rulebook is included.

## Private online play with a friend

One PC hosts the game. Your friend needs a browser and [Tailscale](https://tailscale.com/download), with no game install.

1. Both players install Tailscale and sign in with separate accounts. On the host, [share the host PC](https://tailscale.com/kb/1084/sharing) with your friend and have them accept. Device sharing may expose other services on that PC. Limit access to TCP 3000 using your Tailscale policy or host firewall. Never forward the router port.
2. In Git Bash on the host, from the game directory on main, run `npm run playtest`. This pulls the latest fast-forward update and starts the private server. Use `npm run online` to stay on your installed version. On Windows the game also checks the standard Program Files installation when Tailscale is missing from PATH. If startup fails, check that Tailscale is connected and run `"/c/Program Files/Tailscale/tailscale.exe" ip -4` in Git Bash.
3. Open the printed link yourself. Send the same link and generated login privately to your friend. Each browser asks for username `play` and the session password. Choose opposite sides A and B and check both show Live. Keep the host awake and the terminal open.
4. Use New room and Copy room link for another game. The password covers all rooms. Anyone with access can change sides or use shared mode. Only play with trusted people. HTTP travels inside the encrypted Tailscale connection. Use the printed private IP directly, with no public proxy.
5. If the login prompt never appears, check the accepted device share, Tailscale incoming connections, and the host firewall. From a friend's Windows PC run `Test-NetConnection HOST_IP -Port 3000` in PowerShell while the server runs, replacing `HOST_IP` with the printed Tailscale address. A successful TCP connection confirms reachability. Use the exact printed URL including its room code to join the same match.
6. Between sessions, Ctrl+C ends the server and erases all matches. Run `npm run playtest` again for updates and a fresh invitation. Close old tabs and use a fresh private window if the browser remembers an expired login. Browser drafts are specific to the address and browser profile.

## Project and development documents

- [Design guide](docs/DESIGN.md)
- [PROJECT.md](docs/PROJECT.md) — project scope, setup and code map.
- [Implemented rules](docs/IMPLEMENTED-RULES.md) — current implemented behavior, house rules and manual exceptions.
- [ROADMAP.md](docs/ROADMAP.md) — playtest backlog and proposed development milestones.
- [AGENTS.md](AGENTS.md) — instructions for Codex and other coding sessions.

### Pick a playtest roster

In the Pacific Rim preset, select a target for Gipsy Danger to choose Bursts or Full Auto. Full Auto ends activation on a miss or when shooting finishes. Vanga’s first rolled Out of action becomes No effect. The injury review shows both results.

**Warband library → Catalog builder** opens the Red Brigade and Saint Methodius editor. Choose a faction and variant, then start from a roster or add equipped models individually. Select a row to rename, copy or remove it. Use + and − for quantities. Hover, focus or tap underlined names for profiles and rule summaries. Choose the active gun if carrying alternatives. Extra weapons remain listed for manual play.

Expand **Cost breakdown** to check recruitment, equipment and upgrades. Older catalog drafts are repriced when opened. Armoury restrictions appear as warnings and allow manual play. The room’s deployment budget still applies.

For missing gear, choose **Add a missing item for manual play**, enter a name, category and prices, then **Save & equip**. The item stays in the manual library for this browser and site until site data is cleared. The deployed model carries a copy visible to both players. Use dice and manual status controls for its effects. New model templates remain outside this catalog. The original editor still supports custom profiles.

 **Save draft** stores a local copy by name. Changing the name saves a separate copy. **Export v1** downloads the original library. **Restore v1** accepts that library file and backs up the previous value locally. Use **Back to library** to edit those drafts.

Before the first placement, choose a side and open **Warband library**. Pick **Pacific Rim** (999D), **Blood & Execute** (999D), **Say It With Me** (995D) or **OP · House of Wisdom** (1,000D). Check Deploy as and click **Load into room**. Wait for both selections before placing a model. Either side can use any preset. Edits stay in a browser draft. Picking the original again restores a clean copy without overwriting changes.

OP uses provisional base sizes. Review these before deployment. Select the fresh OP preset to pick up new weapon flags. Existing local drafts stay unchanged. Resolve area attacks and unsupported equipment manually.

### Keywords and special actions

Open **Keyword guide** on a model card during play. On each Alchemist’s first activation, choose an element on the board. Open **Special** to use Medi-Kit or Trample. Eligible targets appear beside the action. Musical Instrument, Artificial Life and Tough apply automatically. Review the dice breakdown before rolling.

In **Warband library → Create a weapon**, set Heavy on ranged weapons, two-handed on melee weapons, and Ignore Armour or an element on either. Add Strong, Negate Heavy, Artificial Life or Mastery of the Elements in the unit editor. Check the [playtest rules](docs/IMPLEMENTED-RULES.md#keyword-resolution-in-v0170) for targeting and exceptions.

### Import a Trench Companion roster

Open **Warband library → Import JSON**. Select a file up to 512 KiB or paste an export with 1–24 models. Preview the models, campaign notes, equipment, unknown IDs and conflicts. Exported costs and effective stats take precedence over catalog calculations. Enter missing dimensions and required stats. For unsupported weapons, leave the optional profile blank to use manual dice, or enter ranged distance and shots or a melee injury modifier. One gun and up to two melee profiles can be active. Resolve additional weapons and unsupported abilities manually.

**Add to library** saves a separate snapshot in this browser. Use **Review imported profiles** to revise completion fields. Import an updated file to change names, loadouts or the roster. Select the desired draft and side, then **Load into room** before the first placement. Loading replaces only that side’s reserve. The existing room command limit is 65,536 characters including the selected roster and completion fields.

The original export stays in local storage and is included in library backups. Loading sends roster fields, equipment and campaign records to the room, where other players can inspect them. Top-level account fields and the warband URL stay local. Review the source before sharing. No third-party connection is needed.

### Build a warband before deployment

Select A or B and open **Warband library**. Pick a sample profile and **Edit as new unit**, or start with **New unit**. Choose weapons and skills, check the total cost including kit and adjust armour manually. Use **Save unit** for each model. **Create a weapon** saves a reusable local profile. Save the unit again to equip it. Existing drafts remain available in the same browser profile on the same host address.

Both players should **Load into room** before anyone confirms a placement. The load replaces only your chosen reserve. You can bring more options than the cap and select an affordable subset at deployment. Verify faction restrictions and equipment legality together. Optional roll modifiers are for agreed playtests. No third-party account or API is required.

### Playing v0.17.1

After updating, restart the Node server and hard-refresh any older tabs once. Check for **Live · v0.17.1** and **48″ × 36″** during deployment. On later server restarts the app reloads a reconnected tab with the same room link. Rooms are held in memory and restart empty.

### Camera controls

Select **Horizontal** or **Vertical** for two fixed 3D views at right angles. Tap **Q** or **E** for an animated 90° turn. Reduced motion makes turns immediate. Scroll the wheel over the map to zoom toward the pointer. When zoomed in, left-drag empty map space to pan. The +, − and Fit buttons remain available. **Top down** immediately exits 3D. Cameras are local. Cyan outlines update during turns. Camera controls preserve measurements, model positions and gameplay LOS.

Ledge and Free Strike choices appear in a compact bar over the board. At ordinary ledges with 6″ left in Move or Dash, choose **Safe descent · 6″** to avoid a roll. A small shift of up to 0.35″ to fit the lower terrain is included. Longer approaches and detours around models still consume movement.

### Miniatures

Select a model in the roster or on the field to see its illustration. Horizontal and Vertical show upright SVG figures. Top down retains the ID discs for precise placement. The 16 default models use original drawings with equipment, armour, facing and insignia variations. Check Battlekit for the full loadout. Custom models reuse the closest available kit shapes.

Historical visual references include a [Brodie helmet](https://commons.wikimedia.org/wiki/File:World_War_I_British_Mark_1_Brodie_Combat_Helmet.jpg) and a [Western Front uniform photograph](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_183-R05148,_Westfront,_deutscher_Soldat_crop.jpg). The game loads all art locally.

### The High Ground

1. Deploy in opposite 10″ strips with 28″ between them. The Crown sits at (24, 18). All five 5″ square objectives stand 3″ high. Two redoubts flank the Crown. Both deployment zones contain two faction-neutral raised ruins and two 1″ ammunition crates. Deploy on clear ground or on a ruin with room for the entire base. All raised pieces use standard climbs. Only numbered objectives score. Grave markers and duckboards are decorative. A 1″ crate can give cover to a 25 mm base when it obscures the target. Wider bases need wider cover. Two cross-board lanes run at y=14″ and y=22″. L-shaped sandbag lines screen the north and south approaches. You can walk across sandbags. Switch to Five Heights before deployment for the square field.
2. After deployment, lock one priority per side. Pass the screen privately in hotseat. The server keeps the choices out of the shared board until the fifth turn ends. Undo after reveal cannot make players forget a choice.
3. Read the live control estimate beside the VP total. Following [Controlling Objectives](https://trench-companion.com/compendium/scenarios/the-high-ground), count models on or within 1″ of the entire platform, including Down models. Occupation beats proximity, then higher elevation wins, then head count. Equal counts at equal height score nothing.
4. End the last activation and select **Score turn** once both players finish. Each controlled platform adds 2 VP. A diving melee kill adds 1 VP immediately. Open **Objectives & scoring** to review ownership, earlier turns, deeds and manual corrections.
5. Check deeds before scoring turn five. Each eligible deed adds 1 VP at game end. Campaign victory gives none. Both priorities are revealed and each awards 3 VP to its holder, even if both picks coincide. Equal totals draw. Elimination or declared flight ends play immediately.

Use the deed checkboxes for falls and exceptions. The helper tracks visits on completed placements and qualifying combat outcomes. Agree on morale and special deployment exceptions manually. Use **Declare fled** after resolving morale. The normal deployment interface enforces the two strips.

### Movement house rules on both maps

- **Move → Disengage** allows a sideways exit through your starting opponents’ 1″ zones. Avoid their bases and new enemies’ zones. End more than 1″ from every enemy. The preview can bend around a touching base. Free Strikes still resolve before the final placement.
- Drag across an edge during **Move, Dash or Disengage**. Stop there, spend 6″ safely, or attempt a 3″ Climb in either direction. A failed Climb leaves you on the starting side and ends activation. A downward Jump costs 0″ vertically and risks landing Down. A straight approach within 0.35″ counts as contact. Free Strikes resolve before the Disengage crossing decision. Down or Out cancels the exit.
- Five Heights uses a 48″ × 48″ board with five 8″ × 10″ × 3″ platforms. The Crown occupies x=20–28, y=19–29. Outer platforms occupy x=6–14 or 34–42 and y=3–13 or 35–45. The platforms leave 6″ corridors along both axes. The 6″ deployment strips stay clear, with 36″ between their front lines.

- When an uphill or downhill charge reaches melee, confirm a landing before fighting. The gold ring marks the suggested base position. Click a green dot or any legal point on the target’s level to change it. Measure the 1″ gap between base edges. The full base must fit without overlap or engaging another enemy, with no blocking wall or platform between the combatants.
- Charge distance determines whether you reach melee. Once there, choosing a spot within the target’s legal 1″ zone costs no extra distance. A failed dive still needs a landing and leaves the charger Down with activation ended. Undo covers the roll, crossing and placement together.

- In either 3D view, a cyan outline marks a model seen through raised terrain. Select it to see the obstacle and elevation in its profile. In a crowd, short IDs replace full names on the board. Camera overlap has no effect on LOS.
- Drag onto a platform to preview the position and LOS after a successful climb. The blue 6″ marker shows the safe finish if it differs. Choose the 3″ check or pay 6″ if available. A failed check stops at the foot of the wall and ends activation.
- To slide along the wall before climbing, choose Waypoints. Click the approach point beside the wall, then Shift-click the destination on top and confirm. With 6″ available, sliding 3″ and climbing 3″ leaves no further travel on top.
- Drag the selected active model to measure straight-line distance, movement cost and live LOS. Release to complete an exact legal same-level Move or Dash. Hold Shift on release to review, or press Escape to cancel. A short, blocked or snapped route still offers a preview. Disengage and ledges retain their decisions.
- Drop onto a same-level enemy during an unused Move to see the charge route and minimum roll. Choose **Declare charge** to proceed or **Try again** to cancel. The distance die and Fight are separate.
- Live LOS shows range and cover from the preview. Green means visible in range, gold indicates cover in range, blue indicates visible beyond range, and red indicates blocked. Dashed red lines show newly lost LOS. This is a sight check. Other action and target restrictions still apply.
- The weapon editor links to the [Battlekit glossary](https://trench-companion.com/compendium/battlekit) for reference.
- Click beyond an edge during Move or Dash. A risky jump costs 0″ vertically. Failure lands the model Down below and ends activation. A risky climb costs 3″, or pay 6″ without rolling. A clear landing may require extra travel along the edge. Spend any remaining distance or stop, then charge if Move is still available.
- Automatic Pistol allows two shots. Resolve each separately. Choose the same target or another within 6″ of every earlier target, or stop shooting. Sacrificial Blade adds 2 to the injury result.
- Open Warband library to build or duplicate a roster, save a weapon and equip it, or copy a selected model. Save each unit before switching. Load a side before the first placement. Saved rosters live in this browser on this site. Only loaded units are shared with the room.
- Each custom model supports one ranged weapon and two melee weapons. Enter the total cost including kit and set shots per Shoot for Automatic weapons. The editor does not enforce faction legality or automate arbitrary abilities.

Both players open the same room link. Choose A (Pacific Rim, left) and B (Blood & Execute, right) or use Shared for hotseat. A starts. Drag an unplaced roster entry into your shaded strip, or select it and click there. Drag the gold base again to adjust it. Clear or Escape discards the preview. Only **Confirm placement** sends it to the other player. Click the front line to place the base flush against it. Occupied front positions slide to the nearest open space on the line. Clicks up to one base radius past the line also snap back inside. Alternate until neither side can afford another model or both have finished. Finish deployment leaves the rest off the board. Undo works during setup.

The default cap is 1,000 ducats per side. The supplied lists total 1,000 and 995. A can choose a 700-ducat cap before placing anything. Only cost is checked, so agree on roster legality. Use ?room=sandbox-practice for the previous sandbox.

On Five Heights, five raised objectives are 3 inches high. Sandbags can be crossed without penalty. Agree on control and scoring manually. Move and Dash include travel toward the ledge, the climb and movement on top. Spend any remaining movement after landing or choose Stop here. The remaining distance stays part of the same Move or Dash for Undo. A gap of up to 0.25 inches at the start counts as touching for ascent. Aim inside the block to climb. Click alongside it to skirt the edge. Under Move or after passing Dash, choose a reachable edge and click Jump down to open the risky check immediately. The nearest clear edge is selected by default. On success only the approach costs movement. Pick a fresh destination after landing or stop there. Routes support one crossing per movement with full-base landings. Safe ascent and descent cost 6 inches. Approach the edge first if needed. Risky ascent costs 3 on success, otherwise stop below and end activation. Jump down costs zero on success, otherwise land Down and end activation. Horizontal travel still counts. The opponent can spend blood before each check. B gets one extra Dash die automatically.

See the [catalog guide](data/README.md) for the supplied profiles. The 40 mm heavy infantry model is 50 mm tall. Models on 25 mm bases are 36 mm tall. Models on 32 mm bases are 40 mm tall. Both Anchorites on 60 mm bases are 100 mm tall. Weapon reach remains approximate. Use Special for named checks. Healing and standing effects are automated. Apply forced movement and exceptional weapon effects manually.

## Playing the board
Select Horizontal or Vertical for a raised view. Top down is the measurement reference. On Five Heights the five 8 × 10 × 3 inch blocks have solid edges. A sight ray from the upper body determines visibility over an edge. Low cover must intervene and obscure the nearby target. Use Move → Waypoints to turn corners. Click to replace the preview, Shift-click or use Add point to extend it, then confirm. Reset clears the route. Dash has the same tools. Friendly bases allow transit but cannot be landing positions. Local detours spend distance around enemy bubbles. Tight formations may need extra waypoints.

On Five Heights, use the VP summary to award objective, priority and diving points by agreement. Check each deed once per side to add a point automatically, except for campaign victory. The taller-objective deed requires different heights, so is unavailable on the Five Heights board.

## Close combat
Activate a model and open Move to select a Charge target. On either map choose a safe or risky climb for elevated targets. Roll one distance die when prompted. Movement plus the roll is capped at 12 inches. A visible, unscreened charge target is offered if a six can reach the 1-inch melee zone. Each route shows its minimum die result. A lower roll advances as far as possible. Move and Charge share an action slot. Dash remains separate. An unsuccessful charge uses that slot but does not end activation.

Choose Fight separately for a visible enemy within 1 inch. A model starting in melee can Fight immediately. Each weapon button names the target above it. An available second weapon can attack with an off-hand penalty. Resolve blood, the hit and the injury with the shared prompts. Undo treats the charge and each attack as separate decisions.

Under the diving house rule a target touching the wall allows a normal downward charge. Otherwise a reachable dive ends in melee with +1 melee die for this activation on success or Down on failure. Use Move → Disengage for a withdrawal. Green marks suggest short exits. Drag or click any legal distance, ending strictly more than 1 inch from all enemies. Confirm to spend Move and start reactions. Eligible enemies choose one weapon or pass in sequence. A Down result cancels withdrawal. Undo groups the reactions and move.

Ground charges can bend around a raised corner when a straight path would clip the platform. The detour uses charge distance. Complex routes may still require manual adjudication. Resolve complex detours, pistol substitutions, extra Cleave hits and other exceptional weapon rules manually. The faint circle marks the measured base, while the smaller filled token identifies the model.

## Run
Requires Node.js 18+ and no npm dependencies. Clone the repository once, open a terminal in it, and run:

```sh
npm start
```

Open http://localhost:3000/?room=demo . Two tabs at that address share state. Use New room to create a separate room. On a trusted LAN, friends can use the host computer's LAN address rather than localhost if a firewall permits TCP port 3000. Keep this unauthenticated LAN mode off the public internet. For updates, stop the server, use `git pull`, and start again. Run `npm test` to execute the full automated test suite.

## First match

Leave **Guide on** beside Play as for contextual tips. The guide follows deployment, secret priority selection, activation and handoff. During shooting, expand **Unavailable targets** for agreed overrides. Open **Advanced** for manual rolls, marker corrections, placement and profile editing. Turning off the guide keeps Advanced collapsed by default. The preference stays in this browser.

## Activation and dice

In battle, press **Tab** or click **Warbands** to compare both sides. Click a row to select or inspect a model, then **Activate** to start its activation. You can also select and activate on the battlefield. Use **↑/↓** and **Enter** for keyboard selection. **Tab** or **Esc** closes the overview.

Gold marks the active model. Grey rows are spent but still inspectable. Remaining counts include unused Down models and exclude current and spent activations. Out models disappear from the map and overview. Range shows the longest equipped weapon, without movement or target checks.

On desktop, drag either divider to resize a sidebar. Double-click to reset it. With the divider focused, use the arrow keys to adjust, Home or End for the limits, and Enter to reset. Widths stay local to the current tab. Expand **Shared dice tray** or **Battle log** as needed. Closing the tray keeps the current modifier visible when nonzero.

The Hero Profile shows the selected model’s stats, markers and traits. Hover, focus or tap a passive icon or keyword for its glossary entry. Open **Move**, **Shoot**, **Fight** or **Special** for detailed choices. Grey tabs explain limits and still let you review options. Matching weapons have separate entries. Choose the specific copy under Shoot or Fight.

On desktop screens wider than 900 pixels, choose **Hotbar** to move the Hero Profile below the map. **Restore** brings back the right panel. This browser remembers your layout. Hide the hero to clear space, then select a model to show it again. The bottom toolbar stays available in both layouts.

**End activation** sits below equipment and Advanced. The shared dice tray, battle log and battlefield editor each have their own menu. Expand **Models** or **Terrain** inside the editor.

Blue numbers on the left show Blessing. Red numbers on the right show Blood. Zero counts are hidden.

For a custom ability, activate the model, choose **Success action** or **Risky action**, and name it. Resolve marker spending and roll, then apply agreed effects using Manual place, the marker buttons or the status selector. A failed Risky action ends activation. For independent events, enter an optional name in **Shared dice tray** and choose **Success check** or **Raw dice**. Both players see the result in the log.

Choose Warband A or Warband B in the header. The separate Shared / hotseat option can act for either side so one person can test the workflow. Roles are a coordination convenience, not authenticated identities; opponents must agree on them. In particular each player can still switch roles and adjust manual game state. Alternate activations by agreement.

1. Select and activate a model. Choose Dash, Shoot, a normal Success action, or a Risky action. If the acting model has blood, the opposing side gets its own decision to spend zero through all available blood. The server commits that amount, then the owner gets the roll prompt with the penalty locked. With no blood, this decision is skipped. The acting side can still spend its own blessing before rolling.
2. Both seats see the shared dice prompt. The observer sees the initial preview while the roller edits local settings. Roll dice publishes the final dice and result to both displays. A failed risky action finishes activation; ordinary failure does not. Successful Dash unlocks movement. Raw dice and independent success checks in the dice tray are not attached to a model; use Success action/Risky action for marker-aware checks.
3. A successful shot transitions automatically into injury spending after a brief result animation. A critical hit suggests one extra injury die. The attacker chooses regular blood spending or Bloodbath (6 markers normally, 3 against a Down target; extra remaining markers may boost injury dice), adjusts injury dice/total modifiers and can select Deadly. If the defender has blessing, they decide whether to reduce injury dice before the attacker rolls. The roll remains an explicit player click.
4. The server applies ordinary injury effects immediately. Both seats see the injury result until the roller clicks Close or clicks outside the card. Refreshing restores an open result. The other seat can review the last roll again from the log without interrupting play. The profile has a Tough switch and usage flag; the first otherwise-Out result becomes Down. Unsupported effects such as ledge falls, special Bloodbath discounts, Golem, special armour interactions and multiple hits require manual adjudication. Use Resolve special injury manually or edit state by agreement. The result and expenditures remain in the battle log. Markers are limited to six.
5. Undo: each action (including its marker decisions, rolls and any follow-up injury or Dash movement) has one checkpoint. In A/B mode one player requests a takeback and the other accepts or declines. Shared mode confirms locally. A successful undo restores positions, markers, status, action allowances, Tough usage, and previous rolls, with a new revision preventing stale commands. Up to 100 action checkpoints are retained in memory; no persistence or secure role enforcement yet. Undo may be requested from a pending dice prompt.

## Battlefield
- High Ground is 48″ × 36″ and Five Heights is 48″ × 48″. Both use a 1″ grid and continuous measurements.
- Wall: opaque, blocks movement. Low cover: short traversable obstacle; blocks low sight rays. Difficult ground: movement across it costs twice the horizontal distance. Platform: raised level; nested platforms make stepped elevations/contour bands. Add rectangles in Battlefield editor.
- Every model has an editable base radius, body height, movement, ranged dice, max weapon reach, and armour. Choose **Manual place** and drag the selected base or click a destination. Hold Shift to review. Elevation follows the supporting surface. The base must clear other models, walls, low cover and platform edges.
- The LOS engine samples height-aware rays (39 sample points) from a simplified eye position to the target's approximate body. It checks terrain prisms. Partial blockage by eligible terrain near the target suggests Cover. It is not an exact physical-model silhouette or official cover adjudication. Models are not LOS blockers, and window/door/overhang geometry is not supported.
- Shooting suggests long range, cover and elevated modifiers; the editable prompt is the final authority. Target list includes visible and blocked/out-of-range enemies; override by agreement. Shooting into melee and other exceptions require manual adjudication before override. A normal Move/Dash stops near enemy engagement boundaries. Charge, free strikes and retreat have supported automatic workflows; complex routes and exceptional rules remain manual.
- Choose Move or a successful Dash, then click a destination and confirm. Route move/dash allows intermediate waypoints, with reachable endpoint preview. Movement cost stops at the limit and detectable obstacles. See Five Heights above for ledge movement.
- Use the selected profile for Blood, Blessing, status and editable stats. Use the battle log for manual rulings, and Next turn to reset activations. Initiative, compulsory actions, morale, wounds from ledges, repeat/action exceptions, terrain danger, and faction rules are not automatically enforced.

## Architecture
- `src/engine.cjs`: authoritative action state, dice, pending decisions, automatic basic injury outcomes, markers.
- `public/geometry.js`: common geometry for client previews and server enforcement.
- `src/room.cjs`: grouped action checkpoints and agreed takebacks.
- `server.cjs`: synchronized rooms via JSON commands and server-sent events; revision checks prevent duplicate stale actions.
- `public/index.html`: browser interface.
- `src/ridge.cjs` and `src/high-ground.cjs`: map, deployment and scenario scoring.
- `tests/engine.test.cjs`, `tests/integration.test.cjs`, `tests/preview.test.cjs` and `tests/high-ground.test.cjs`: test suite.

## Tested and limitations
Run the included engine, HTTP/SSE, simulated interface and scenario tests; they exercise movement, dice, marker decisions, automatic injury, grouped undo and shared synchronization. The graphic interface still needs a real-browser playtest. This is an original tabletop aid informed by the user-supplied version 1.1 rules; the rulebook itself is not distributed here. The model and weapon editor only supports a narrow subset of effects. No authentication, saved games or comprehensive rules enforcement yet.

## Recommended next milestones

See [ROADMAP.md](docs/ROADMAP.md) for the current playtest checklist, proposed warband library and combat improvements, multiplayer/persistence, and later campaign plans.

### Battlefield layout

The top strip shows victory points and the turn. On High Ground the control estimate is the potential gain for the current turn. Open Objectives & scoring for the breakdown. Escape closes it.

The bottom toolbar groups camera views, zoom, ruler, undo and Fullscreen. Select **Ruler** and drag to measure horizontal distance live. Release to keep the reading, then click to start a new measurement. Two clicks also work. While measuring, dragging over a model or empty ground moves only the ruler. **Cancel** restores normal dragging and panning. Escape during a drag restores the previous reading. Fullscreen appears when the browser allows it. Press Escape or Exit fullscreen to leave. During battle, open Room & settings below the action panel to change seats or copy the room link.

Deployment starts top-down. On desktop, battle opens in an elevated Horizontal view unless you chose a camera or zoom during setup. Wide adjusts the viewing angle as you resize the profile or window. Use Top down for exact overhead planning. Wide uses available width during battle and can crop up to 2.9″ from each empty outer rank on the top-down map. It reduces magnification to accommodate models near the edge. Choose Fit before planning a move into the margins, or scroll the view. Fit and manual zoom override Wide until you select Wide again. Camera and zoom are local to each player.

Open Shoot or Special for targets or abilities above the battlekit. Longer lists scroll independently so the other controls stay within reach.

### Fit and browser checks

On narrow screens the controls sit below the battlefield. Tap Fit or the zoom percentage to reset magnification and bring the whole field back into view.

Run `npm test` for the Node suite. For optional browser checks, install Python Playwright with `python -m pip install playwright` and Chromium with `python -m playwright install chromium`, then run `python tests/browser_smoke.py` from the repository root. The script uses Chromium on PATH if available and starts a temporary Node server on an unused port. It checks deployment, priorities, five scoring turns, reveal and Undo in hotseat and two seats, plus Fit across five viewport sizes, an occluded model, a drag onto an objective and Undo.
