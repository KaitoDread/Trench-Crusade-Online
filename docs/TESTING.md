# Batch verification

Run `npm test` from the root. Use injected dice for reproducible checks.

| Change | Test file | Check |
|---|---|---|
| Effects and movement | engine.test.cjs | Eligibility, exact boundary, failure, cost, consumption, reset, undo |
| Room commands | integration.test.cjs | Both seats, stale revisions, wrong actor, reconnect, SSE parity |
| Editor and input | preview.test.cjs | Draft recovery, duplicate items, cancellation and action choices |
| Scenario | high-ground.test.cjs | Deployment, private priorities, score and prevented eliminations |

For visible changes run `python browser_smoke.py` in a disposable environment and check the affected flow in a real browser. Include hotseat and separate clients.

For each required rule record the ID, source, expected behavior, status and test reference. Separate metadata and the two excluded mine actions from automated effects. Record untested cases explicitly in [progress](v0.18/PROGRESS.md). See Batch 12 for final acceptance.
