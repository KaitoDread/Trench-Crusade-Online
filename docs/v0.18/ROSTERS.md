# Acceptance rosters

Use private JSON locally for exact instance names and round trips. Compare final Move/Melee/Ranged/Armour and costs. Preserve repeated items, independent models and Unicode names. Exclude campaign banks from deployed cost.

Use local-fixtures/pacificrim.json and local-fixtures/blood-then-executed.json. The two exports contain 20 models across 14 templates, 31 equipment IDs, 48 ability/rule IDs (including two excluded mine actions), 14 keywords and three upgrades. [Companion parity](../../tests/companion.test.cjs) checks both seats. Keep private names in the imports.

## 709601 — Blood & Execute — New Antioch / Red Brigade

11 models, 999D, zero Glory. The one banked Ducat does not deploy. The [preset](../../data/presets.json) uses stable execute-1 through execute-11 IDs in export order. The legacy 707674 preset remains available by ID for compatibility tests only.

| Slots | Profile | Ducats each |
|---|---|---:|
| 1 | Lieutenant, two Automatic Pistols and Gunslinger | 135 |
| 2 | Crimson Communicant, Atonement Bell and Greatsword / Axe | 132 |
| 3 | Sniper Priest, Sniper Rifle | 103 |
| 4–5 | Mechanized Heavy Infantry, Machine Armour and Heavy Shotgun | 115 |
| 6 | Combat Engineer, Satchel Charge and Submachine Gun | 125 |
| 7 | Shocktrooper, Greatsword / Axe and Frag Grenades | 82 |
| 8 | Attack Companion, Unarmed and Loyal Hound | 45 |
| 9, 11 | Yeoman, Bolt-Action Rifle | 35 |
| 10 | Trench Cleric, Bolt-Action Rifle and Frag Grenades | 77 |

See [rulings](../DECISIONS.md#batch-00-clarifications) and [coverage](../RULES.md#current-roster-additions).

## 703595 — Pacific Rim — Saint Methodius

9 models, 999D. Preset 703595 retains tanz-1 through tanz-7 and adds tanz-8 and tanz-9. The previous seven-model, 997D loadout remains available as `pacific7` for regression tests.

- Vanga (md_warprophet): 6/+2/+2/−3, 179D. Trench Shield, Reinforced Armour, Submachine Gun, Bayonet, Polearm.
- Gipsy Danger (md_anchoriteshrine_saintmethodius): 6/+2/+1/−3, 215D. Combat Helmet, Bonebreaker Mace, Auto Cannon, Sacred Geometry, Holy Diesel Engine. Retain UNPROMOTABLE.
- Cherno Alpha (md_anchoriteshrine_saintmethodius): 6/+2/0/−3, 150D. Combat Helmet, Bonebreaker Mace, Piston Legs, Catherine Wheel.
- Castigator (md_castigator), custom name as supplied in JSON: 6/+1/+1/−2, 100D. Trench Shield, Incendiary Grenades, Musical Instrument, Standard Armour. Preserve exact imported custom name in the local fixture. Do not use it as an identity or rule key.
- Trưng Trắc and Trưng Nhị (md_stigmaticnun_saintmethodius), two independently recruited models: each 8/+1/+1/−2, 110D. Automatic Pistol, Standard Armour, Trench Shield, Flail / Scourge.
- Bà Triệu (md_stigmaticnun_saintmethodius): 8/+1/+1/−2, 95D. Trench Shield, War-Cross, Flail / Scourge, Standard Armour.
- Two Ecclesiastic Prisoners (md_ecclesiasticprisoner), each 6/−1/0/0, 20D. Iron Capirote and Unarmed.

## Keyword mappings

All keyword external IDs: LIMITED POTENTIAL kw_limitedpotential. NEW ANTIOCH kw_antioch. PILGRIM kw_pilgrim. ELITE kw_elite. LEADER kw_leader. TOUGH kw_tough. STRONG kw_strong. FEAR kw_fear. NEGATE FEAR kw_negate_kw_fear. NEGATE HEAVY kw_negate_kw_heavy. NEGATE SHRAPNEL kw_negate_kw_shrapnel. NEGATE MINED kw_negate_kw_mined. REGENERATE 1 kw_regenerate_1. UNPROMOTABLE kw_unpromotable. Preserve identity and classification tags without inventing active mechanics. NEGATE MINED remains catalog metadata or existing defensive behavior, but do not build a mine system. UNPROMOTABLE is recruitment/campaign metadata unless a relevant in-battle effect is verified.
