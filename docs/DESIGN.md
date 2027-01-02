# Trench Tabletop design guide

Two friends should be able to resolve an activation while looking at the battlefield. The first questions the screen should answer are **whose choice is it, what can I do, and what will it cost?**

## Screen priorities

| Moment | Keep in view | Show on demand |
| --- | --- | --- |
| Deployment | Current side, budget, private gold base, Confirm and Clear | Kit and scenario notes |
| Selection | Short board ID, highlighted roster entry and inline activation | Full model profile |
| Activation | Name, stats, Blood, Blessing and action tabs at the top right | Equipment, manual adjustments, dice tray and log |
| Movement | Origin, proposed endpoint, distance spent and remaining | Detailed sight changes and alternate paths |
| Ledge or reaction | One compact decision bar, affordable choices and failure effects | Extra rules text |
| Opponent decision | Who acts next and what is pending | History and agreed undo |

Keep setup controls accessible during deployment. During battle, show victory points above the board and camera, ruler, zoom and fullscreen below it. Collapse room settings below player actions. Keep the battlekit in view under ordinary lists of targets and abilities. Open new options under their tab. Preserve scroll during unrelated marker updates. Keep the profile activation fallback when the roster is hidden.

## Visual language

Use the existing CSS variables in `public/index.html` as the source of truth. Keep the dark olive panels, warm ivory text, brass emphasis, muted earth and original flat SVG miniatures. Use serif headings sparingly and a clear sans serif for distances and controls. Preserve the distinction between playable terrain and decorative ground marks. Both starting zones must work for any warband.

| Cue | Current color | Second cue |
| --- | --- | --- |
| Primary action | Brass #d9bc79 | Explicit verb and cost |
| Trial deployment | Gold #ffdb81 | Dashed base and confirmation |
| Blood | Red #9e3027 | Number on the right, named in profile |
| Blessing | Blue #1864bf | Number on the left, named in profile |
| Camera obstruction | Cyan #8ff1ff | Ring and selected profile explanation |

Reserve cyan for camera overlap on the board. Recalculate it after each quarter turn. Keep true sight independent of the camera. Use short IDs in a crowd. Keep Down figures prone and selectable by base. Decorative SVG layers should ignore pointer events.

## Decision patterns

Keep first-match hints local, optional and specific to the current decision. Group exceptions separately and preserve access to manual play.

- Clear legal move on one level → release commits. Shift requests review.
- Ambiguous crossing → show remaining inches, safe and risky choices, failure outcome and a stop option. Keep the landing visible.
- Deployment → preview locally, allow repeated adjustment, send only on confirmation.
- Dice → identify the decision maker, preview the modifier and reveal the result to both players. Keep manual rulings available.
- Invalid input → explain what prevents the action and how to recover. Preserve the previous legal position.

Use [RULES.md](IMPLEMENTED-RULES.md) for mechanics. A visual preference cannot change distance, marker spending or visibility.

## Review before and after

Design for 16:9 monitors first. At 1280 × 720 and 1920 × 1080, use the available width beside the profile for an elevated view of the battlefield. Adapt the Wide camera pitch to the frame while preserving world geometry and pointer accuracy. Test Fit with the overview open and closed. At 1536 × 885, Move choices should begin within the top 200 pixels. At 390 × 844 verify that the board fits and the controls remain reachable. Check keyboard focus, reduced motion, legible text and adequate contrast. Aim for 4.5:1 for normal text and 3:1 for essential graphical controls. Record any unverified accessibility claims.

Run the [playtest workflow](../.agents/skills/trench-playtest/SKILL.md) to capture matching positions. Compare the same seat, camera, zoom and viewport. Report what the player can now see or do, along with any remaining limitations.

## Tactical profiles

Keep one battle stat row next to the model identity and markers. Compact the portrait when an action tab opens. Show costs during roster management and deployment only. Attach traits to the relevant weapon mode. Use text tags for keywords, muted icons for passives and labelled tiles for actions. Give disabled tiles a reason and keep their glossary help reachable by keyboard and touch. Conditional modifiers belong with their action.

Inspection in online battles reads public models without changing the acting model, target, tool or decision. Keep a return control. The Tab overview shows maximum equipped range without movement or legality checks. The instrument ring extends 4″ from the base edge, ignores pointer input and follows source eligibility. Right-click cancels only an active battlefield ruler.

## Playtest invariants

Read this section only for changes that affect movement, maps, deployment,
model dimensions, camera or action-panel behavior. It preserves the previous
AGENTS.md playtest memory; the implemented mechanics remain in docs/IMPLEMENTED-RULES.md.

- High Ground terrain: faction-neutral markings, equivalent left/right lanes and shelter, at least 3″ clearance between independent terrain pieces and at board edge. Joined L-shaped sandbag returns outside deployment; both cross lanes must accommodate 60 mm bases. Orient sandbags for left/right fire. Verify actual sight lines. All objectives, redoubts and deployment ruins remain 3″ high, with no adjacent terraces or towers; lookout ladders are legacy, open-step exception retired.
- Drag and deployment: local preview until confirm; shared snapping; inline roster activation and compact map labels. Clear same-level Move/Dash commits on release; Shift retains preview; crossing, capped move and reaction choices stay explicit. Dropping on an enemy proposes a charge, never an automatic roll.
- Height samples: 25 mm base → 36 mm, 32 → 40, 50 → 70 if used, both 60 mm Anchorites → 100. Retain editable custom heights.
- Fixed horizontal/vertical views, local 90° Q/E turns, top-down exits 3D, refit and recalculate x-ray on turns. Preserve camera-independent LOS, full-base support, actual collision and engagement checks. Decorative terrain cannot affect movement or sight; Down figures are prone with only the base clickable.
- Mid-action choices: compact on-board decision bar for ledges, movement and Free Strikes; keep map visible, allowance, consequences, alternatives and Undo. Preserve opponent ownership and explicit rolls. Action choices above reference text; verify desktop heights 720 and 885 pixels.
- Shared ledge house rule for Move/Dash/Disengage: stop, 6″ safe crossing or 3″ risky Climb either direction; optional 0″ risky Jump down. Failed Climb stays at starting ledge; failed Jump lands Down; both end activation. Clear descent alignment up to 0.35″ still allows the full 6″ safe option without waiving collision or engagement checks. See [shared ledge rules](IMPLEMENTED-RULES.md#shared-ledge-house-rules).
