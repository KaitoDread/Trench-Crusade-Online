# Where to change the tabletop

Baseline `59dc720`. See [PROJECT.md](PROJECT.md) for startup and the full module map.

| Workflow | Current path | Planned change |
|---|---|---|
| Load a warband | `data/resolve.cjs` → `src/presets.cjs` → `server.cjs` → Warbands in `public/index.html` | Default reserves and validated loadBand share the resolver. Keep v1 drafts editable. |
| Import a draft | `public/companion.js` → editor → `loadBand` validation in `src/ridge.cjs` | Local snapshot plus per-instance completion fields. Server re-resolves with the shared builder and binds recognized effects only |
| Play an action | Browser command → HTTP in `server.cjs` → `src/room.cjs` → `src/engine.cjs` → SSE | Engine invokes [effect hooks](#effect-hooks) within the existing command |
| Place and score | `public/geometry.js` for measurements, `src/ridge.cjs` for deployment, `src/high-ground.cjs` for objectives | Keep placement and scoring consistent through undo |

Keep draft state local. The room owns history and revisions. Keep injury review separate from pending decisions. Resolve prevention before scoring. Keep camera transforms out of game coordinates.

## Effect hooks

The engine owns validation, RNG, pending rolls, status and scoring. `src/effects.cjs` supplies server-side handlers for those transitions. Tough and Memento Mori use pre-result replacement. Auto Cannon binds its per-item mode choice to a pending key before marker spending. No client selects a handler or supplies its state.

1. Resolve trusted catalog references on each command. Lower priority numbers run first. Stable ties follow actor then target, variant, model, equipment in instance order and upgrades. Referenced abilities and keywords follow their parent. Editable Tough is bound once by the legacy flags. Each source key includes the owner, kind, instance, definition and effect ID.
2. Availability can deny a command. Mode handlers supply the allowed action modes. A selected mode belongs to that pending action. Pre-Success and pre-Injury append ordered dice or adjustment records before marker decisions. Pre-Success can suppress the opponent Blood step. The regeneration hook runs only after the owner chooses to remove Blood at activation start. These records identify hook contributions, while legacy modifiers retain their existing details. Pending keys, source snapshots and server revisions guard separate stages.
3. Pre-result handlers operate on the injury outcome before ordinary status, extra markers and kill scoring. Preserve the rolled result separately. Post-resolution receives the completed roll and its outcome. Manual injury still bypasses automatic resolution.
4. After deployment, handlers can queue owner choices on pending before priority selection. Joint activation can hold members and hit history for the activation. These extension points have synthetic tests only. No setup choices or joint play are enabled.
5. Use `memory(owner, source, scope)` for JSON-safe per-instance data. Activation end clears activation and joint state. Turn and battle boundaries additionally clear shorter scopes. Room snapshots restore all scopes and prompt data together. Manual Tough edits synchronize consumption with the legacy flags. Memento Mori consumption is battle memory. Auto Cannon selection lives on the pending shot, then the active volley through final injury. Reviews retain the mode and the applied and raw injury results.

See [catalog extension notes](../data/README.md) and `tests/effects.test.cjs` for isolated handler tests. The HTTP integration test injects deterministic dice in a disposable server process and checks both SSE streams through injury review and agreed Undo.
