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

Use [RULES.md](RULES.md) for mechanics. A visual preference cannot change distance, marker spending or visibility.

## Review before and after

Test Fit with both roster states, at least one cramped desktop and one large desktop. At 1536 × 885, Move choices should begin within the top 200 pixels. At 390 × 844 verify that the board fits and the controls remain reachable. Check keyboard focus, reduced motion, legible text and adequate contrast. Aim for 4.5:1 for normal text and 3:1 for essential graphical controls. Record any unverified accessibility claims.

Run the [playtest workflow](.agents/skills/trench-playtest/SKILL.md) to capture matching positions. Compare the same seat, camera, zoom and viewport. Report what the player can now see or do, along with any remaining limitations.
