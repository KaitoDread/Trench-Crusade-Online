---
name: trench-release
description: Verify a Trench Tabletop change, prepare a release or publish an authorized update to the game repository.
---

Use AGENTS.md and only the current progress row / relevant release notes. Check git status and upstream history. Preserve unrelated work and never overwrite a newer remote.

1. Classify the change. Synchronize package.json, visible labels and documentation for gameplay changes. Keep the gameplay version for workflow-only updates.
2. Run `npm test`. Use trench-playtest for UI or multiplayer changes and trench-rules for rule changes. Investigate failures before publishing.
3. Inspect `git diff --check`, then stage only intended files. Inspect `git diff --cached --stat` and the actual staged patch for private material, credentials, generated captures or third-party tools.
4. For authorized publication, compare the target branch on origin with the starting commit, reconcile any new changes, retest if needed, then commit and push without force. Verify the remote hash.
5. Report version, commit, tests actually run, remaining limitations and update steps. Explain that restarting the in-memory server clears matches. Workflow-only updates need no restart.
