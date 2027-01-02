# v0.18 project decisions

These decisions govern the scoped presets. Preserve existing [house rules](IMPLEMENTED-RULES.md) elsewhere.

## Setup and joint activation

- 709601 (previously 707674) — U: Red Brigade subfaction of New Antioch. Preserve explicit variant identity even though the JSON does not supply it. No Retreat is voluntary-only; forced retreat is legal. Apply the following battle-start choices to eligible warbands, not hardcoded names.
- Wear and Tear — U: after deployment and before first initiative, Red Brigade owner allocates floor(total deployed Ducat cost / 200) Blood Markers to friendly deployed models. At 999D this is 4 markers. Assign one at a time; cannot assign a second to a model until every eligible friendly has received one. Show remaining count; validate server-side; commit exact allocations once and preserve through reconnect/undo. No automatic placement or early initiative.
- Fireteam — U + R p. 25 + C1/C10: after deployment, prompt New Antioch owner to select zero, one or two disjoint pairs of friendly models. Once chosen, pairs cannot change for the rest of the battle. Each pair can optionally activate jointly; switch active member freely without ending their joint activation. If either member’s activation ends, end both. Models may instead activate separately. Store pair membership in battle state; reject duplicate members and invalid or stale choices.
- Concentrated Attack — C1/C10: in a joint activation, remember successful hits by each member against each enemy. If the other member already hit that enemy during that joint activation, offer Bloodbath for 3 Blood Markers even when target is standing; repeat on later qualifying ranged/melee attacks, not just once. Clear history at activation end. No discount for a hit by only the same member, an earlier separate activation, or different target. Use current injury-spend prompt.
- Post-deployment flow (implementation convention): Fireteam selection first, then Wear and Tear allocation, then normal first-turn initiative. Settle all required decisions before battle start; owner prompts and validation must work in both hotseat and online.
- 703595: C3 indicates Anchorite Dash exemption, alternate Anchorite ranged weapon replacing wheel and locked integral gear, plus mandatory Nun Standard Armour and cap of three. U: Path of Righteousness is global; Grind To Dust is an additional legal special action for Cherno Alpha. Apply [variant and hand restrictions](EQUIPMENT.md#batch-00-equipment-rulings) only to the matching profiles. Chaste Order, promotion, patron, campaign resurrection and recruitment rules belong in metadata/validation.

- Start-of-turn morale — U. A warband must check morale when its Ready count is below half the number of models deployed at battle start, rounded up. Unused reserves never count. Down and Out models stay in that fixed starting total but do not count as Ready.

## Model exceptions

- No Retreat (rl_noretreat) — U. Red Brigade models cannot voluntarily Retreat. Forced retreat/movement (e.g. Puppet Master) is allowed; apply normal forced-movement resolution. Test voluntary action blocked, server rejection and legal forced movement.
- Trench Mole (ab_trenchmole) — U, META for this batch. Neither Yeoman in 709601 has purchased Trench Mole; preserve optional ability ID but grant no INFILTRATOR or new deployment option. For new Red Brigade drafts, charge 10D per upgraded Yeoman, maximum two purchases per warband (user decision, 2026-12-31).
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

U · 709601 replaces 707674 for current testing alongside 703595. Lieutenant and Cleric use 32 mm bases. Heavy Infantry, Crimson Communicant and Attack Companion use 40 mm bases. Other Red Brigade models use 25 mm. The two new models use the existing 50 mm test height for 40 mm bases.

U · Crimson Communicant costs 75D including one mandatory free Atonement Bell. Attack Companion costs 40D plus 5D for the upgrade exported as Loyal Hound (up_trenchdog_fireteam). Preserve rl_gloryhounds separately. Only Heavy Infantry in New Antioch and its subfactions can use the +10D Reinforced Armour replacement. This does not change the separate full-price offer. Apply the final −3 armour once.

U · The user accepts the Trench Companion rulings supplied for 709601. [Glossary](../data/glossary.json) entries record their scope. Limited Potential is deferred. The Sniper Rifle has one shot at 48″. The exported Melee +1 already supplies the success bonus for both the Communicant and the dog. Neither weapon adds a second bonus or injury die. The Bell’s off-hand penalty gives a neutral 2D6 before other modifiers. Count the Bell like a shield for hands. Strong allows the Greatsword pairing. The Bell is off-hand only and never rolls injury.

Keep companion Agile separate from Nun Agile. At setup choose the dog’s owner separately from its optional extra Loyal Hound Fireteam. That pair does not use either standard pair. Count the first two dog deeds across the warband per battle. Bonus Glory never changes scenario VP.

U · Polearm Block subtracts one success die from every melee attack against the bearer by a model that charged that bearer this turn. Clear the charge link on the next turn.

U · The Bell attacker drags the defender along a normal Move route with a D3″ allowance. Leaving melee triggers free strikes. Resolve each forced climb or jump separately. After success the attacker may continue with the unspent allowance or stop. Failure ends forced movement without ending the attacker’s activation. Borrowed grenades measure from the shooter. Molotov Cocktails have 6″ range, Fire, −1 injury die, no Blast and no consumption.

U · Start with two ranged and two melee hands. Shield and Musical Instrument (Musical Box) each consume one of each. Reject a two-handed gun with a shield by default. Strong reduces one two-handed melee weapon to one melee hand unless Cumbersome, which still requires two. An attached bayonet needs Bayonet Lug and consumes zero melee hands. No inferred exception from a saved loadout.

U · [Effect targets](RULES.md) record Treat outcomes, per-shot Risky failure and end-of-action Reload. Friendly-only Fanfare includes self within 4″ and supersedes the current all-model aura for v0.18. Check Dash legality before applying dice bonuses.

U · Shield Combo waives both hand costs of the shield. Vanga’s SMG has Shield Combo and Bayonet Lug. It uses both ranged hands. The bayonet uses no hands and the Anti-Tank Hammer uses both melee hands. Apply these exceptions by weapon traits.

U · For v0.18, active Heavy caps Charge at 6″ without a bonus roll. Strong or Negate Heavy bypasses this cap. Preserve shorter legal limits and ordinary path checks. This supersedes the current Charge exception on both maps.

U · The nine-model 999D export replaces the seven-model 997D preset for 703595. Keep the earlier loadout for regression tests. [Saint Methodius](https://trench-companion.com/compendium/warbands/trench-pilgrims/war-pilgrimage-of-saint-methodius) lists a 25 mm base and 20D per Prisoner. The user confirmed 36 mm as the standard height for all models on 25 mm bases, including Prisoners.

U · Use the revised 703595 export with Holy Diesel Engine and Advanced Design. Gipsy Danger retains UNPROMOTABLE.

U · The 40 mm Mechanised Heavy Infantry model is 50 mm tall. All scoped Anchorites have Negate Heavy, so Heavy never caps their Charge.

U · At Dash declaration, optional Advanced Design adds +2D to the chosen Dash and stacks with one +1D Fanfare for +3D. Apply one Blood to the bearer only after that Dash finishes, including a failed Dash. It cannot fund a penalty on the triggering roll. Resolve the cost once and undo it with the action.

For v0.18 apply the [Heavy action restrictions](RULES.md#f-derived-weapon-and-battlekit-traits--do-not-rely-on-equipment-abilities-arrays) from R26 alongside the approved charge cap. Preserve Red Brigade’s separate prohibition on voluntary retreat and allow forced displacement.
