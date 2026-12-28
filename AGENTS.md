# Development notes
This is an original, unofficial rules-assisted virtual tabletop. Keep all work focused on a configurable tabletop helper, not recreating a commercial game's art, lore, official assets or rulebook. Never add the user's private rulebook or external protected material to this repository.

- Run `npm test` before each commit. No runtime npm dependencies.
- `engine.cjs`: deterministic-with-injected-RNG action logic and authoritative dice decisions.
- `room.cjs`: action checkpoints and undo coordination; revisions must always increase, even when reverting mutations.
- `server.cjs`: room isolation, stale-command protection and SSE broadcasting.
- `public/index.html`: shared role-aware prompts and board UI.
- `public/geometry.js`: movement, range and approximate visibility.
- For every new dice-requiring action, use the same staged process: opponent marker decision before a model's Success Roll, then player's explicit roll. Use the existing injury sequence after eligible attacks.
- Add automated tests for state transitions, marker limits, invalid actor or stage, stale requests, and undo. Keep unsupported effects manual and clearly labeled.
- No trusted authentication or persistent save is implemented. Player side selection is coordination for friendly games, not security.
