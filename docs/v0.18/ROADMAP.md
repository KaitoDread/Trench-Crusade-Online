# v0.18 execution plan

Read only the requested batch and its [progress row](PROGRESS.md); do not reread completed batches. Follow [AGENTS.md](../../AGENTS.md) for targeted references, invariants and tests. Batch 11 is optional. Consult [roster checks](ROSTERS.md) and [decisions](../DECISIONS.md) when relevant.

Current roster scope follows [the two fixtures](ROSTERS.md). Use the [709601 implementation audit](../RULES.md#current-roster-additions) when scheduling approved effects.

## Batch 00 — Freeze rules and prepare fixtures

$trench-rules

Planning only; no gameplay code. Load the two user-supplied JSON snapshots into local test inputs (not public Git). Compare against ROSTERS.md. Review ../RULES.md and ../DECISIONS.md and existing docs/IMPLEMENTED-RULES.md; record accepted rule IDs, source/version, hook, parameters, choices, reset, exceptions, status and test IDs. Apply the user-approved rulings in ../RULES.md and ../DECISIONS.md; Red Brigade, No Retreat, Wear and Tear, Fireteam setup, Path of Righteousness, Trench Mole and Grind To Dust are settled for this project. Verify remaining variant weapon/hand restrictions, base sizes and profile data; ask only about genuinely unresolved conflicts. Mark unresolved rather than invent values. Establish a compact local coverage checklist with source links, not copied protected text.

**Acceptance**

20 models across 14 templates, 31 equipment IDs, 48 ability/rule IDs (including two excluded mine actions), 14 keywords and three upgrades accounted for; agreed rule specs ready for relevant batches. Return blocker list. No rules implementation until its specific spec is approved.

## Batch 01 — Data catalog and schema

$web-game-foundations $trench-rules

Add a versioned modular data/ catalog: factions/variants, model templates, shared weapons, battlekit, abilities/keywords/upgrades, presets and external ID mappings. Follow repo layout; use pure loader/validator and immutable definitions. Separate roster instances (equipment/upgrade IDs, quantities, overrides) from mutable battle state. Support duplicate items, multi-weapon profiles, base units and source metadata. Preserve existing loadBand and v1 drafts. No gameplay or UI changes.

**Acceptance**

Validate schema, references, duplicate IDs, unsupported effect IDs and version. Independent instances, valid fixtures and clear failures; old presets still play. Document extension process and coverage gaps.

## Batch 02 — Migrate presets and roster resolution

$web-game-foundations $trench-playtest

Route preset selection, default reserves and loadBand through one catalog resolver. Replace Tanz with 703595; use 709601 for Red Brigade and preserve 707674 compatibility; preserve Say It With Me and OP. Preserve exact names, stats, dimensions, costs, quantities, weapon choices and upgrades. Keep the existing +1 Dash bonus roster-based, not side-based. Avoid double application of imported effective stats; maintain legacy adapters/recovery until consumers migrate.

**Acceptance**

709601 = 11/999D; 703595 = 9/999D; no obsolete active Tanz. Both sides and cap settings work, repeating units independent, unaffected presets unchanged, old draft recovery works.

## Batch 03 — Shared effect resolution hooks

$web-game-foundations $trench-rules

Extend the existing engine rather than add a parallel rules engine. Register validated effect IDs resolved from model, equipment, variant, keyword and upgrade. Hooks: action availability/mode, pre-Success, pre-Injury, pre-result replacement, post-resolution, post-deployment choices, joint-activation state and timed resets. Keep ordered modifiers with source identity and per-instance serializable activation/turn/battle state. Reuse pending/roll/marker/undo/scoring flow; reject unknown executable or stale effects. Migrate one already-supported effect for parity only.

**Acceptance**

Identical existing gameplay; ordering, reset, independent state, invalid configuration, undo and SSE synchronization tests. No new Memento Mori or Auto Cannon behavior yet.

## Batch 04 — Proof slice — Memento Mori and Auto Cannon

$trench-rules $game-playtest $trench-playtest

Use approved specs for Vanga and Gipsy Danger. Memento Mori: first eligible OoA → No Effect, consume once per battle before injury status and VP; retain raw outcome, prevent kill/ordinary injury marker, keep independently triggered effects. Auto Cannon: choose Bursts (Automatic 3) or Full Auto (Automatic 5, Risky, Reload) before shooting; validate owner, stage, mode and item; resolve sequential attacks through existing prompts. Show used protection and selected mode in model/review/log. No permanent mode on roster.

**Acceptance**

First/second OoA, non-OoA, independent units, side effects, undo and reset; both modes, optional stop, failed Risky, Reload end, invalid/stale choice, cancellation and two-client sync. Browser smoke for choice UI.

## Batch 05 — Manual warband builder

$game-ui-frontend $trench-ui $web-game-foundations

Extend existing Warbands editor. Select faction/variant, add/remove units, rename, equip allowed weapons/battlekit, set upgrades and verified dimensions. Support quantities and multiple weapons; calculate Ducat/Glory totals. Use catalog IDs/resolver/server validation; show restrictions, warnings and effect coverage. Save/load drafts, recover/export v1 local storage, deploy to A or B. Draft edits must not mutate ongoing battles. Keep original UI; add small hover/focus/tap tooltips for named skills and weapons (short rule/profile summary, not verbose logs). Use Impeccable only if needed.

**Acceptance**

Build, edit, save, reload and deploy both scoped rosters; valid/invalid gear, duplicate item and model independence, cap and client/server parity. Check 720/885-pixel desktop heights, tooltip mouse/keyboard/touch access and browser flow.

## Batch 06 — Trench Companion JSON importer

$web-game-foundations $trench-playtest

Extend existing companion converter to the same catalog-backed roster representation. Match stable external IDs; verified aliases only as fallback. Preserve exact snapshot order, names, quantities, variant when supplied, costs, final stats, all items, abilities, keywords, upgrade and any injuries/advancements. Show unknown IDs, unsupported data and stats conflicts before confirm; do not infer or silently discard. Reuse builder validation and local JSON path.

**Acceptance**

Both exact snapshots round-trip JSON → review → save → deploy; imported/manual/preset battle fields and effect coverage match. Test malformed input, unknown IDs, duplicates, grenade-only and multi-weapon loadouts, armor/Sacred Geometry not double-counted. No network code.

## Batch 06.1 — External catalog review pipeline

$web-game-foundations $trench-rules

Keep the existing catalog authoritative. Provide a local-only normalization
and review command for authorized structured source files, typed ID matches,
partial candidate fields and conflict reports. Never automatically merge
unverified entries or copy protected text, raw external data or private exports.
Document manual promotion and ordinary JSON edits. Broad faction automation
remains post-v0.18.

**Acceptance**

Run the converter against an authorized local dataset; report counts and
unresolved fields. Verify schema mapping, conflicts, duplicate IDs,
unsupported modes, no live catalog mutations, no overwrite and synthetic
regressions. Run npm test; private fixtures can remain unavailable. No
runtime dependency, version bump or gameplay changes.

## Batch 06.2 — Shared glossary (reference only)

Centralize existing summaries in `data/glossary.json`. Reuse catalog IDs,
shared lookup, variant notes and legacy behavior notes. Builder and battle
guides share the same data; keep executable rules in existing handlers.
See [glossary](../../data/README.md#batch-062--shared-rules-glossary).

## Batch 07 — Weapon profiles and weapon actions

$web-game-foundations $trench-rules $trench-playtest

Prerequisite: follow the catalog continuity gate in AGENTS.md. Reuse the verified Batch 06.1 local review pipeline and existing live catalog; do not rebuild the importer, migrate the full upstream dataset or create a parallel registry. Review and promote only the in-scope definitions needed for this batch. Update the shared glossary when rules need descriptions; do not rebuild its lookup.

Complete applicable weapon traits and selection from ../RULES.md and ../EQUIPMENT.md. Verify Aim, Quick Bursts, Heavy Explosive, Tungsten-orichalcum Alloy Shot, Focused Fire, Fixed Bayonets, Dangerous, Full Auto, Divine Accuracy, Liquid Fire, Unwieldy, Despatch and Gunslinger. Use separate item instances, per-action usage and correct automatic vs separate action sequencing; preserve approved hand/shield/Heavy/Assault restrictions. Cover pistols, duplicate clubs, guns + grenades, flamethrowers, War-Cross, mace and wheel. Reuse proof-slice mode handler.

**Acceptance**

Deterministic selection, target/spacing, range, melee/off-hand, injury traits, grenade/Blast/Fumble/Scatter, consumption, Risky failure, cancel, undo and action-limit tests. Browser check multiple weapon choices.

## Batch 08 — Injury, defense and recovery

$trench-rules $web-game-foundations $game-playtest

Complete Ballistic Box Armour, Absolute Faith, Blessed Stigmata, Memento Mori, Laying On Hands and Treat. Verify Tough, Regenerate 1, Fear/Negate Fear, Negate Shrapnel, armour/shields, Combat Helmet, blood and blessing spending; classify Strong/Negate Heavy with relevant weapon rules. Preserve NEGATE MINED as metadata or existing behavior; no new mine system.

**Acceptance**

Normal/critical injury, Down/OoA replacement, separate damage tags, marker spend, healing, regeneration, status/score/undo, per-model use/reset, immunity/stacking and invalid opponent choices. Do not mark campaign-only effects as combat actions.

## Batch 09 — Deployment, movement and terrain actions

$web-game-foundations $trench-rules $trench-playtest

Complete Dug In, Battlefield Demolition, Fortify, Ropes and Pitons, Shock Charge, Assault Drill, Trench Mole (unselected; metadata only in these rosters), Agile, Advanced Design and Grind To Dust (separate legal special action even after both weapon attacks). Integrate each at its approved hook; reuse existing geometry, deployment and action flow. Serialize any state changes and expiry. No Set Mine, Defuse Mine, map rewrite or new house rules.

**Acceptance**

Correct cover source/expiry, applicable heavy exemption, climb/Dash/range bonuses, charge dice, eligible weaponless targets, deployment upgrade checks, LOS, invalid action, both seats and undo. Regression-test charge, terrain and drag UI.

## Batch 10A — Post-deployment choices and Fireteam rules

$trench-rules $web-game-foundations $game-playtest

Implement Red Brigade Wear and Tear and No Retreat; New Antioch Fireteams and Concentrated Attack. After deployment, before first initiative, prompt the owner to choose up to two disjoint Fireteam pairs and allocate floor(deployed ducats/200) Blood Markers (709601 = 4). Enforce one allocation per friendly model until all eligible friendlies have received one. Allow optional joint activation and switching between teammates; either activation ending ends both. Track previous hits by teammate and target during that joint activation; offer 3-marker Bloodbath even on standing target, repeat when eligible. Voluntary Retreat blocked; forced retreat allowed. Use server-validated choices, setup state and undo; no hardcoded pairs.

**Acceptance**

Exactly four starting markers for Blood & Execute; invalid/repeated allocation rejected while unmarked models remain; pair uniqueness, optional joint/separate activation, either end terminates both, previous hit by other teammate, repeated Bloodbaths, reset and forced-retreat exceptions. Verify no duplicate setup after reconnect, hotseat and online ownership/undo.

## Batch 10B — Support actions, auras and Pilgrim rules

$trench-rules $web-game-foundations $game-playtest

Complete Hold Your Fire!, Onward, Christian Soldiers!, God is With Us!, Loudspeakers, Enforced Orthodoxy, Whip of God, Path of Righteousness and Fanfare. For Path of Righteousness use the approved global Pilgrim Dash exemption; no 6″ check. Hold Your Fire! may force a member of a Fireteam; its owner can choose joint activation. Reuse targeting, morale, aura and decision hooks. Passive effects resolve automatically; choices prompt the owner.

**Acceptance**

Eligibility, owner, range/LOS, overlapping auras, forced activation/movement, global Dash exemption, Risky failure, morale, timing, synchronization and undo; concise log and hoverable details. No pending rule is falsely marked automated.

## Batch 11 — Optional authorized warband URL import

$web-game-foundations $trench-playtest

Revisit imports once gameplay is smooth. The planned workflow is to build a warband in Trench Companion, export its JSON and reconstruct the roster from the game's local preset database. Direct URL retrieval is optional.

First confirm a documented/authorized Trench Companion export retrieval method. If unavailable, report blocked and retain manual JSON; no speculative networking or scraping. If permitted, accept only verified HTTPS host/path/ID; construct server-side safe request, reject arbitrary URLs/redirects, bound size/time/rate, validate response and preserve privacy. Reuse JSON import preview/confirm; never depend on site during a live battle.

**Acceptance**

Both allowed IDs import through preview if authorized; invalid URL, private/unavailable roster, timeout, oversized/malformed data and redirect fail safely; mock tests and permitted integration evidence. JSON remains available offline. Mark URL feature blocked if no authorized method.

## Batch 12 — Full regression and two-roster acceptance

$game-playtest $trench-playtest $playwright-interactive

Audit coverage and compare catalog preset, manual builder and JSON results against both exact snapshots. Require positive/negative tests for every applicable accepted battle effect/trait and faction rule; verify META and the two explicitly excluded mine abilities. Play complete 1,000D games in hotseat and two-client online, swapping sides. Exercise Memento Mori, Auto Cannon, duplicate pistols/clubs, grenades, War-Cross, regeneration/blessing, post-deployment Fireteams and Wear and Tear, repeated Concentrated Attack, forced vs voluntary Retreat, global Path of Righteousness, Grind To Dust, support effects, movement, morale/scoring, Risky failure, reload/reconnect and undo. Use deterministic fixtures for effects not triggered in play.

**Acceptance**

npm test and browser smoke pass with observed evidence; all 20 models and loadouts match; no unsupported verified action needs manual Override; no stale/double effects. Zero unresolved required battle mechanics. Report exact coverage totals, URL availability and remaining blockers. Stop; release only after user approval.

## Release gate

Once Batch 12 passes, review and approve release separately. Only then invoke $trench-release, follow AGENTS.md and synchronize package/visible version and release documentation. No automatic publish. Expand to other factions after v0.18.
