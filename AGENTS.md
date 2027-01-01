# Codex instructions

Original, unofficial tabletop helper. Do not copy protected assets, rulebooks, lore, private exports or credentials into Git.

## Start each task

1. Check git status, branch, current code and relevant tests. Use code and tests to verify implementation status.
2. For v0.18, read only the requested heading in [execution plan](docs/v0.18/ROADMAP.md) and its [progress row](docs/v0.18/PROGRESS.md). Do not reread completed batches or the entire documentation set. Locate sections by heading or rule ID (e.g. `rg -n`).
3. Use the relevant local skill below. Read its SKILL.md once for the task. Do not invoke unrelated skills or assume missing ones exist.
4. Test the change. Update the relevant progress row only when batch status or evidence changes.

## Decision Policy

- Treat explicit user requirements and approved gameplay rulings as binding. Never silently override a ruling or expand scope. Distinguish preferences, fallback defaults, proposals and open questions from requirements.
- Resolve ambiguity using code, tests and approved decisions. For low-risk, reversible design and implementation choices, pick the best fit for project vision, maintainability and existing architecture. Briefly explain why and proceed.
- Ask only when competing interpretations materially affect gameplay, compatibility, architecture, security or irreversible changes. Continue unaffected work while waiting.
- Record consequential decisions in the relevant canonical document. Put approved rulings in [decisions](docs/DECISIONS.md) with their scope and flag uncertainties.

## Read on demand

| Task | Relevant documentation (targeted sections) | Skill |
|---|---|---|
| Documentation audit or maintenance | Affected sections and supporting code/tests | [$trench-docs](.agents/skills/trench-docs/SKILL.md) |
| Current architecture / setup | [PROJECT.md](docs/PROJECT.md), [architecture](docs/ARCHITECTURE.md) | As needed |
| Catalog, importer, builder, pricing | [data guide](data/README.md), [equipment](docs/EQUIPMENT.md) | $web-game-foundations |
| Combat, effects, faction mechanics | [implemented rules](docs/IMPLEMENTED-RULES.md), [effect targets](docs/RULES.md), [decisions](docs/DECISIONS.md), [effect hooks](docs/ARCHITECTURE.md#effect-hooks) | [$trench-rules](.agents/skills/trench-rules/SKILL.md) |
| Movement, terrain, LOS or UI | [movement rules](docs/IMPLEMENTED-RULES.md#movement-terrain-and-sight), [design](docs/DESIGN.md) (including [invariants](docs/DESIGN.md#playtest-invariants)) | [$trench-rules](.agents/skills/trench-rules/SKILL.md) or [$trench-ui](.agents/skills/trench-ui/SKILL.md) |
| Testing, reproductions, multiplayer | [testing](docs/TESTING.md), relevant code/tests | [$trench-playtest](.agents/skills/trench-playtest/SKILL.md) |
| Publish/release | [release workflow](.agents/skills/trench-release/SKILL.md) | $trench-release |
| Fixture fidelity / long-term backlog | [rosters](docs/v0.18/ROSTERS.md) / [backlog](docs/ROADMAP.md) only as needed | Relevant skill |

## Catalog and glossary continuity (Batches 06.1–06.2)

Before Batch 07 or catalog/import work, locate `tools/import-catalog.cjs` and `tests/catalog-import.test.cjs`. If absent, recover the published Batch 06.1 commit from main (0d5f94e); do not rebuild. The [data guide](data/README.md#batch-061--review-external-catalog-candidates) describes the local-only review command. Ignored candidates are never active definitions; verify permission, fields and rules before promotion. `data/index.cjs` and its JSON modules are the runtime master. Reuse `public/companion.js`, `public/builder.js`, the shared resolver, equipment instance IDs and effect hooks. No second importer, registry or full faction migration in Batches 07–12. Reuse the existing Auto Cannon mode handler for Batch 07; promote only reviewed, in-scope fields. Report reuse and remaining manual coverage.

Batch 06.2 is published on main (4071ebed). Before adding rule text, locate `data/glossary.json` and `public/glossary.js`; reuse stable IDs and the existing lookup. See [glossary guide](data/README.md#batch-062--shared-rules-glossary) and the [PDF audit](docs/v0.18/GLOSSARY-AUDIT.md). Reference summaries do not implement effects. Keep pending, planned and user-approved rulings distinct from verified 1.1 descriptions. If the user supplies corrections, integrate them into the existing glossary, decisions and relevant effect targets; leave unconfirmed mechanics manual. Never commit private worksheets or source PDFs.

## Invariants

- Keep Node/CommonJS and vanilla browser JS; avoid needless dependencies.
- Server validates actions, actors, stage and revisions; `src/engine.cjs` uses injected RNG. Keep revisions increasing (including Undo), grouped checkpoints, SSE parity and private scenario choices. Side selection is not authentication; public hosting needs access controls.
- Keep player-initiated dice, opponent marker decision before the owner's Success Roll, then existing injury flow. Preserve manual adjudication and approved house rules.
- Use shared inch geometry, true bases and separate camera projection; keep live LOS, confirm/cancel/retry, private deployment previews, accessible action choices and visible kit.
- For movement/terrain/UI changes, consult the targeted [design invariants](docs/DESIGN.md#playtest-invariants) and implemented movement rules. They retain exact dimensions, ledges, camera, drag and layout behavior.

## Verify and publish

Run `npm test` before each commit; add deterministic targeted regressions (boundary, failure, wrong actor/stage, stale request, undo, reset as applicable). For UI/gameplay changes verify actual browser flow, hotseat and both clients as relevant. Report commands/results, coverage changes, limitations, and next batch. Do not claim untested behavior.

No push, release, version bump or unrelated refactor without explicit approval. For publication check remote head, stage only intended files, avoid force-pushing. Preserve gameplay version for docs-only changes; release updates synchronize labels/docs. Workflow-only updates need no restart; restarting the server clears live matches.
