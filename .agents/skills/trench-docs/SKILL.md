---
name: trench-docs
description: Audit or update Trench repository documentation, agent instructions and source maps against code, tests and approved decisions.
---

1. Start with the AGENTS.md reading map and Decision Policy. Locate the affected heading, rule ID or batch row. Follow only links needed to check the claim.
2. Before editing, compare each claim with its source. Trace behavior from the entry point to the implementation and a relevant test. Check failure paths and exceptions. Flag contradictions, ambiguous wording, stale claims and repeated instructions. Report missing evidence without inferring implementation or approval.
3. Edit the smallest authoritative section. Preserve project intent, constraints and edge cases. Where intent is established, specify the condition, action and observable result. Label suggested changes as proposals and unresolved questions as open. Flag deviations from approved rulings without changing gameplay.
4. Keep each requirement in one place. Link to it from other documents.

| Subject | Owner |
|---|---|
| Player setup and play | README.md |
| Concise agent workflow and routing | AGENTS.md |
| Architecture and code map | PROJECT.md |
| UX and interaction invariants | DESIGN.md |
| Approved rulings and scope | docs/DECISIONS.md |
| Batch scope and sequence | docs/v0.18/ROADMAP.md |
| Batch status and evidence | docs/v0.18/PROGRESS.md |

Resolve PROJECT and DESIGN through the reading map. Distinguish the long-term backlog from batch plans.

5. Verify source maps from the repository root. Check file paths, symbols, test names and commands against the working tree. Resolve Markdown links from the containing file and confirm anchors. After moves, search for stale paths in instructions and examples.
6. Review the diff for scope and duplicate requirements. Follow AGENTS.md verification guidance. Report corrections, checks and remaining discrepancies with source locations.
