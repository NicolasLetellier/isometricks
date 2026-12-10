# Backlog

Future work, one line each, no plan yet. To start an item: write `SPEC.md` if needed, then
`tasks/plan.md` and `tasks/todo.md`. The line stays here until the plan's wrap-up PR removes it
(CLAUDE.md).

Priority: a line can start with **High:** or **Low:**; a line without a mark is normal priority.
Pick the next item from the highest priority first.

- Add ESLint (CRA linted during dev; Vite doesn't)
- Consider deploying with a GitHub Actions workflow instead of `gh-pages` → `master` (changes the repo's Pages settings)
- Add focused tests for geometry and history, no new dependency needed: turn the sample drawing script (git history `b219264^:tasks/baseline/sample-drawing.js`) into a Vitest + jsdom test of the whole app, from clicks to the byte-exact SVG export (shares the reference with `downloadUtils.test.js`); also exact face `points` strings, half-faces at grid edges, `calculateGridDimensions`, Frame and export viewBox in sync, duplicate face replaced, erase, undo/redo cutting forward history, grid change resetting history, face recolouring, `colorUtils`. Do it before CI on pull requests, so CI runs it from the start. The browser script stays the post-deploy check (runbook step 7)
- Add CI on pull requests (GitHub Actions: `npm ci`, `CI=true npm test`, `npm run build`; nothing checks PRs today)
- Harden the static site: Content-Security-Policy meta tag (possible since the Vite build has no inline script), escape attribute values in the SVG export (defense in depth; colours are already validated). "Enforce HTTPS" is already on in the Pages settings.
- Audit accessibility (never checked; keyboard use of the toolbar and dialogs, contrast, labels)
- **Low:** Fix the dev-only React warning "You provided a `checked` prop to a form field without an `onChange` handler" logged when the grid-size dialog opens (the two preset radios in `src/editor/toolbar/GridSize.jsx` have `checked` but no `onChange`; older than the React upgrade, React 16.10 has the same check; visitors don't see it)
- Wrap the app in `<StrictMode>` (`src/index.jsx`; dev-only double renders and effect remounts to catch impure code; a read of the code on 2026-12-10 found every state updater and the one effect safe to run twice, and `Frame.jsx`'s colour computation adds and removes a temporary `div` during render, which is harmless; then go through the app in dev and check the console)
- Move the drawing-history rules out of `Editor.jsx` into a pure `src/editor/historyUtils.js` (`actualiseStack`, the erase lookup, the forward-history cut, face recolouring), with no behaviour change, to unit-test each rule directly; the flow tests in `App.flow.test.jsx` prove nothing changed
- Fix top faces getting two different `points` strings depending on which half is clicked (found 2026-12-10 by `gridUtils.test.js`, test "KNOWN BUG"): `giveTriangleData` computes the left vertex as `x1 - height` or `x2 + height`, and floating-point rounding differs (e.g. `1.7320508075688772` vs `…774`); 28 of 153 full faces in an 8×14 grid, all top faces. Duplicate and erase detection compare strings for equality, so those faces get stacked twice when redrawn through the other half, and can't be erased by clicking the other half (both confirmed by "KNOWN BUG" tests in `App.flow.test.jsx`). A fix changes stored strings, so check the CLAUDE.md invariant and the sample export
- Fix colours whose alpha isn't one digit, a dot and one digit (found 2026-12-10 by `colorUtils.test.js`, tests "KNOWN BUG"): `colorToRgbParser`'s regex expects `\d\.\d`, so the computed colours of `rgba(…, 0.25)` and of `transparent` (`rgba(0, 0, 0, 0)`) fail to parse (same strings in Chrome). The grid lines then fall back to white and the palette text to black: a `transparent` background shows a white grid on the white layer, which is invisible
