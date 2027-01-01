# v0.18 progress

Start with 00. Audit existing code before assigning implementation credit. Record a test or commit and any outstanding issue per row. Use pending, in progress, blocked or verified. URL retrieval can remain blocked independently.

| Batch | Status | Evidence or blocker |
|---|---|---|
| 00 — Freeze rules and prepare fixtures | Verified | [Audit](BATCH00.md) · Both local fixtures pass, 18 models, 11 templates, 32 items, 39 abilities (2 excluded), 13 keywords and Gunslinger. U settled Dash timing and stacking, Anchorite Charge and 40 mm base height. Local R1.1 and [source checks](../RULES.md#batch-00-source-checks) recorded. Red Brigade page unavailable, U governs. Engineer and Priest targets need independent verification before implementation. Planning only. |
| 01 — Data catalog and schema | Verified | [Catalog v1](../../data/README.md) · catalog.test.cjs and npm test passed 183/183 including legacy preset loading. Local check01 compared 18 units against both exports with public Castigator label. No runtime migration, legality checks or executable effects. Browser draft recovery was not exercised. |
| 02 — Migrate presets and roster resolution | Verified | [Resolver](../../data/README.md#deployment-adapter) · 196/196 tests passed. Local check02 matched 703595 (7/997D) and 707674 (11/968D) on both seats. Tested both caps, per-copy identity, Undo, retained Say It With Me Dash and OP. Chrome smoke passed hotseat, two clients and same-name v1 draft recovery. Legacy primary weapon controls remain. Secondary ranged choices, alternate modes and upgrade actions still need manual resolution. |
| 03 — Shared effect resolution hooks | Verified | [Engine hooks](../ARCHITECTURE.md#effect-hooks) · 205/205 tests and Chrome hotseat/two-seat smoke passed. Tough parity covers replacement before scoring, independent Fire, manual correction, state expiry, stale commands and grouped Undo on two SSE clients. Other hook families exercised with test-only definitions. No new modes, Memento Mori, Fireteams or deployment choices enabled. |
| 04 — Proof slice — Memento Mori and Auto Cannon | Verified | 215/215 npm tests, including proof.test.cjs for replacement, prevented diving VP, Fire, second Out, reset, both modes, stale item, refunds, Reload and grouped Undo. Chrome check_cannon passed with two seats, reconnect, cancel, injury review, stop, agreed Undo and Risky failure. Full smoke passed. Requires catalog-bound profiles. Legacy imports remain manual. |
| 05 — Manual warband builder | Verified | 223/223 npm tests. builder.test.cjs compares both sides, costs, kit and profiles, 700D placement, validation and independence. Chrome check_catalog_builder built 11/968D manually at 720px and edited 7/997D from the snapshot at 885px. Both saved, reloaded and loaded into reserves. Hover, keyboard, touch, v1 export/restore and full smoke passed. Local check02 matched both exports on A/B. [Limits](../../data/README.md#manual-drafts) include agreed custom prices, manual wider faction legality and one active ranged profile. |
| 05.1 — Pricing and armouries | Verified | Pacific Rim retains 703595 and legacy bindings. 119 offers, 11 templates, 56 additional manual items, two upgrades. All 18 costs matched. 226 tests and full Chrome smoke passed including 720/885, manual entry persistence, warnings and deployment. Manual rules, campaign checks and unsupported profiles remain player-resolved. Expand templates after UI and gameplay polish. |
| 06 — Trench Companion JSON importer | Verified | 236/236 npm tests including both private snapshots on A and B, preset and builder field/effect parity, changed Priest, mixed coverage, unknown IDs, campaign records, manual weapons, invalid values and isolated reimport. Chrome smoke passed at 720/885 with file review, save, reload, two-seat load and replacement before placement. Unknown rules remain manual. One active gun and two blades, 24 models and existing room command size limit. |
| 06.1 — External catalog review pipeline | Verified (tooling only) | [Catalog review](../../data/README.md#batch-061--review-external-catalog-candidates). Converter reviewed 527 definitions, 340 offers, 157 recruitment rows; 53 typed matches, 16 direct field-conflict rows. Five synthetic tests passed; npm test 239 pass, 0 fail, 2 skipped (private exports absent). No active catalog edits, new effects, UI changes or upstream content committed. All candidates need review before promotion. |
| 06.2 — Centralized glossary | Verified (reference layer) | [Glossary](../../data/README.md#batch-062--shared-rules-glossary): 94 entries — 55 [PDF audit](GLOSSARY-AUDIT.md) summaries, 37 [project approvals](../DECISIONS.md#ruling-consolidation), two deferred mines. 248 tests passed locally, including adjusted import and equipment grants. Browser/Node asset parity and simulated guide checks pass. Chromium executable missing in this environment; real browser smoke remains pending. No executable effect changes or external prose. Follow-up audit below. |
| 07 — Weapon profiles and weapon actions | Pending audit | — |
| 08 — Injury, defense and recovery | Pending audit | — |
| 08.1 — Tactical UI and model profiles | Browser verified | [Tactical checks](../../tests/tactical_ui.py) cover hotseat and two seats, inspection, ruler, ranges, Fanfare and glossary input. Chrome smoke passed at desktop and mobile sizes. Private 709601 uses 40 × 50 mm for both new models, a single 48″ rifle shot and +1 melee profiles. Crimson Communicant automation remains deferred. |
| 09 — Deployment, movement and terrain actions | Pending audit | — |
| 10A — Post-deployment choices and Fireteam rules | Pending audit | — |
| 10B — Support actions, auras and Pilgrim rules | Pending audit | — |
| 11 — Optional authorized warband URL import | Pending audit | — |
| 12 — Full regression and two-roster acceptance | Pending audit | — |

### Reference audit follow-up

- 07 — Preserve tested Auto Cannon modes (proof tests). Gunslinger remains manual.
- 08 — Ballistic Box Armour is manual. Test the independent Shrapnel die reduction through Ignore Armour. Keep the existing Memento Mori binding.
- 09 — Check the 3″ edge rule against the engine’s separate lookout ladder exception. Agile already modifies movement checks. Advanced Design and Grind To Dust remain manual.
- 10A — Setup allocations, locked pairs and joint hit history still need battle state.
- 10B — Check Castigator loss and Shrine scope. Loudspeakers movement is manual. Restrict the legacy instrument aura to friendlies.
- Import — Builder computes Sacred Geometry from base Ranged. Companion retains final values. Keep unadjusted or ambiguous imports under manual review.

## Handoff for the next Codex session

Batch 06.1 is complete as tooling, not broad catalog coverage. Batch 06.2 centralizes reference text in data/glossary.json; extend it instead of adding UI or geometry description maps. Do not treat glossary text as executable effects. Before Batch 07, check the continuity gate in AGENTS.md and use the existing catalog, resolver and effect hooks. If the converter is missing from the current branch, integrate the existing Batch 06.1 branch rather than recreating it.

## Legacy Companion import fix · v0.17.1

Verified independently of Batches 02 and 06. Tanz model 2 failed on a 52-character type. Nun types also exceeded 48. Blood model 11 exposed an embedded comma in the Cleric ability. The importer and loadBand now share identity validation. Types allow 128 characters, custom names retain 48 and an unnamed model can display its full type. External model IDs survive draft edits separately from room IDs. The Cleric ability stays intact through the comma-separated editor.

On main, npm test passed 185/185 including duplicate, boundary and malformed input checks. Disposable Chrome preview, edit and load passed for Tanz (7 at 1280×720) and Blood (11 at 1280×885), including both Anchorites and repeated Engineers. Full browser smoke passed before and after. No blockers for these two files. Legacy size defaults, manual weapon review, other comma-containing items and unsupported effects remain unchanged. Private inputs and captures stay local.
