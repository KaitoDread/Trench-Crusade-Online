# Batch 12 coverage audit

Scope follows the [current snapshots](ROSTERS.md). Each row identifies a tested outcome and a control, rejection or boundary. Evidence links point to deterministic cases. The same mechanic can occur in several inventories. Counts describe distinct IDs within each inventory, not a sum of independent mechanics. This is scenario coverage, not a code coverage percentage.

The inventory test checks for missing or duplicate entries. The behavioral assessment comes from reviewing the linked assertions.

The private exports supply 48 ability and rule IDs (44 active, two inactive and two excluded), 14 keywords and three upgrades. The equipped profiles supply 19 explicit trait tags. Numeric profiles, equipment and faction interactions are also listed below. The [parity tests](../../tests/companion.test.cjs) compare both seats, effective stats, gear and instance IDs. The [browser replay](../../tests/acceptance.py) checks synchronization and scoring independently.


## Exported abilities and rules

| Entry | Positive or classification | Control | Evidence |
|---|---|---|---|
| `ab_loudspeakers` | Moves eligible allies toward a nearest visible enemy | Out-of-range models excluded, no visible enemy permits free routing | [support 81](../../tests/support.test.cjs#L81), [support 93](../../tests/support.test.cjs#L93), [support 121](../../tests/support.test.cjs#L121) |
| `ab_layingonhands` | Heals self and allies, critical healing capped | Rejects enemy or distant target, no regeneration trigger | [recovery 82](../../tests/recovery.test.cjs#L82), [recovery 125](../../tests/recovery.test.cjs#L125) |
| `ab_mementomori` | First eligible Out replaced before scoring | No repeat on bearer or false kill credit | [proof 29](../../tests/proof.test.cjs#L29), [proof 56](../../tests/proof.test.cjs#L56), [proof 78](../../tests/proof.test.cjs#L78) |
| `ab_quickbursts` | Two separate SMG actions with intervening movement | No third shot or swap to grenade | [weapons 25](../../tests/weapons.test.cjs#L25), [weapons 564](../../tests/weapons.test.cjs#L564) |
| `ab_fixedbayonets` | Lug permits mounted bayonet | Unqualified rifle cannot mount it | [weapons 185](../../tests/weapons.test.cjs#L185), [catalog 99](../../tests/catalog.test.cjs#L99) |
| `ab_fullauto` | Three Bursts or five Full Auto attacks | Reject stale mode, end on Risky miss or Reload | [proof 109](../../tests/proof.test.cjs#L109), [proof 139](../../tests/proof.test.cjs#L139), [proof 167](../../tests/proof.test.cjs#L167), [proof 177](../../tests/proof.test.cjs#L177) |
| `ab_divineaccuracy` | Sacred Geometry grants one ranged die | Base restored on removal, no double import | [builder 193](../../tests/builder.test.cjs#L193), [companion 185](../../tests/companion.test.cjs#L185) |
| `ab_advanceddesign` | Optional Dash bonus, delayed Blood | No self-funding or bonus on unequipped Shrine | [terrain-actions 72](../../tests/terrain-actions.test.cjs#L72), [terrain-actions 151](../../tests/terrain-actions.test.cjs#L151) |
| `ab_grindtodust` | Separate attack after mace and wheel | Reject repeats, wrong base, LOS or status | [terrain-actions 102](../../tests/terrain-actions.test.cjs#L102), [terrain-actions 115](../../tests/terrain-actions.test.cjs#L115) |
| `ab_enforcedorthodoxy` | Stands eligible allies in radius | Outside allies unaffected, no repeat | [support 60](../../tests/support.test.cjs#L60), [support 143](../../tests/support.test.cjs#L143) |
| `ab_whipofgod` | Friendly melee kill banks morale dice | No unarmed use, enemy reduction or nonlethal credit | [support 102](../../tests/support.test.cjs#L102), [support 130](../../tests/support.test.cjs#L130) |
| `ab_pathofrightousness` | Global exemption regardless of distance | Remove last eligible source to restore directed Dash | [support 69](../../tests/support.test.cjs#L69) |
| `ab_liquidfire` | Critical bypasses armour | Ordinary hit retains armour, Fire applies to both | [weapons 491](../../tests/weapons.test.cjs#L491) |
| `ab_fanfare` | Bearer and friendly at four inches | No stacking, enemy, Out or beyond range | [terrain-actions 72](../../tests/terrain-actions.test.cjs#L72), [terrain-actions 172](../../tests/terrain-actions.test.cjs#L172), [support 143](../../tests/support.test.cjs#L143) |
| `ab_blessedstigmata` | Regeneration grants Blessing | No gain for ordinary healing or above cap | [recovery 67](../../tests/recovery.test.cjs#L67), [recovery 82](../../tests/recovery.test.cjs#L82) |
| `ab_agile` | Nun Dash, jump, dive and climb receive bonus | No unrelated Risky bonus | [terrain-actions 89](../../tests/terrain-actions.test.cjs#L89), [terrain-actions 160](../../tests/terrain-actions.test.cjs#L160), [terrain-actions 222](../../tests/terrain-actions.test.cjs#L222) |
| `ab_unwieldy` | Primary flail retains bonus | Off hand loses bonus | [weapons 166](../../tests/weapons.test.cjs#L166) |
| `ab_maddash` | Prisoner Dash gains one die | Generic Risky check unchanged | [weapons 382](../../tests/weapons.test.cjs#L382), [weapons 622](../../tests/weapons.test.cjs#L622) |
| `ab_feebleflailing` | Prisoner unarmed penalty | Dog and opposing model unaffected | [weapons 382](../../tests/weapons.test.cjs#L382), [weapons 549](../../tests/weapons.test.cjs#L549), [weapons 622](../../tests/weapons.test.cjs#L622) |
| `ab_holdyourfire` | Forces opponent activation with optional partner | Reject obstructed, friendly or activated targets | [support 19](../../tests/support.test.cjs#L19) |
| `rl_noretreat` | Forced displacement allowed | Voluntary and spoofed exits blocked | [fireteams 128](../../tests/fireteams.test.cjs#L128), [weapons 453](../../tests/weapons.test.cjs#L453) |
| `ab_strengththroughpain` | Blood increases Fight dice and protects spend | Dash still allows opponent decision | [weapons 248](../../tests/weapons.test.cjs#L248) |
| `ab_channelledsorrow` | Off-hand hit leads to D3 movement and reactions | No main hand or injury, failed crossing stops | [weapons 274](../../tests/weapons.test.cjs#L274), [weapons 317](../../tests/weapons.test.cjs#L317), [weapons 417](../../tests/weapons.test.cjs#L417), [weapons 453](../../tests/weapons.test.cjs#L453) |
| `ab_aim` | Sniper gains two dice | Risky failure ends activation, bonus expires | [weapons 513](../../tests/weapons.test.cjs#L513) |
| `ab_absolutefaith` | Protects ranged success | Aim and injury spending stay independent | [recovery 50](../../tests/recovery.test.cjs#L50) |
| `ab_bullseye` | Critical ignores armour | Ordinary hit retains armour | [weapons 223](../../tests/weapons.test.cjs#L223) |
| `ab_mountaineer` | Risky climb bonus stacks with Agile | No Dash or jump bonus | [terrain-actions 89](../../tests/terrain-actions.test.cjs#L89), [terrain-actions 160](../../tests/terrain-actions.test.cjs#L160) |
| `ab_tungstenorichalcumalloyshot` | Extra injury die at half range | No extra die beyond half | [weapons 92](../../tests/weapons.test.cjs#L92), [weapons 564](../../tests/weapons.test.cjs#L564) |
| `ab_steadfast` | Down becomes Minor | Out unchanged | [weapons 223](../../tests/weapons.test.cjs#L223), [weapons 555](../../tests/weapons.test.cjs#L555) |
| `ab_bulky` | Machine Armour uses D3 | Reject excessive reach, ordinary charge still D6 | [weapons 236](../../tests/weapons.test.cjs#L236), [terrain-actions 216](../../tests/terrain-actions.test.cjs#L216) |
| `ab_battlefielddemolition` | First satchel exempt after Move | Second remains Heavy after consumption | [terrain-actions 64](../../tests/terrain-actions.test.cjs#L64), [terrain-actions 139](../../tests/terrain-actions.test.cjs#L139) |
| `ab_fortifyeng` | Cover persists through End | No stacking, failure or movement retention | [terrain-actions 34](../../tests/terrain-actions.test.cjs#L34), [terrain-actions 127](../../tests/terrain-actions.test.cjs#L127) |
| `ab_ballisticboxarmour` | Blast protection even through Ignore Armour | Other damage sources remain independent | [recovery 24](../../tests/recovery.test.cjs#L24) |
| `ab_shovel` | Open deployment grants cover and two-hand option | Difficult deployment or departure removes benefit | [terrain-actions 18](../../tests/terrain-actions.test.cjs#L18), [terrain-actions 34](../../tests/terrain-actions.test.cjs#L34) |
| `ab_heavyexplosive` | Satchel consumed on miss | No use next turn, undo restores | [weapons 103](../../tests/weapons.test.cjs#L103), [weapons 201](../../tests/weapons.test.cjs#L201) |
| `ab_shockcharge` | Higher D6 in either order | Ordinary unit rolls one die | [terrain-actions 53](../../tests/terrain-actions.test.cjs#L53), [terrain-actions 216](../../tests/terrain-actions.test.cjs#L216) |
| `ab_assaultdrill` | First qualifying melee Heavy exempt | Second remains Heavy | [terrain-actions 64](../../tests/terrain-actions.test.cjs#L64) |
| `ab_teethandclaws` | Weaponless dog gains attack | No duplicate Unarmed or grant without source | [weapons 306](../../tests/weapons.test.cjs#L306), [weapons 615](../../tests/weapons.test.cjs#L615) |
| `ab_packloyalty` | Dog copies owner faction | No enemy, self, Elite or Tough transfer | [weapons 358](../../tests/weapons.test.cjs#L358), [weapons 538](../../tests/weapons.test.cjs#L538) |
| `ab_fourpaws` | Dog Dash, jump and climb gain one die | Generic Risky roll unchanged | [weapons 248](../../tests/weapons.test.cjs#L248), [weapons 549](../../tests/weapons.test.cjs#L549), [terrain-actions 185](../../tests/terrain-actions.test.cjs#L185) |
| `ab_brigadedog` | Borrow carrier item after passing nearby | No carrier shooting or next activation retention | [weapons 257](../../tests/weapons.test.cjs#L257), [weapons 339](../../tests/weapons.test.cjs#L339) |
| `rl_gloryhounds` | First two dog deeds doubled across the warband | Third ordinary, no VP inflation | [weapons 294](../../tests/weapons.test.cjs#L294), [weapons 645](../../tests/weapons.test.cjs#L645) |
| `ab_onwardschristiansoldiers` | Aura prevents Fear at boundary | Wrong faction or lost source receives no benefit | [support 37](../../tests/support.test.cjs#L37), [recovery 107](../../tests/recovery.test.cjs#L107) |
| `ab_godiswithus` | Blessing on self or ally at six inches | Cap, range and Risky failure enforced | [support 49](../../tests/support.test.cjs#L49) |

## Noncombat and inactive export entries

| Entry | Positive or classification | Control | Evidence |
|---|---|---|---|
| `ab_awaited` | Conditional on absent Martyrdom Device | No combat action | [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |
| `ab_trenchmole` | Optional ID retained, neither Yeoman purchased it | No infiltration | [terrain-actions 18](../../tests/terrain-actions.test.cjs#L18), [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |
| `ab_demineengineer` | Excluded | No Defuse Mine action | [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |
| `ab_setmineengineer` | Excluded | No Set Mine action | [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |
| `kw_negate_kw_mined` | Metadata | No mine system | [recovery 118](../../tests/recovery.test.cjs#L118) |
| `kw_unpromotable` | Campaign classification | No action | [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |
| `kw_limitedpotential` | Deferred campaign rule | No action | [terrain-actions 198](../../tests/terrain-actions.test.cjs#L198) |

## Keywords and upgrades

| Entry | Positive or classification | Control | Evidence |
|---|---|---|---|
| `kw_antioch` | Faction eligibility and transfer | Other factions excluded | [support 37](../../tests/support.test.cjs#L37), [weapons 538](../../tests/weapons.test.cjs#L538) |
| `kw_pilgrim` | Directed Dash with visible enemy | Global exemption or no visible enemy | [support 69](../../tests/support.test.cjs#L69), [support 93](../../tests/support.test.cjs#L93) |
| `kw_elite` | Elite exemption | Non-Elite constrained without source | [support 69](../../tests/support.test.cjs#L69) |
| `kw_leader` | Standing leader bonus | No stacking or unavailable leader | [support 143](../../tests/support.test.cjs#L143), [support 165](../../tests/support.test.cjs#L165) |
| `kw_tough` | First eligible Out replacement | No second use or extra Memento replacement | [recovery 135](../../tests/recovery.test.cjs#L135), [proof 69](../../tests/proof.test.cjs#L69) |
| `kw_strong` | One-hand reduction and Heavy exemption | Cumbersome stays two hands | [weapons 526](../../tests/weapons.test.cjs#L526) |
| `kw_negate_kw_heavy` | Exempts Heavy | Does not reduce hands | [weapons 526](../../tests/weapons.test.cjs#L526), [weapons 145](../../tests/weapons.test.cjs#L145) |
| `kw_fear` | One melee penalty | Immunity prevents it | [recovery 107](../../tests/recovery.test.cjs#L107) |
| `kw_negate_kw_fear` | Intrinsic immunity | No unrelated armour or Fire protection | [recovery 107](../../tests/recovery.test.cjs#L107), [weapons 584](../../tests/weapons.test.cjs#L584) |
| `kw_negate_kw_shrapnel` | Suppress extra Shrapnel | Fire and normal injury remain | [recovery 43](../../tests/recovery.test.cjs#L43), [weapons 584](../../tests/weapons.test.cjs#L584) |
| `kw_regenerate_1` | May remove one marker per activation | No repeated use or false healing trigger | [recovery 67](../../tests/recovery.test.cjs#L67), [recovery 82](../../tests/recovery.test.cjs#L82) |
| `up_gunsblazing` | Two distinct pistols | No third action or reuse | [weapons 53](../../tests/weapons.test.cjs#L53), [weapons 67](../../tests/weapons.test.cjs#L67), [weapons 156](../../tests/weapons.test.cjs#L156), [weapons 564](../../tests/weapons.test.cjs#L564) |
| `up_machinearmour` | Discounted swap and D3 charge | Invalid base and replacement rejected | [builder 136](../../tests/builder.test.cjs#L136), [builder 164](../../tests/builder.test.cjs#L164), [weapons 236](../../tests/weapons.test.cjs#L236) |
| `up_trenchdog_fireteam` | Separate extra partner choice | No wrong owner or forced joint activation | [weapons 358](../../tests/weapons.test.cjs#L358), [fireteams 14](../../tests/fireteams.test.cjs#L14) |

## Profile traits

| Entry | Positive or classification | Control | Evidence |
|---|---|---|---|
| `assault` | Shoot after Charge | Other weapon blocked, action count retained | [weapons 606](../../tests/weapons.test.cjs#L606), [weapons 156](../../tests/weapons.test.cjs#L156) |
| `consumable` | Remove used satchel | No reset at turn change | [weapons 103](../../tests/weapons.test.cjs#L103), [weapons 201](../../tests/weapons.test.cjs#L201) |
| `critical` | Two extra dice on critical | No extra on ordinary hit | [weapons 503](../../tests/weapons.test.cjs#L503) |
| `cumbersome` | Two melee hands | No Strong reduction | [weapons 185](../../tests/weapons.test.cjs#L185), [weapons 526](../../tests/weapons.test.cjs#L526) |
| `deadly` | Wheel keeps three | Greatsword remains ordinary | [weapons 83](../../tests/weapons.test.cjs#L83), [weapons 503](../../tests/weapons.test.cjs#L503) |
| `fire` | Extra marker after injury | Independent of armour and Shrapnel | [weapons 491](../../tests/weapons.test.cjs#L491), [recovery 24](../../tests/recovery.test.cjs#L24) |
| `fumble` | Roll of two hits thrower | Roll of four misses | [weapons 594](../../tests/weapons.test.cjs#L594) |
| `heavy` | Move and fire conflict | Exemption scoped to eligible bearer or item | [weapons 145](../../tests/weapons.test.cjs#L145), [weapons 526](../../tests/weapons.test.cjs#L526), [terrain-actions 64](../../tests/terrain-actions.test.cjs#L64) |
| `ignoreArmour` | Armour bypassed | Box protection remains | [weapons 103](../../tests/weapons.test.cjs#L103), [weapons 223](../../tests/weapons.test.cjs#L223), [recovery 24](../../tests/recovery.test.cjs#L24) |
| `ignoreCover` | Cover penalty removed | Blocked LOS stays blocked | [terrain-actions 127](../../tests/terrain-actions.test.cjs#L127) |
| `ignoreLongRange` | War-Cross avoids distance penalty | Still range limited, rifle penalized | [weapons 635](../../tests/weapons.test.cjs#L635) |
| `innate` | Mandatory gear present | Missing mace or armour warns, invalid Bell or Capirote rejected | [builder 184](../../tests/builder.test.cjs#L184), [builder 148](../../tests/builder.test.cjs#L148), [builder 213](../../tests/builder.test.cjs#L213) |
| `pistol` | Single melee substitution | No automatic follow-up | [weapons 67](../../tests/weapons.test.cjs#L67), [weapons 156](../../tests/weapons.test.cjs#L156) |
| `reload` | Ends after Full Auto | Bursts retains activation | [proof 167](../../tests/proof.test.cjs#L167), [proof 177](../../tests/proof.test.cjs#L177) |
| `risky` | Failure ends activation | Normal misses or forced checks preserve attacker | [proof 167](../../tests/proof.test.cjs#L167), [terrain-actions 34](../../tests/terrain-actions.test.cjs#L34) |
| `scatter` | Opponent selects legal point | Wrong seat or stale selection blocked | [weapons 103](../../tests/weapons.test.cjs#L103) |
| `shotgun` | Long range changes injury | Success unchanged | [weapons 92](../../tests/weapons.test.cjs#L92), [weapons 564](../../tests/weapons.test.cjs#L564) |
| `shrapnel` | Frag grants extra tag | Helmet negates it | [recovery 43](../../tests/recovery.test.cjs#L43), [weapons 594](../../tests/weapons.test.cjs#L594) |
| `unwieldy` | Primary attack bonus | No off-hand bonus | [weapons 166](../../tests/weapons.test.cjs#L166) |

## Faction rules and derived mechanics

| Entry | Positive or classification | Control | Evidence |
|---|---|---|---|
| Wear and Tear | Four markers for 999D | No repeated recipient while eligible unmarked allies remain | [fireteams 14](../../tests/fireteams.test.cjs#L14), [fireteams 55](../../tests/fireteams.test.cjs#L55) |
| Fireteams | Disjoint pairs, switching and joint end | Invalid pairs and stale requests rejected | [fireteams 14](../../tests/fireteams.test.cjs#L14), [fireteams 116](../../tests/fireteams.test.cjs#L116), [weapons 358](../../tests/weapons.test.cjs#L358) |
| Concentrated Attack | Repeated standing discount after teammate hit | No miss, same shooter, separate or different target credit | [fireteams 83](../../tests/fireteams.test.cjs#L83), [fireteams 102](../../tests/fireteams.test.cjs#L102), [fireteams 141](../../tests/fireteams.test.cjs#L141) |
| Block | Charged bearer through turn end | No other bearer, pistol substitution or next turn carryover | [weapons 392](../../tests/weapons.test.cjs#L392), [weapons 440](../../tests/weapons.test.cjs#L440) |
| Automatic | Profile count and follow-up | No extra shots | [weapons 53](../../tests/weapons.test.cjs#L53), [proof 109](../../tests/proof.test.cjs#L109) |
| Blast | Primary and splash | No critical splash or blocked victim | [weapons 114](../../tests/weapons.test.cjs#L114), [weapons 175](../../tests/weapons.test.cjs#L175) |
| Held and Shield Combo | Legal shield and polearm | Extra hands warn | [builder 201](../../tests/builder.test.cjs#L201) |
| Bayonet Lug | Eligible rifle or Prophet SMG | Unsupported mount rejected | [catalog 99](../../tests/catalog.test.cjs#L99), [weapons 185](../../tests/weapons.test.cjs#L185) |
| Cover | Terrain or granted source | No double counting | [terrain-actions 34](../../tests/terrain-actions.test.cjs#L34), [terrain-actions 127](../../tests/terrain-actions.test.cjs#L127) |
| Blood and Blessing | Staged spend and Bloodbath | Invalid owner, insufficient cost and undo | [recovery 50](../../tests/recovery.test.cjs#L50), [engine 30](../../tests/engine.test.cjs#L30), [engine 31](../../tests/engine.test.cjs#L31), [engine 33](../../tests/engine.test.cjs#L33) |
| Armour and shields | Final protection applied once | Second source cannot double count | [recovery 43](../../tests/recovery.test.cjs#L43), [recovery 154](../../tests/recovery.test.cjs#L154) |
| Iron Capirote | Innate Fear and Shrapnel protection | No Fire immunity | [weapons 584](../../tests/weapons.test.cjs#L584), [builder 184](../../tests/builder.test.cjs#L184) |
| Morale | Below half of deployed models | No reserves or equality trigger | [support 154](../../tests/support.test.cjs#L154), [support 165](../../tests/support.test.cjs#L165), [support 184](../../tests/support.test.cjs#L184) |
| Legacy-only controls | Focused Fire, Dangerous, Despatch and Treat | Manifold Blessings remains metadata | [weapons 40](../../tests/weapons.test.cjs#L40), [weapons 76](../../tests/weapons.test.cjs#L76), [weapons 166](../../tests/weapons.test.cjs#L166), [recovery 91](../../tests/recovery.test.cjs#L91), [recovery 118](../../tests/recovery.test.cjs#L118) |
