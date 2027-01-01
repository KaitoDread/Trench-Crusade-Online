# Batch 00 coverage checklist

2026-12-30 · main 21e430b · v0.17.1 baseline · both maps. Planning only.

## Local acceptance evidence

The following is the historical baseline. [Current fixtures and coverage](ROSTERS.md) supersede the 707674 snapshot. Run npm test with both current files present.

Revised 703595 accepted by U. Gipsy Danger now has Holy Diesel Engine and UNPROMOTABLE. Advanced Design replaces Manifold Blessings in the ability set.

The original audit used `node local-fixtures/check00.cjs`. The checker and raw fixtures stay ignored. [Snapshots](ROSTERS.md) supply expectations, [equipment keys](../EQUIPMENT.md#import-keys) supply item IDs. No URL fetch from exports.

- [x] B00-707674 · 11 distinct records, 968D, zero Glory. Red Brigade by decision. Separate engineers, Yeomen, pistols and clubs. Only The Good has Gunslinger.
- [x] B00-703595 · 7 distinct records, 997D, zero Glory. Original Castigator name retained locally and checked for presence only. The snapshot gives no independent spelling. Separate Nuns and Anchorites.
- [x] B00-ID · 18 effective Move/Melee/Ranged/Armour tuples, individual costs, names where specified, template assignments and item multisets matched. Model sums exclude banks. Exact union of 11 templates, 32 equipment IDs, 38 ab_ IDs plus rl_noretreat, 13 keyword IDs and up_gunsblazing. Two mine actions excluded. No inference of purchased abilities from presence alone.
- [x] B00-BASE · npm test passed 159/159. Existing command path runs from index.html cmd through server and room.applyCommand to engine.apply. Check geometry.music and shots for preview parity and high-ground.kill for VP. Current Companion conversion defaults dimensions and flattens effects. It cannot prove round-trip fidelity.

## Rule register

Each external ID below inherits its precise parameters, legal choices, exceptions and case list from the same ID in [targets A–F](../RULES.md) or [decisions](../DECISIONS.md). Use [equipment](../EQUIPMENT.md) for profile values and [rosters](ROSTERS.md) for keyword IDs. Source codes follow the [reference index](../RULES.md#reference-index), R was checked locally against v1.1. See [source checks and limitations](../RULES.md#batch-00-source-checks) and [equipment exceptions](../EQUIPMENT.md#batch-00-equipment-rulings). U takes priority. C entries are rolling references. Status describes [existing behavior](../IMPLEMENTED-RULES.md), not approval to implement.

For each row expand the test prefix with each listed ID and positive/negative cases. Names omit ab_ except explicit rl_ and up_ keys. These tests are **planned**. Recompute passives from eligible sources on each check. Discard attack modifiers after that attack, activation counters at activation end, battle state on new game. Undo restores the whole action. Use injected dice, exact boundary and just outside, failure, cancellation, stale/wrong seat and stage, reconnect and both seats per [testing](../TESTING.md). Preserve opponent spend before owner roll and staged injury.

| Test | IDs or decision · source | Hook, scope and exception | Baseline |
|---|---|---|---|
| SET | Red Brigade, Fireteam, Wear and Tear · U/C1/C10 | After deployment choose 0–2 disjoint pairs then allocate floor(deployed D/200), four here, one per model before repeats. Lock before initiative for battle. | Manual |
| JOIN | Fireteam, Concentrated Attack · U/C10 | Optional joint start, freely switch, both end together. Other member hit same enemy this joint activation enables repeated 3 Blood Bloodbath even standing. | Manual |
| CMD | holdyourfire · C2/C10 | End own activation, constrain next enemy activation to visible eligible target, allow partner. Clear after choice. | Manual |
| MOVE | rl_noretreat, trenchmole, pathofrightousness · U | Block voluntary retreat only. No purchased infiltration. Apply [current Dash exceptions](../DECISIONS.md#model-exceptions). | Manual / metadata |
| ENG | battlefielddemolition, assaultdrill · C7/C2 | Ignore Heavy on one satchel or one melee weapon respectively, retain quantity limit. | Manual |
| COV | fortifyeng, shovel · C7/R41 | Risky success or initial open deployment grants independent cover until departure. Shovel also offers two-hand melee. | Manual |
| AIM | aim, absolutefaith · C8 | Risky +2D for +2D ranged this activation. Block opponent Blood on ranged success only. | Manual |
| CHG | shockcharge · C2/C7 | Higher of two bonus dice when allowed. | Manual |
| CLR | onwardschristiansoldiers, godiswithus · C2/C8 | Live 8″ Antioch fear immunity. Risky Blessing +1 self/friendly 6″. | Manual |
| BOX | ballisticboxarmour · U | Use the [Shrapnel ruling](../DECISIONS.md#ruling-consolidation). | Manual |
| ROF | quickbursts, focusedfire, up_gunsblazing · R34–35/56 | Two interleavable SMG actions, rifle same target within sequence, two consecutive distinct pistol actions with off-hand exemption. | Partial multi-shot only |
| KIT | heavyexplosive, tungstenorichalcumalloyshot, mountaineer · R35/38/41 | Spend satchel for battle even on miss. Extra short-range injury die. +1D sheer Climb only. | Manual |
| MED | fanfare, treat · U | Friendly Dash +1D within 4″ including self, once. Risky failure ends activation, success or critical removes one Blood from self or friendly within 1″ or stands a Down friendly within 1″. | Partial aura currently includes enemies, manual Treat |
| PRO | loudspeakers, layingonhands · C3 | Risky +2D, optional 3″ forced moves within 8″ using initial visibility. Ordinary heal 1/3 Blood within 6″ including self. | Manual |
| SAVE | mementomori · U/C3 | First eligible Out per battle becomes No Effect before status/VP. Keep raw result and independent Fire. No Tough. | Manual |
| CST | enforcedorthodoxy, whipofgod · C3/D | Risky +1D stand allies 8″. Friendly melee 1″ optional −1 injury die, kill grants +1D next morale then clear. | Manual |
| NUN | blessedstigmata, agile · C3 | +1 Blessing only on actual regeneration. +1D risky Climb, Jump, diving charge and Dash. | Manual |
| WPN | fixedbayonets, dangerous, liquidfire, unwieldy, despatch · R36–38 | Lug prerequisite, hammer hit +1 self Blood, incendiary critical bypass, off-hand loses flail bonus, bypass against Down respectively. | Manual |
| ANC | fullauto, divineaccuracy · U/C4/C5 | 48″ Automatic 3 ordinary or 5 Risky per shot. Full Auto failure ends immediately, Reload ends completed Full Auto only. Gipsy already includes +1 ranged. | Manual modes, partial shots |
| GRD | grindtodust · U/C5 | Separate once per activation, Down within 1″ and ≤32 mm, additional to wheel and mace unless ended. | Manual |
| ADV | advanceddesign · [C5](https://trench-companion.com/compendium/battlekit) | Optional +2D, then one Blood on the equipped Anchorite after Dash finishes. Test decline, failure, cap, cancellation and undo. | Manual |
| EX | demineengineer, setmineengineer · U | Preserve IDs, assert no actions. | Excluded |

### Keyword and trait checks

Use K- plus each external keyword ID and T- plus each trait in [E and F](../RULES.md). R24–27, R34–41 and C4–6 govern these checks. Exercise each profile as EQ- plus its equipment ID, including neutral weapons and duplicate copies.

- [ ] K · NEW ANTIOCH and ELITE classification, PILGRIM Dash constraint with global and Anchorite exemptions, LEADER standing nonstacking morale, FEAR and NEGATE FEAR melee remain manual. NEGATE MINED and UNPROMOTABLE are metadata.
- [ ] K · TOUGH first Out to Down automated (engine.test.cjs Tough regression), STRONG / NEGATE HEAVY partial hand checks, NEGATE SHRAPNEL automated for ordinary rolled injury. REGENERATE 1 optional at activation start remains manual.
- [ ] T · Partial Assault, Automatic, Heavy, Ignore Armour, Fire/Shrapnel, Cover, Deadly and profile modifiers. Check short/long range, source-specific suppression, independent aftermath and manual injury. Blood/Blessing spending automated with six-marker limits, ordinary Bloodbath 6 standing or 3 Down. Test refund and JOIN exception.
- [ ] T · Require independent evidence for Blast/Scatter, Fumble, Critical trait, Cumbersome/Held, Consumable/Innate, Ignore Cover/Long Range/Off-Hand, pistol substitution, Flamethrower, weapon Risky/Reload, Shotgun and Infiltrator. Treat as manual until verified. Preserve shared ledge house rules and manual correction.

## Profile checks and exceptions

The exports lack dimensions and variant fields. [U rulings](../DECISIONS.md#batch-00-clarifications) settle 707674. Test BASE-707674 for two 32 mm models (Lieutenant and Cleric), one 40 mm heavy infantry and eight 25 mm models. Project heights are 36/40/50/100 mm for 25/32/40/60 mm bases respectively. Keep heights editable.

[Saint Methodius](https://trench-companion.com/compendium/warbands/trench-pilgrims/war-pilgrimage-of-saint-methodius) shows Prophet and Castigator 32 mm, Anchorites 60 and Nuns 25. Preserve mandatory Nun armour and cap three. Anchorite armour, helmet and mace are fixed. Wheel may be exchanged at recruitment for one Anchorite ranged weapon counting as one hand. Two special equipment purchases maximum. One attack action per weapon, with U Grind exception. The Wheel profile lacks Innate. Use the recruitment choice for the battle. Anchorite-only special kit locks when equipped. Later campaign transfers are outside the two battle fixtures. Never add effective armour or Geometry twice.

- [x] HAND · Vanga uses 2/2 ranged hands for SMG and 2/2 melee hands for hammer. Shield Combo waives both shield costs. Bayonet Lug permits the zero-hand bayonet. Test removing each trait independently, instrument plus ordinary shield, Nun pistol and flail plus shield, Strong versus Cumbersome.
- [x] BOX, MED and ANC decisions recorded. Test Reload after the last resolved shot, early stop and Risky failure before completion. R27,35,41 checked.
- [x] HEAVY · U caps Charge at 6″ when Heavy applies. Test exact distance, just beyond, no bonus roll, Strong and Negate Heavy independently, and shared preview parity. Current code leaves Charge unchanged.
- [x] ADV · U settles timing and stacking. Test +2D alone, +3D with one or more friendly instruments, and +1D when declining in range. Start at zero Blood and verify no new spend before the roll or during movement. Add one after completion or failure, none on cancellation. Undo restores the whole action.
- [x] HEAVY-ANC · Both exported Anchorites explicitly carry kw_negate_kw_heavy. Test ordinary Charge beyond 6″ with either loadout when reachable. Strong and Negate Heavy grant no duplicate bonus.

- [ ] KIT-LIMIT · Test duplicate weapons versus duplicate equipment, grenade type, headgear, Held plus grenade versus Held plus weapon and shield, Nun ranged and grenade restrictions, Shrine special purchases and removal of a required lug.
- [ ] HEAVY-ORDER · Test all four movement actions before and after firing, misses, melee-only kit, scoped exemptions retaining quantity limits, full negation and U 6″ cap. Preview and server must agree.
- [ ] GS · One pistol gets passive traits only. Two distinct automatic pistols permit two consecutive sequences. Reject intervening actions for the follow-up and extra shots on melee substitution.

No new action, browser, multiplayer or round-trip acceptance claimed. Keep unresolved effects manual until approved.
