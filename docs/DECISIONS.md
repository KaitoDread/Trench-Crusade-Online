# v0.18 project decisions

These decisions govern the scoped presets. Preserve existing [house rules](../RULES.md) elsewhere.

## Setup and joint activation

- 707674 — U: Red Brigade subfaction of New Antioch. Preserve explicit variant identity even though the JSON does not supply it. No Retreat is voluntary-only; forced retreat is legal. Apply the following battle-start choices to eligible warbands, not hardcoded names.
- Wear and Tear — U: after deployment and before first initiative, Red Brigade owner allocates floor(total deployed Ducat cost / 200) Blood Markers to friendly deployed models. At 968D this is 4 markers. Assign one at a time; cannot assign a second to a model until every eligible friendly has received one. Show remaining count; validate server-side; commit exact allocations once and preserve through reconnect/undo. No automatic placement or early initiative.
- Fireteam — U + R p. 25 + C1/C10: after deployment, prompt New Antioch owner to select zero, one or two disjoint pairs of friendly models. Once chosen, pairs cannot change for the rest of the battle. Each pair can optionally activate jointly; switch active member freely without ending their joint activation. If either member’s activation ends, end both. Models may instead activate separately. Store pair membership in battle state; reject duplicate members and invalid or stale choices.
- Concentrated Attack — C1/C10: in a joint activation, remember successful hits by each member against each enemy. If the other member already hit that enemy during that joint activation, offer Bloodbath for 3 Blood Markers even when target is standing; repeat on later qualifying ranged/melee attacks, not just once. Clear history at activation end. No discount for a hit by only the same member, an earlier separate activation, or different target. Use current injury-spend prompt.
- Post-deployment flow (implementation convention): Fireteam selection first, then Wear and Tear allocation, then normal first-turn initiative. Settle all required decisions before battle start; owner prompts and validation must work in both hotseat and online.
- 703595: C3 indicates Anchorite Dash exemption, alternate Anchorite ranged weapon replacing wheel and locked integral gear, plus mandatory Nun Standard Armour and cap of three. U: Path of Righteousness is global; Grind To Dust is an additional legal special action for Cherno Alpha. Apply [variant and hand restrictions](EQUIPMENT.md#batch-00-equipment-rulings) only to the matching profiles. Chaste Order, promotion, patron, campaign resurrection and recruitment rules belong in metadata/validation.

## Model exceptions

- No Retreat (rl_noretreat) — U. Red Brigade models cannot voluntarily Retreat. Forced retreat/movement (e.g. Puppet Master) is allowed; apply normal forced-movement resolution. Test voluntary action blocked, server rejection and legal forced movement.
- Trench Mole (ab_trenchmole) — U, META for this batch. None of the three Yeomen in 707674 has purchased Trench Mole; preserve optional ability ID but grant no INFILTRATOR or new deployment option. For new Red Brigade drafts, charge 10D per upgraded Yeoman, maximum two purchases per warband (user decision, 2026-12-31).
- Path of Righteousness (ab_pathofrightousness) — U. Friendly PILGRIM models ignore Dash direction at any distance while a friendly Castigator remains in play, including Down. Out of Action ends that source. Only Saint Methodius Anchorite Shrines have the inherent Shrine exemption.
- Grind To Dust (ab_grindtodust) — U + C5. Piston Legs grant a separate weaponless special melee action against a Down enemy within 1″ on a base ≤32mm. Cherno Alpha may use it in the same activation as attacks with Catherine Wheel and Bonebreaker Mace, provided activation has not ended and target is legal. Test all three actions, 25/32/40mm, standing target, failed Risky action and no duplicate Grind.

## Interaction

Apply passives automatically. Prompt the controlling player for choices. Keep logs short and provide skill and weapon details on hover, keyboard focus or tap. Keep owner dice rolls explicit.

## Ruling consolidation

The 37 `project-approved` [glossary entries](../data/glossary.json) record user decisions for these variants and four legacy references. Approval covers the stated summaries, without extending legacy rules to these rosters. Existing [effect targets](RULES.md) supply interaction details. Mine actions remain deferred. Blank scope checks grant no new access or exceptions. Mercenary eligibility and free-strike discounts remain open where unspecified.

- Ballistic Box Armour supersedes permanent Cover. Against Shrapnel subtract one Injury Die even through Ignore Armour. Resolve the armour modifier and Negate Shrapnel separately.
- Holy Diesel Engine, Sacred Geometry and Piston Legs only grant their [linked abilities](EQUIPMENT.md). Never add Divine Accuracy again to an adjusted imported Ranged value.
- House rule for a 3″ terrain edge during Move or Dash — pay 6″ up or down, or choose Climb at the edge for 3″ on success. Failed Climb ends activation. Alternatively Jump down for zero vertical cost on success and continue. Failure lands Down below and ends activation.

## Batch 00 clarifications

U · 707674 uses 32 mm for Lieutenant and Trench Cleric, 40 mm for Mechanised Heavy Infantry and 25 mm for all other models. Pacific Rim dimensions are separate.

U · Start with two ranged and two melee hands. Shield and Musical Instrument (Musical Box) each consume one of each. Reject a two-handed gun with a shield by default. Strong reduces one two-handed melee weapon to one melee hand unless Cumbersome, which still requires two. An attached bayonet needs Bayonet Lug and consumes zero melee hands. No inferred exception from a saved loadout.

U · [Effect targets](RULES.md) record Treat outcomes, per-shot Risky failure and end-of-action Reload. Friendly-only Fanfare includes self within 4″ and supersedes the current all-model aura for v0.18. Check Dash legality before applying dice bonuses.

U · Shield Combo waives both hand costs of the shield. Vanga’s SMG has Shield Combo and Bayonet Lug. It uses both ranged hands. The bayonet uses no hands and the Anti-Tank Hammer uses both melee hands. Apply these exceptions by weapon traits.

U · For v0.18, active Heavy caps Charge at 6″ without a bonus roll. Strong or Negate Heavy bypasses this cap. Preserve shorter legal limits and ordinary path checks. This supersedes the current Charge exception on both maps.

U · Use the revised 703595 export with Holy Diesel Engine and Advanced Design. Gipsy Danger retains UNPROMOTABLE.

U · The 40 mm Mechanised Heavy Infantry model is 50 mm tall. All scoped Anchorites have Negate Heavy, so Heavy never caps their Charge.

U · At Dash declaration, optional Advanced Design adds +2D to the chosen Dash and stacks with one +1D Fanfare for +3D. Apply one Blood to the bearer only after that Dash finishes, including a failed Dash. It cannot fund a penalty on the triggering roll. Resolve the cost once and undo it with the action.

For v0.18 apply the [Heavy action restrictions](RULES.md#f-derived-weapon-and-battlekit-traits--do-not-rely-on-equipment-abilities-arrays) from R26 alongside the approved charge cap. The v0.17.1 engine currently checks Move and Dash only. Preserve Red Brigade’s separate prohibition on voluntary retreat and allow forced displacement.
