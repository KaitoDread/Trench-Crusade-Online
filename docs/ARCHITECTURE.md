# Where to change the tabletop

Baseline `59dc720`. See [PROJECT.md](../PROJECT.md) for startup and the full module map.

| Workflow | Current path | Planned change |
|---|---|---|
| Load a warband | `bands.json` → `presets.cjs` → `server.cjs` → Warbands in `public/index.html` | Resolve catalog IDs into fresh model and item instances |
| Import a draft | `public/companion.js` → editor → `loadBand` validation in `ridge.cjs` | Share validation and resolution with manual drafts |
| Play an action | Browser command → HTTP in `server.cjs` → `room.cjs` → `engine.cjs` → SSE | Add validated choices and ordered effect handlers |
| Place and score | `public/geometry.js` for measurements, `ridge.cjs` for deployment, `high-ground.cjs` for objectives | Keep placement and scoring consistent through undo |

Keep draft state local. The room owns history and revisions. Keep injury review separate from pending decisions. Resolve prevention before scoring. Keep camera transforms out of game coordinates.
