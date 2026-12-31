# Implemented rules and adjudication

Status as of v0.17.1. This is a guide to the application's current behavior, including the user's chosen house rules. It is not a replacement for an official rulebook or a claim of complete rules compliance.

## Sources and scope

The project uses the user's supplied version 1.1 reference privately. Relevant comparison sources are the [scenario page](https://trench-companion.com/compendium/scenarios/the-high-ground) and [battlekit reference](https://trench-companion.com/compendium/battlekit). Check the user's materials or current primary sources when working on a specific rule. Do not assume that an existing prototype value is canonical. Do not copy a rulebook or a full proprietary unit/weapon catalogue into the public repository.

**Automatic** means the existing code handles the ordinary case. **Partial** means simplified behavior or manual exceptions remain. **Manual** means the players adjudicate it with existing controls.

## Setup, models and turns

Guide mode explains ordinary play and groups manual exceptions. It never selects an action, spends markers, assigns initiative or changes scoring.

| Feature | Status | Current implementation |
| --- | --- | --- |
| Alternating deployment | Automatic | A deploys first. Only Confirm placement submits the local preview and passes deployment. Validated base footprints must fit in the assigned deployment zone. Near-front-line clicks snap inside; occupied front ranks slide sideways to the nearest available position. Deployment on a platform requires full support inside the zone. Preview and server derive elevation from the surface. |
| Recruitment cap | Partial | 1,000D by default; optional 700D before any placement. Costs are checked; faction composition and kit legality are manual. |
| Unit profiles | Partial | Each model instance carries its own cost, movement, dice, armour, base dimensions, kit and abilities. Inspect kit on selection. Custom profiles can be loaded before the first deployment. |
| Secret objective choice | Automatic | In the default scenario, both seats lock a priority after deployment before activating models. Public state exposes lock flags only until the final turn. Hotseat requires passing the screen privately. |
| Activation | Partial | One active model at a time; spent actions and activated flags prevent ordinary repetition; end activation explicitly. Actual initiative and activation order between the two sides are agreed manually. |
| Turn advancement | Partial | End the active model before advancing the turn. Players decide when all required activations have finished. Ordinary action flags and half-movement state reset with the next turn. |
| Down and Out | Partial | Down models lie across their base with a base-sized click target and reduced sight height; activating one stands it up with half movement for that turn. Out models cannot act and are ignored by occupancy and scoring checks. |

Standee shapes and equipment illustrations are visual aids. The measured base and profile height determine movement and sight. Sample heights are 40 mm for 32 mm bases and 100 mm for the two 60 mm Anchorites. The 25 mm models remain 36 mm tall. Neither roster currently uses a 50 mm base. A 50 mm sample would use 70 mm. Custom profiles retain their own heights.

## Dice and injury

The authoritative roll happens on the server only when the relevant player presses Roll. The prototype uses a two-kept-dice success pool with signed extra dice (keep the high or low faces according to the net modifier). Its usual success threshold is 7, with critical success starting at 12.

1. Declare an action. If the acting model has Blood, the other side chooses how many to spend as a penalty before the owner rolls.
2. The acting side may choose Blessing to modify a success roll. Click Roll to commit the random result. The interface shows dice and the retained faces.
3. Failed risky actions end the activation. An ordinary miss/failure does not automatically end it.
4. An eligible successful attack opens injury spending. The attacker chooses ordinary Blood spending or Bloodbath when affordable, with editable dice/total modifiers and the supported Deadly option. The defender may spend available Blessing before the injury roll.
5. A separate explicit roll resolves the injury. Ordinary injury, Blood and status changes apply automatically; Tough can convert the first otherwise-Out result to Down. More complicated effects can be resolved manually with agreed edits.

Blue numbers indicate Blessing and red numbers indicate Blood. Independent tray rolls can be named and do not spend markers. Marker pools are bounded at six. Current Bloodbath costs are six against Ready or three against Down. Keep the staged reservation, validation and refund behavior intact when modifying the workflow. Raw dice and detached success rolls are available for manual effects; use the model-specific normal/risky buttons for marker-aware actions.

## Movement, terrain and sight

| Feature | Status | Current implementation |
| --- | --- | --- |
| Move | Automatic / partial routing | A drag or confirmed waypoint path uses the model's remaining allowance and stops at the furthest reachable legal point if needed. Choosing a nearer spot does not force full movement. |
| Dash | Automatic | A successful risky check enables a separate movement allowance. Say It With Me has +1 die on Dash on either seat; custom models have a configurable Dash bonus. Move stays available. |
| Waypoints | Automatic | New click replaces a destination; Shift-click appends a point. Cancel/reset or retry without committing. Complex routes may need explicit waypoints. |
| Manual place | Automatic validation | Drag the selected base or click to correct its location without spending movement. Shift opens a review. A nearby legal tangent on the same surface can snap within 0.35″. The server checks the submitted footprint, board limits and elevation. |
| Friendly models | Automatic | Transit through friendly bases is permitted; final overlap is rejected. |
| Enemy engagement | Partial | Ordinary Move or Dash avoids the enemy 1-inch zone; detours consume distance. No general exhaustive pathfinding guarantee. Disengage and Charge use their own entry/exit rules. |
| Sandbags/cover | Partial | Low obstacles permit transit. A base cannot finish on a sandbag or crate. Blocking terrain must intervene in the attack line and obscure the nearby target for suggested cover; mere contact is insufficient. |
| Walls and elevation | Partial | Raised rectangles have a discrete surface height. The engine checks blocked rays near edges, supported bases and terrain prisms. Difficult ground costs double horizontal travel. |
| LOS and range | Partial | Use base-edge distance with elevation and simplified body/eye samples. Suggested cover, elevation and range modifiers are shown. Models do not block sight rays; complex silhouettes, doors, windows and overhangs are unsupported. |
| Drag preview | Automatic | Update projected position, used/remaining movement, candidate target range, LOS and cover without modifying room state. Release a clear same-level Move or Dash to commit. Shift retains the preview. Shortened routes require confirmation. |
| Fixed 3D views | Visual | Each camera shows a projection of the same state as top-down view. Cyan outline and selected profile attribution indicate a model displayed through foreground terrain. Camera overlap alone cannot change LOS or actual altitude. |

### Shared ledge house rules

Both maps use these house rules for Move, Dash and Disengage. Stop at the edge or choose an affordable crossing. Prices apply per ledge, even though every raised surface stands 3″ high. Charge keeps its separate rules.

- Safe ascent costs 6 inches; a successful risky climb costs 3 inches. A failed climb leaves the model at the approach below the ledge and ends activation.
- Safe descent costs 6 inches. A downward Climb check costs 3 inches on success and leaves the model above the edge with activation ended on failure. A successful risky jump down costs 0 inches vertically; failure places the model Down on the lower level and ends activation.
- Horizontal approach and travel after landing consume the remaining budget. An initial gap of up to 0.35″ counts as contact on a direct approach. On Move or Dash descent, an otherwise clear base that overhangs the landing may align sideways by up to 0.35″ without extra cost. Occupied landing detours remain priced. Near misses snap toward a supported edge or tangent corner.
- Move and Dash can both reach a ledge, offer an affordable crossing choice, and spend remaining distance afterward. They can also preview a proposed endpoint on top before committing to a climb. Avoid triggering climbs when the route merely skirts the wall.
- One movement sequence, including the crossing, risk roll and continued movement, is grouped for Undo. Tight landing spaces may require a different destination.

## Playtest presets

Pacific Rim (703595, 7 models, 997D) and Blood then Executed (707674, 11 models, 968D) use final equipped values. Say It With Me retains its Dash bonus on either seat. A 700D cap limits placement without pruning reserves. The War Prophet’s SMG-mounted bayonet occupies no recruitment hand. The legacy attack UI still uses a primary gun and up to two melee choices. Resolve secondary ranged kit and Gunslinger manually. OP uses the player-supplied House of Wisdom list and displayed Companion 1.1 profile statistics. Provisional base and height pairs in mm are 32/40 for the Alchemists and Fāris, 60/100 for the Brazen Bull and 50/70 for the Homunculi. Confirm before placement.

The Halberd-Gun occupies both slots to offer shooting and melee with the same item. The Flame Cannon's 12″ range is a measuring aid. Resolve its area attack manually. Existing Tough, Assault and pistol shot support apply. Adjudicate weapon-specific bonus injury dice, area attacks and other unsupported rules manually. Both Homunculi list their five choices under Reference. Use the supplied final stats without reapplying upgrades.

## Catalog protections and shooting

Both maps use these rules for the matching catalog models and equipment. Legacy or edited loadouts without catalog bindings still require manual resolution. A display name alone never enables either effect.

- Memento Mori changes the first rolled Out of action injury on the War Prophet to No effect for that battle. Keep the raw result for review. Apply no ordinary injury Blood, status change, kill or scoring for that outcome. Resolve independent elements such as Fire normally. Manual injury and status edits do not spend protection. Tough cannot be added alongside it.
- Select a target with Gipsy Danger, then choose Bursts (up to three normal shots) or Full Auto (up to five Risky shots with Reload). Each shot has its own marker decisions, explicit roll and injury sequence. Subsequent targets must be within 6″ of all earlier targets. Stop shooting to finish early. A failed Risky shot ends activation immediately. Reload ends activation on stopping or after resolving the last hit, including a manual injury handoff.
- Cancelling an unrolled first shot refunds reservations and allows a fresh mode choice. Cancelling a follow-up keeps the committed shots and mode. Undo groups the volley. Modes do not change saved weapon profiles.

## Keyword resolution in v0.17.0

The [Companion keyword reference](https://trench-companion.com/compendium/comprehensive-rules/keyword) informs the elemental damage timing, Tough, Strong and Ignore Armour. The following playtest rulings take priority. All distances use base edges and elevation.

- Artificial Life contributes −1 injury die, independent of armour, including on a Bloodbath. Tough converts the first Out injury to Down and is consumed for the rest of the game. Manual changes to status do not simulate injury rolls.
- Strong grants Negate Heavy and lets one two-handed melee weapon occupy one hand. The builder validates the two melee slots together. Shield, faction and other equipment limits remain manual.
- Heavy ranged weapons cannot be fired after Move or Dash, even with targeting override. A shot, including a miss, blocks those actions for the rest of the activation. This house rule leaves Charge and Retreat unchanged. Other restrictions in the reference, including equipment limits, remain manual.
- Each model with Mastery of the Elements and a ranged profile chooses Fire, Gas or Shrapnel once at first activation. Each distinct element adds one Blood after an automatic injury roll, even on No effect, up to the cap. Matching Negate cancels that element. Combat Helmets negate Shrapnel. Resolve the extra Blood manually when choosing manual injury.
- Trample is a separate once-per-activation action against a Down enemy within 1″. A normal success opens a separate melee attack roll. A hit ignores armour and retains the Down melee die bonus and Artificial Life. Both checks allow normal marker decisions. Failure does not end activation. Undo groups the sequence.
- A Musical Instrument grants +1D to Dash for every model within 4″, including enemies and the bearer. Overlapping auras do not stack. Out models do not provide an aura.
- Medi-Kit is a once-per-activation risky action for self or a friendly model with Blood within 1″. Any success removes one Blood. Failure ends activation.

## Imported profiles

Use the exported model totals and signed stats. Convert armour to its magnitude. TOUGH sets Tough. Do not reapply modifiers from upgrades or injuries. Glory is informational and the ducat cap still governs deployment. Resolve keywords, campaign notes, extra weapons and equipment abilities manually unless explicitly automated elsewhere. The 32 mm base and 40 mm height defaults require review.

## Custom profiles

Templates copy the sample kit, total ducats, armour, abilities and Dash setting. Costs, armour and faction restrictions need manual review after edits. Free-text gear is descriptive. The editor supports one ranged weapon and two melee slots. Selecting Agile adds one die to Dash, Climb, Jump and Dive. Tough and Dash +1 remain separate toggles.

Custom weapon hit adjustments (−3 to +3 dice) apply once on each shot or the selected melee attack, including a free strike. Injury adjustments remain separate. A ranged weapon flagged Risky always makes its shot risky, including overrides. Failure ends activation.

An optional agreed +1 die applies only to one equipped Special action. Laying On Hands removes Blood and Enforced Orthodoxy stands eligible allies on success. Puppet Master and Loudspeakers stage rolls and leave movement manual. Other names are notes. These editable modifiers are playtest options, with no new official profile values assumed.

## Combat

| Feature | Status | Current implementation |
| --- | --- | --- |
| Charge | Automatic / partial routing | Requires unused Move and a visible, reachable target. Candidate list uses the maximum charge roll and checks a route. Ground charges can use a measured corner bend to avoid climbing a platform. LOS and enemy engagement checks still apply. Roll one distance die explicitly. A short roll advances toward the target without entering an illegal melee position. |
| Elevated charge | Partial | Supported routes allow climbing, descending and the configured diving check. A successful dive gives an extra melee die this activation; failure lands Down in melee and ends activation. On successful vertical reach, choose a clear landing on the target's level within melee distance. |
| Crowded same-level charge | Partial routing | Approach the declared target’s 1″ boundary in a straight line. If occupied, try nearby clear entry points on either side. Follow the boundary toward open base contact, paying for the approach, arc and inward movement. A legal stop within 1″ counts even without contact. Other enemies’ engagement zones remain excluded. The planner samples at 0.025″ intervals and can miss narrow gaps or routes requiring multiple bends. |
| Fight | Automatic | Separate from Charge; choose legal enemy and melee weapon. A supported second weapon uses an off-hand penalty. Defended-obstacle suggestion requires intervening terrain. |
| Disengage | Automatic / partial routing | Spends Move; can choose a short exit beyond 1 inch of every enemy. Exit paths may cross starting opponents' engagement zones without crossing bases or new enemies' zones. Opponents get sequential Free Strike or pass decisions; Down/Out prevents the movement. Free Strikes resolve before the crossing decision. Stopping short spends the action and can leave the model engaged. |
| Shoot | Partial | Suggest legal targets and ordinary long-range, elevation, cover and Down modifiers. Editable prompt and agreed override remain for exceptions. |
| Automatic weapons | Partial | Supported profiles may make multiple shots, with a restricted target group. Resolve one shot and its injury at a time; the player can stop voluntarily without requiring an override. |
| Equipment and abilities | Partial | Current profile fields cover range, shots, Assault, injury total bonus, Tough and a few named checks. The sample sacrificial blade has a +2 injury total modifier. The ability interface supports a small subset of direct effects. Other effects use manual checks, notes or edits. |

Known manual cases include point-blank substitutions, extra Cleave hits, unusual armour interactions, special Bloodbath discounts, forced movement, area attacks, terrain damage, fall injury, special faction effects and exceptions to action/weapon limits. The app is still a rules-assisted tabletop.

## Scenario scoring as implemented

High Ground house layout (v0.15.14)
- 48″ × 36″ board, 10″ deployment strips, five numbered 3″ objectives and two redoubts and four faction-neutral deployment ruins, all 3″ high. Only numbered pieces score. Independent pieces leave at least 3″ of clearance. Low sandbags and 1″ crates are traversable and only grant cover when they obscure a nearby target. The entire marked piece is the objective. Objectives cannot be removed normally.
- Control estimate counts non-Out models occupying or within 1 inch of a piece, including Down models. Occupation takes precedence over proximity, higher occupied elevation takes precedence, then compare model counts. Ties earn neither side points. This is the current interpretation used by the geometry code.
- End-of-turn score: +2 VP per owned objective. Each qualifying diving melee elimination adds +1 immediately.
- Score after five turns: +1 per eligible recorded deed and +3 for each selected priority held at the end. Two coincident priorities can award six to the same holder. Campaign victory itself adds no VP.
- Owner markers and projected VP are visible throughout play. Actual accumulated VP changes on scoring the turn or other qualifying events. Elimination or agreed declaration of flight ends play immediately. A tied normal final total is a draw.
- Deed checkboxes let players record exceptional outcomes; qualifying combat and completed-placement visits have automatic tracking. The visit tracker does not inspect every intermediate path point. Manual corrections are available and included in Undo.
- Infiltrator exceptions, initiative, morale checks and fall-caused deed resolution remain manual.

Five Heights retains its manual scoring panel and the sheer-wall house rules.

## Synchronization and takebacks

In A/B play, the rolling seat controls the roll, including independent tray rolls. The other seat sees a read-only preview of committed settings. Injury effects are applied immediately. Both screens hold the result until the roller clicks Close or the background. Shared/hotseat can act for either seat. Closing advances the room revision without adding an undo checkpoint. Agreed undo can still restore the entire attack.

A/B opponents accept or decline an Undo request. Shared/hotseat can confirm locally. One checkpoint covers a full logical action, including intervening dice and decisions. Undo restores the prior game state and private selections while increasing the room revision. Up to 100 checkpoints are held per live room. Takebacks after a secret reveal cannot erase what players already saw.

## Change discipline

When implementing a new mechanic, distinguish the user's house rule, default scenario exception, general engine behavior and any manual fallback. Add deterministic tests for the ordinary case, failure, relevant modifiers and undo. Update this document to describe the verified new behavior. Open fidelity questions should be recorded in [ROADMAP.md](ROADMAP.md); this document should not silently turn guesses into rules.

## Manual catalog rosters

The two scoped variants use the [equipment checks](docs/EQUIPMENT.md) for hand capacity, equipment counts, integrated kit, variant limits and named exceptions. The variant supplies its armoury by default. The builder adds recruitment, purchased copies and upgrades and exempts included copies. Recognized loadouts may deploy despite advisory restrictions. Check unusual combinations, campaign prerequisites, manual gear hand usage and cross-variant prices with the opponent. Unknown IDs require an entry first. Manual items carry names and prices without executable rules. Trench Mole costs 10D per Red Brigade Yeoman with an advisory maximum of two. Resolve Infiltrator manually. Reserves may exceed the cap when at least one unit fits. Actual placements still enforce the cap.

This editor retains the current battle controls. Choose one active ranged or grenade profile for deployment. Additional ranged choices stay on the kit. A shovel supplies a melee option when there is no separate melee weapon. Handle other alternatives and manual skills by agreement. Editing a roster does not unlock new battle actions.
