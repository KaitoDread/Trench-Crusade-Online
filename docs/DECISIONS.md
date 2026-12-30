# v0.18 project decisions

These decisions govern the scoped presets. Preserve existing [house rules](../RULES.md) elsewhere.

## Setup and joint activation

- 707674 — U: Red Brigade subfaction of New Antioch. Preserve explicit variant identity even though the JSON does not supply it. No Retreat is voluntary-only; forced retreat is legal. Apply the following battle-start choices to eligible warbands, not hardcoded names.
- Wear and Tear — U: after deployment and before first initiative, Red Brigade owner allocates floor(total deployed Ducat cost / 200) Blood Markers to friendly deployed models. At 968D this is 4 markers. Assign one at a time; cannot assign a second to a model until every eligible friendly has received one. Show remaining count; validate server-side; commit exact allocations once and preserve through reconnect/undo. No automatic placement or early initiative.
- Fireteam — U + R p. 25 + C1/C10: after deployment, prompt New Antioch owner to select zero, one or two disjoint pairs of friendly models. Pairs are battle-specific, not fixed by the JSON or seat. Each pair can optionally activate jointly; switch active member freely without ending their joint activation. If either member’s activation ends, end both. Models may instead activate separately. Store pair membership in battle state; reject duplicate members and invalid or stale choices.
- Concentrated Attack — C1/C10: in a joint activation, remember successful hits by each member against each enemy. If the other member already hit that enemy during that joint activation, offer Bloodbath for 3 Blood Markers even when target is standing; repeat on later qualifying ranged/melee attacks, not just once. Clear history at activation end. No discount for a hit by only the same member, an earlier separate activation, or different target. Use current injury-spend prompt.
- Post-deployment flow (implementation convention): Fireteam selection first, then Wear and Tear allocation, then normal first-turn initiative. Settle all required decisions before battle start; owner prompts and validation must work in both hotseat and online.
- 703595: C3 indicates Anchorite Dash exemption, alternate Anchorite ranged weapon replacing wheel and locked integral gear, plus mandatory Nun Standard Armour and cap of three. U: Path of Righteousness is global; Grind To Dust is an additional legal special action for Cherno Alpha. Verify remaining variant weapon/hand restrictions and distinguish Saint Methodius from other Anchorite variants. Chaste Order, promotion, patron, campaign resurrection and recruitment rules belong in metadata/validation.

## Model exceptions

- No Retreat (rl_noretreat) — U. Red Brigade models cannot voluntarily Retreat. Forced retreat/movement (e.g. Puppet Master) is allowed; apply normal forced-movement resolution. Test voluntary action blocked, server rejection and legal forced movement.
- Trench Mole (ab_trenchmole) — U, META for this batch. None of the three Yeomen in 707674 has purchased Trench Mole; preserve optional ability ID but grant no INFILTRATOR or new deployment option. Future purchase rules are outside this locked roster scope.
- Path of Righteousness (ab_pathofrightousness) — U (C2/C3). Project ruling: global Dash exemption for friendly PILGRIM models in a warband containing a Castigator; no 6″ check. This settles C2/C3 versus D for v0.18. Test a distant non-ELITE Nun and ordinary PILGRIM movement without the exemption. Use roster membership as the condition unless the user later specifies a bearer-status rule.
- Grind To Dust (ab_grindtodust) — U + C5. Piston Legs grant a separate weaponless special melee action against a Down enemy within 1″ on a base ≤32mm. Cherno Alpha may use it in the same activation as attacks with Catherine Wheel and Bonebreaker Mace, provided activation has not ended and target is legal. Test all three actions, 25/32/40mm, standing target, failed Risky action and no duplicate Grind.

## Interaction

Apply passives automatically. Prompt the controlling player for choices. Keep logs short and provide skill and weapon details on hover, keyboard focus or tap. Keep owner dice rolls explicit.

Setup order and Castigator roster membership after elimination are working assumptions. Confirm these if they change play.
