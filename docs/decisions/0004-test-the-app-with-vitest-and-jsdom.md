# 0004: Test geometry and history with Vitest + jsdom, through the app's UI

## Status
Accepted

## Date
2026-12-10

## Context
Until now the tests were a smoke test and one byte-exact export test. The easy-to-break parts of the app
(CLAUDE.md invariants) went unchecked:
- face `points` strings, which duplicate and erase detection compare for equality;
- half faces at the grid edges, the `faces*2+2` grid height, the viewBox shared by the frame and the export;
- the drawing history: duplicates, erase, undo/redo and the forward-history cut, the reset on grid change, recolouring.

The two upgrades (gh-pages, React) were checked with a browser script that replays a sample drawing and
compares the export with the CRA-era reference (`b219264^:tasks/baseline/sample-drawing.js`), by hand, in Chrome.
The history rules live inside the `Editor` component and are not exported.

## Decision
- **Vitest + jsdom only, no new dependency.** Unit tests next to `gridUtils.js` and `colorUtils.js`. App
  tests in `src/App.flow.test.jsx` render `<App />` with `createRoot` + `act` and drive it like a user (the browser
  script's click and input technique). They read the drawn faces from the DOM and the export from a mocked `saveAs`.
- **The browser script became a test**: the sample drawing scenario checks the drawing after each step and ends with the
  872-byte reference export. The reference lives in `src/editor/sampleDrawing.fixture.js`, shared with
  `downloadUtils.test.js` (the app doesn't import it, so the build is unchanged).
- **History rules are tested through the UI**, one `it` per rule. Moving them into a pure `historyUtils.js` to unit-test them
  is a separate backlog item (it changes app code).
- **Granular tests:** one `describe` per function or behaviour, one `it` per case (`it.each` tables), so a failure names
  the exact case or step.
- **The tests record today's behaviour.** Expected face strings are copied from the current output and tied to the
  CRA-era export (its four faces must equal the computed faces of the triangles the script clicked).
- **Bugs found are pinned, not fixed:** a test named "KNOWN BUG" asserts today's behaviour with a comment, and the bug is
  in the backlog. Fixing it means flipping that test.
- **Each new test file was checked by breaking the code on purpose** (each break failed the matching test, then was reverted).

## Alternatives considered

### Playwright or Vitest browser mode
- Pros: real layout, real browser, could test the production build and the live site.
- Cons: new dependencies, a browser to install locally and in CI, slower.
- Rejected for now: jsdom produces the same export as Chrome for the sample drawing, and computes the same colours as Chrome
  for every colour the tests use. The browser script stays the post-deploy check (runbook step 7 in 0001).

### Testing Library
- Rejected: a new dependency; the few helpers at the top of `App.flow.test.jsx` are enough.

### Extract the history logic first, then unit-test it
- Rejected for this change: it changes app code, which the tests are meant to protect. Backlog item.

## Consequences
- 111 tests in 5 files (was 4 in 2). The suite runs in about 8.5 s instead of about 3 s; the flow tests render the default
  16×39 grid before switching to the sample grid.
- Selectors in the flow tests depend on toolbar class names (`left`, `top`, `right`, `erase`, `backward`, `forward`,
  `download`, `grid-size`, `palette`), `.custom-size-input`, `.color-input input`, `#color-change`, `.faces-wrapper`,
  `button.background-target`. They're kept in helpers at the top of the file.
- Not covered: layout and CSS, the production bundle, real downloads. Those stay the browser checks in the runbook.

## Bugs found (2026-12-10, all older than this change, all in `tasks/backlog.md`)
1. **Top faces with two strings:** for 28 of the 153 full faces in an 8×14 grid, all top faces, the two halves
   compute the left vertex differently (`x1 - height` vs `x2 + height`), and floating-point rounding gives
   different strings (e.g. `1.7320508075688772` vs `…774`). In the app, such a face drawn again through the other half
   is stacked twice, and can't be erased by clicking the other half.
2. **Alpha parsing:** the colour parser expects an alpha of one digit, a dot and one digit, so `rgba(…, 0.25)` and
   `transparent` (computed `rgba(0, 0, 0, 0)`) fall back: white grid lines, black palette text. Chrome computes the
   same strings, so a `transparent` background shows a white grid on the white layer: an invisible grid.

## Verification (2026-12-10)
- `CI=true npm test`: 111 passed, no warnings. `npm run build`: every file has the same git blob hash as the deployed
  `master` (`912c709`); no app file changed.
- Code broken on purpose, each time failing the matching test(s), then reverted: export viewBox shifted; a face's points
  reordered; the right-edge rounding tolerance removed (caught only on the 16-wide default grid, now tested); the
  luminance threshold flipped; the colour validator made case-sensitive; the frame viewBox shifted; `faces*2+1`; no
  forward-history cut; erase searching from the bottom; no erase reset on grid change; duplicate removal disabled.
