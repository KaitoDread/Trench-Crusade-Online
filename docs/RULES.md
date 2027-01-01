# v0.18 effect acceptance targets

Compare with [implemented behavior](IMPLEMENTED-RULES.md). Use [project decisions](DECISIONS.md) for overrides. R refers to the private 1.1 reference by page, U to user decisions, C to compendium entries. META needs no new combat action.

## Current roster additions

See [implemented behavior](IMPLEMENTED-RULES.md#current-roster-effects), [decisions](DECISIONS.md#batch-00-clarifications) and the [glossary](../data/glossary.json). Keep the following exceptions manual.

- Pacific Rim — Block on the Polearm and Awaited for Martyrdom Device morale. Neither Prisoner carries a device in the active export.
- Blood & Execute — complex forced paths with multiple crossings, campaign purchases and campaign persistence. Limited Potential remains deferred. Loyal Hound grants an extra pair outside the two [standard Fireteams](IMPLEMENTED-RULES.md#post-deployment-and-fireteams).

## A. New Antioch model abilities — roster 709601

- Hold Your Fire! (ab_holdyourfire) — C2. Action: designate a visible eligible enemy; finish the Lieutenant's activation and enforce that opponent's next activation on that target. C10: if the target belongs to a Fireteam, its controller may also activate its partner. Test unavailable/already activated targets and online turn ownership.
- Battlefield Demolition (ab_battlefielddemolition) — C7. Engineer-specific exemption from HEAVY for one equipped Satchel Charge; retain the heavy-weapon quantity limit. Test movement plus satchel use and unrelated heavy kit.
- Fortify (ab_fortifyeng) — C7. Risky action; successful resolution grants COVER at the present location. Movement clears this source; failure follows standard Risky handling. Test stacking with terrain and shovel.
- Defuse Mine (ab_demineengineer) — EXCLUDED. Keep the external ID as excluded metadata. No menu action or new mine simulation.
- Set Mine (ab_setmineengineer) — EXCLUDED. Keep the external ID as excluded metadata. No menu action or new mine simulation.
- Aim (ab_aim) — C8. Sniper Priest makes a Risky check with +2D; on success add +2D to their ranged success checks until activation end. Test both Automatic Rifle attacks, failure and next activation reset.
- Absolute Faith (ab_absolutefaith) — C8. Disable the opponent's Blood Marker penalty option on the Priest's ranged attack success check; other legitimate modifiers remain. Test opponent spending and injury-stage independence.
- Shock Charge (ab_shockcharge) — C2, C7. Use the higher of two D6 for the normal charge bonus. Test both die orders and when a separate rule alters/suppresses the bonus.
- Assault Drill (ab_assaultdrill) — C2. Ignore HEAVY for one melee weapon on the Shocktrooper, without increasing the number of heavy items allowed. Test the Greatsword/Axe and duplicate clubs.
- Onward, Christian Soldiers! (ab_onwardschristiansoldiers) — C2. Friendly NEW ANTIOCH within 8″ (including the Cleric) gain NEGATE FEAR through an aura. Test radius, leaving range, overlapping sources and removal of bearer.
- God is With Us! (ab_godiswithus) — C2, C8. Risky support action; success grants one Blessing Marker to the Cleric or friendly within 6″. Test range, cap, ownership and failure.

## B. Shared and New Antioch equipment effects — 709601 / 703595

- Ballistic Box Armour (ab_ballisticboxarmour) — [U ruling](DECISIONS.md#ruling-consolidation). Test Shrapnel with and without Ignore Armour, ordinary hits, independent marker protection and no Cover source.
- Dug In (ab_shovel) — R p. 41. Initial open-terrain placement with Shovel provides COVER until departure; Shovel also supplies a two-handed melee option. Test start terrain, moving out, returning and independent Fortify source.
- Quick Bursts (ab_quickbursts) — R p. 35. SMG has two separate Shoot actions in the same activation, both using that SMG; other permissible actions can intervene. Do not implement as AUTOMATIC 2. Test interleaving, an alternative weapon and activation limit.
- Heavy Explosive (ab_heavyexplosive) — R p. 38. Satchel Charge is expended from the battle loadout after use; remove subsequent action availability and relevant effects. Test use, miss, undo and fresh battle.
- Tungsten-orichalcum Alloy Shot (ab_tungstenorichalcumalloyshot) — R p. 35. Heavy Shotgun gains another +1 injury die at short range, in addition to its profile. Test range boundary, long-range SHOTGUN behavior and base bonus.
- Ropes and Pitons (ab_mountaineer) — R p. 41. Mountaineer Kit adds +1D to Risky climbing checks on sheer surfaces. Test applicable climb, ordinary move, jump and stacked modifiers.
- Focused Fire (ab_focusedfire) — R p. 34. Both Automatic Rifle attacks must use the same enemy target. Test unavailable target after first resolution, no illegal retarget, and stopping after first per approved project workflow.
- Fanfare (ab_fanfare) — U. Add +1D to a legal friendly Dash check within 4″ of a Musical Instrument, including the bearer. Multiple instruments do not stack. Advanced Design stacks for +3D total from these two sources. Test enemies, exactly 4″, just beyond, Out sources and Heavy movement restrictions.
- Treat (ab_treat) — U. Risky Medi-Kit action. Failure immediately ends activation. On success or critical choose one benefit at most. Remove one Blood from self or a friendly within 1″, or stand a Down friendly within 1″. Only removal explicitly includes self. Test both outcomes, wrong side, range, state and failure.
- Gunslinger (up_gunsblazing) — U applies the R p. 56 campaign skill to this upgrade. Each pistol gains Assault and Ignore Off-Hand Weapon even with one pistol. Two distinct pistols unlock two immediately consecutive Shoot actions, one per pistol. Test two distinct equipment instances, each automatic sequence, melee pistol selection and action limit.

## C. Saint Methodius model abilities — roster 703595

- Loudspeakers (ab_loudspeakers) — C3. Risky +2D; eligible friendly models within 8″ may each make a forced move of up to 3″ toward closest initially visible enemy, including engagement/charge and terrain rules; absent visible enemy, move normally. Test optional individual moves, charge outcome and choices.
- Laying On Hands (ab_layingonhands) — C3. Ordinary success check; remove 1 Blood Marker on success or 3 on critical from a friendly within 6″, including self. Test failure, fewer markers, target legality.
- Memento Mori (ab_mementomori) — U + C3. Vanga's first eligible Out of Action injury becomes NO EFFECT, not Minor Hit. Consume the per-model protection for the battle; War Prophet cannot have TOUGH. Test no kill/VP, non-OoA not consumed, second OoA, undo and reset. Preserve independent damage-trigger side effects where the rules require them (e.g. FIRE).
- Enforced Orthodoxy (ab_enforcedorthodoxy) — C3. Risky +1D; success stands all eligible downed friendlies within 8″ without movement cost. Test multiple targets, no targets, failure and boundary.
- Whip of God (ab_whipofgod) — C3, D. Allow a legal melee strike against a friendly within 1″; optionally reduce injury dice by one. Each friendly OoA caused this way banks another +1D. Consume all on the next warband morale check. Test target ownership, optional modifier and morale consumption.
- Manifold Blessings — META only. The [revised roster](v0.18/BATCH00.md) replaced it with Advanced Design. No activation or combat effect.
- Blessed Stigmata (ab_blessedstigmata) — C3. When REGENERATE actually removes a Blood Marker, add one Blessing Marker for that Nun. Test zero blood, cap, voluntary regeneration and no trigger from healing.
- Agile (ab_agile) — C3. +1D for the Nun's Risky climb, jump, diving charge and Dash rolls. Test precise action types and no blanket bonus to all Risky checks.

## D. Additional Pacific Rim equipment effects

- Fixed Bayonets (ab_fixedbayonets) — U. Require a ranged weapon with Bayonet Lug. Attached bayonet costs zero melee hands and is excluded from the melee weapon count. Vanga’s SMG qualifies by U. Retain Cumbersome for use [R25,36].
- Dangerous (ab_dangerous) — R p. 36. Successful or critical Anti-Tank Hammer melee attack gives its wielder one Blood Marker. Test failure, critical, self marker and injury flow.
- Advanced Design (ab_advanceddesign) — [C5](https://trench-companion.com/compendium/battlekit). When declaring each eligible Anchorite Dash, the owner may choose +2D to the Risky check and incur one Blood Marker on the bearer even on failure. Declining gives neither. Test both choices, cap, marker order, cancellation and grouped undo. U places the Blood once after Dash completion, including failure. Never offer it for spending during that Dash.
- Full Auto (ab_fullauto) — U + C4. Choose Bursts (AUTOMATIC 3) or Full Auto (AUTOMATIC 5, RISKY, RELOAD) at Shoot initiation. Both share base Auto Cannon range/modifiers. Test chosen profile, partial firing, each attack resolution, Risky failure, reload end, invalid mode and no mode leakage.
- Divine Accuracy (ab_divineaccuracy) — C5. Sacred Geometry grants +1 ranged die to the Anchorite's characteristic. Use the [single application rule](DECISIONS.md#ruling-consolidation) for any adjusted import, including Gipsy. Test normalization on import and unequipping restriction.
- Liquid Fire (ab_liquidfire) — R p. 38. Incendiary Grenade critical hit adds IGNORE ARMOUR for its subsequent injury; normal success does not. FIRE remains independently applicable.
- Unwieldy (ab_unwieldy) — R p. 36. Flail/Scourge loses its own +1D attack bonus when selected off-hand; other off-hand modifiers still apply. Test primary versus second weapon.
- Despatch (ab_despatch) — R p. 37. Misericordia ignores armour when target is Down. Test standing and downed with armour/shield.

## E. Explicit roster keywords (13) — verified core behavior

- R pp. 24–27. Normalize NEGATE X as suppression of X’s effect, not removal of its identity from the attack. Derived keywords are effective tags with provenance, not independently stacking copies.
- NEW ANTIOCH / PILGRIM — NEW ANTIOCH identifies faction for eligible effects. PILGRIM additionally constrains non-ELITE Dash toward an enemy visible at the start by a shortest legal route; no visible enemy permits ordinary Dash. R26 permits shortest detours around optional climbs, jumps and dangerous terrain. Apply [Shrine and Castigator exceptions](DECISIONS.md#model-exceptions). Test standard Shrines and losing the last Castigator.
- ELITE — Classification for eligible roster choices and PILGRIM movement exception; no invented passive buff.
- LEADER — Warband morale +1D if at least one qualifying standing Leader remains on field; never stack multiple Leaders.
- TOUGH — First eligible OoA injury becomes Down; track battle use per model and keep blood, status, VP and undo coherent.
- STRONG / NEGATE HEAVY — STRONG confers NEGATE HEAVY and allows one two-handed melee weapon as one-handed, subject to CUMBERSOME. Suppress heavy effects for eligible bearer, avoid double granting.
- FEAR / NEGATE FEAR — Melee against target with FEAR incurs −1D unless attacker negates fear; FEAR itself grants immunity. Test aura and intrinsic sources.
- NEGATE SHRAPNEL — Suppress additional Shrapnel Blood Marker, not injury or every effect of a Shrapnel attack.
- NEGATE MINED — Preserve explicit metadata; no new mine behavior in this release.
- REGENERATE 1 — At activation start optionally remove up to one Blood Marker before actions; test Blessed Stigmata interaction.
- UNPROMOTABLE — Campaign promotion restriction; no combat handler (META).

## F. Derived weapon and battlekit traits — do not rely on equipment-abilities arrays

- R pp. 24–27 and 34–41; C4/C5/C6 where specific gear is outside the core book. This list covers traits surfaced by the scoped equipment. Treat each as an independent reusable effect with phase, modifiers, legality, scope, and source-based test. Distinguish attack flags from model tags.
- ASSAULT — Permit the relevant charge/fight and shoot combination; not an extra Shoot action.
- AUTOMATIC X — One Shoot action, sequential attacks up to profile count, all targets pairwise within 6″; each has independent dice/marker spend. Focused Fire restricts retargeting.
- BLAST X / SCATTER — Use target/base geometry, radius, vertical and LOS checks and friendly splash rules; grenades target enemy models, not arbitrary points. SCATTER uses miss distance 7 minus result, opponent chooses valid displacement; no legal point = miss.
- FUMBLE — Result ≤2 makes the attacker the hit target; retain grenade/attack-specific aftermath.
- CRITICAL / DEADLY — Critical trait adds two injury dice rather than one on critical success; Deadly uses three retained injury dice rather than two.
- HEAVY / CUMBERSOME / HELD / SHIELD COMBO / BAYONET LUG — R26 bars attacking with a Heavy ranged weapon or grenade in the same activation as Move, Dash, Charge or Retreat, in either order, even on a miss. Carrying it alone does not prevent movement. Heavy melee alone does not trigger that firing restriction. Apply [equipment exceptions](EQUIPMENT.md#batch-00-equipment-rulings). U caps Charge at 6″ without bonus dice while Heavy applies. Strong and Negate Heavy remove this cap. All scoped Anchorites have Negate Heavy. Cumbersome always requires two hands despite Strong. See [hand budgets](DECISIONS.md#batch-00-clarifications).
- CONSUMABLE / INNATE — Record when a piece is actually used and whether its rule removes it from this battle or campaign later. INNATE forbids removal/loss in roster/campaign.
- +/- DICE / +/- INJURY DICE / +/- INJURY MODIFIER — Separate Success dice, Injury dice and flat Injury modifier; apply once, ordered with attack modifiers and immunity.
- IGNORE ARMOUR / IGNORE COVER / IGNORE LONG RANGE / IGNORE OFF-HAND WEAPON — Suppress only named sources. Ignore Armour bypasses armour and shield modifiers. Ignore Cover bypasses terrain and granted Cover.
- PISTOL — Single ranged strike for a melee/free-strike substitution against enemy within 1″; no Automatic extra shots on that substitution.
- FIRE / SHRAPNEL — Each relevant trait adds one Blood Marker following injury even when final injury is No Effect, unless specifically negated. Test OoA handling and Memento Mori.
- FLAMETHROWER — Automatic ordinary success, no attack Success Roll/critical; continue injury process and manual injury dice.
- RISKY / RELOAD — U. A failed Risky check ends activation immediately. Reload ends activation once the weapon action finishes, including an allowed early stop, after resolving outstanding injuries. Test ordinary three-shot Machine Gun with Reload, Auto Cannon three ordinary shots without Reload, and five Full Auto shots with a Risky roll per shot. A failed Full Auto roll cancels remaining shots. Test failure on shots one and five, completion and grouped undo.
- SHOTGUN — At long range apply −1 injury die instead of the usual −1 Success die.
- COVER / INFILTRATOR — COVER goes through standard attack/defended-obstacle modifiers. INFILTRATOR is only for a confirmed selected upgrade; deploy after ordinary models and use current glossary distance/visibility and fallback. No implicit Trench Mole upgrade.
- BLESSING MARKER / BLOOD MARKER — Use existing authoritative marker and spend flow; blessings add Success dice or subtract Injury dice for the relevant model. R11,14 cap each pool independently at six and ignore excess. Use project staging for reservations, refunds on cancellation and grouped undo. Don't mix marker pools.

## Batch 00 source checks

- R · Checked local Digital Rulebook v1.1 pp. 24–27, 34–41 and 56, plus 11, 14, 33 and 43 for limits. Excluded v1.0.2. Page references above and in [equipment](EQUIPMENT.md) apply to the named profiles. Keep staged marker decisions, optional stop, undo and U exceptions as project decisions.
- [Battlekit](https://trench-companion.com/compendium/battlekit) and [ranged profiles](https://trench-companion.com/compendium/battlekit/ranged) support the optional engine boost and per-action Cannon mode. U controls delayed Blood. R27 triggers Reload after an action that actually made an attack, never on cancelled selection.
- [New Antioch](https://trench-companion.com/compendium/warbands/new-antioch) and [Community FAQ](https://trench-companion.com/compendium/errata-faq/community-faq) corroborate the two-pair limit, optional partner when activation is compelled, and repeated same-target discounts during a joint activation. U controls setup timing.
- [Model glossary](https://trench-companion.com/compendium/comprehensive-rules/model) confirms Shock Charge, Assault Drill and optional Trench Mole. [Saint Methodius](https://trench-companion.com/compendium/warbands/trench-pilgrims/war-pilgrimage-of-saint-methodius) supports the global Path exception and [variant restrictions](EQUIPMENT.md#batch-00-equipment-rulings).
- [Red Brigade](https://trench-companion.com/compendium/warbands/new-antioch/the-red-brigade) returned a faction display error. Use U for variant identity, Wear and Tear and No Retreat. The glossary did not independently establish all Engineer and Priest entries. Engineer and Priest summaries have project approval. Mine actions remain deferred.

## Reference index

- C0 — Trench Companion 1.1 update notice — 10 December 2026; evidence of the current compendium revision.
- C1 — New Antioch faction reference — Fireteams and faction framework.
- C10 — Trench Companion Community FAQ — joint Fireteam activation when forced by Hold Your Fire!, and repeat discounted Bloodbaths.
- C2 — Models Glossary — Model abilities and profiles; check the matching model and variant rather than a similarly named model.
- C3 — War Pilgrimage of Saint Methodius — Variant framework, War Prophet, Castigator, Anchorites and Nuns.
- C4 — Battlekit Glossary (ranged) — Auto Cannon.
- C5 — Battlekit Glossary (special) — Holy Diesel Engine, Sacred Geometry, Piston Legs.
- C6 — Battlekit Glossary — War-Cross.
- C7 — New Antioch model entries in Prussia variant — Shared engineer and Shocktrooper abilities only. Do not import Prussian faction benefits.
- C8 — New Antioch model entries in Éire variant — Shared Sniper Priest and engineer armour entries only. Older crawl; do not import Éire faction rules.
- D — Community v1.1 changelog, p. 7 — Secondary cross-check; not the final variant authority.
- N — Red Brigade listing, New Recruit (version not established) — Candidate only; do not implement on its authority.
- C9 — The Red Brigade compendium entry — The retrieved text did not expose the special-rule details.
