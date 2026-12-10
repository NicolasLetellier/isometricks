# Todo: focused tests for geometry and history

Status: plan approved 2026-12-10 (decisions in `tasks/plan.md`). Tasks 1–5 done on branch `add-focused-geometry-and-history-tests`. Checkpoints A and B passed. Next: task 6 (docs, wrap-up, PR).

Granularity: one `describe` per function or behaviour, one `it` per case (`it.each` for case lists), so a failing test names the exact case.
Standard checks for every task: `CI=true npm test` (all pass, no warnings, note the time), `npm run build`.
"Breaks on purpose": make the listed change in the app code, check that the new tests fail with a clear message, revert, and check that `git diff` shows only test files.

## Task 1: Shared sample fixture
- [x] `src/editor/sampleDrawing.fixture.js` exports `SAMPLE_GRID_IN_TRIANGLES`, `SAMPLE_POLYGONS`, `SAMPLE_EXPORT` (moved as is, with their comments)
- [x] `downloadUtils.test.js` imports them; same 3 tests, still pass, still fail when the viewBox in `downloadUtils.js` is shifted
**Files:** `src/editor/sampleDrawing.fixture.js`, `src/editor/downloadUtils.test.js` · **Scope:** XS

**Results (2026-12-10):** constants moved with their comment; 4/4 pass. Shifting the export viewBox (`/ 2` removed) fails
"exports the sample drawing exactly as the CRA build did"; reverted. Also added the `historyUtils.js` backlog item (owner's decision).

## Task 2: gridUtils.test.js
- [x] `calculateGridDimensions(8, 14)` → width `6.928203230275509`, height `7.5` (the sample's viewBox and background); `(16, 39)` → height `20`
- [x] Orientation: `(0,0)` right, `(1,0)` left, `(0,1)` left (checkerboard)
- [x] Exact `triangleCoord`, `leftFaceCoord`, `topFaceCoord`, `rightFaceCoord` strings for one inside triangle of each orientation,
      top vertex first then clockwise (pinned)
- [x] The 4 `SAMPLE_POLYGONS` point strings each equal the matching `trianglesMapBuilder(8, 14)` face (ties the pinned values to the CRA-era export)
- [x] Half-faces equal `triangleCoord`: top row (`yUp < 0`), bottom row (`yDown > height`), left edge (right-pointing, top face),
      right edge (left-pointing, top face, including the rounding tolerance case)
- [x] Breaks on purpose: reorder one face's points; drop the tolerance
**Files:** `src/editor/gridUtils.test.js` · **Scope:** S

**Results (2026-12-10):** 36 tests (one `it` per case), all pass; whole suite 40 tests in 2.2 s.
- Reordering a face's points fails 2 tests (the face string itself and the "other half" check); reverted.
- Dropping the width tolerance at first broke nothing: the 8-wide grid has no rounding error at its right edge. Found the widths where it
  matters (13–16, 18, 40+…) and added a test on the 16-wide default grid (triangle 14,1: last vertex `13.85640646055102` > width
  `…018`). Dropping the tolerance now fails it; reverted.
- **Bug found (older than this plan):** for 28 of 153 full faces (8×14), all top faces, the two halves give different strings
  (`…772` vs `…774`). Pinned in a "KNOWN BUG" test (triangles 2,1 and 3,1) and added to the backlog. The effect on duplicates and erase gets confirmed in task 5.

## Task 3: colorUtils.test.js
- [x] `cssColorSyntaxValidator`: accepts hex 3/4/6/8, `rgb`/`rgba`/`hsl`/`hsla`, named colours (any case); rejects `notacolor`, `#12`, `red;`, leading junk
- [x] `gridContrastedGrey` / `textContrastedGrey`: light colour → `[137,137,137]` / `[108,108,108]`; dark → `[225,225,225]` / `[237,237,237]`;
      `rgba(0, 0, 0, 0.1)` uses the alpha over white
- [x] Unparsable colour → fallback `[255,255,255]` / `[0,0,0]`, error passed to `console.log` (spied, kept quiet)
- [x] No `#for-computed-style` element left in the document after a call
- [x] Two-decimal alpha (`rgba(0, 0, 0, 0.25)`): pin what really happens; if it falls back, comment it as a bug and add it to the backlog
- [x] Breaks on purpose: flip the 0.5 threshold
**Files:** `src/editor/colorUtils.test.js` (+ `tasks/backlog.md` if a bug is found) · **Scope:** S

**Results (2026-12-10):** 53 tests, all pass; whole suite 93 tests in 3.0 s. The validator returns `true`, or `null`/`false` (tests use truthy/falsy).
- jsdom computes an unknown colour (`notacolor`, `''`) as `rgb(0, 0, 0)`, so it never reaches the fallback; the fallback is reached only through the alpha bug.
- **Bug confirmed:** `rgba(…, 0.25)` and `transparent` (computed `rgba(0, 0, 0, 0)`) fail the parser's `\d\.\d` alpha, so they fall back. Checked in
  Chrome on isometricks.com (read-only script): the same computed strings, and the same parser failures. Pinned as "KNOWN BUG", added to the backlog.
- Breaks on purpose: flipped threshold → 10 failures; validator made case-sensitive → 2 failures (`#FFF`, `GOLD`); reverted.

## Checkpoint A: unit tests pass and fail when broken on purpose; commit ✔

## Task 4: App.flow.test.jsx: sample drawing end to end
- [x] Helpers: `render()`, `click(el)`, `typeInto(input, value)`, `triangle(i)`, `toolbar(name)`, `drawnFaces()`, all through `act()`
- [x] Replays the script, checking the drawn faces after **each step** (so a failure names the step): grid 8×6 → 112 triangles; left/top/right faces; palette colours for left, top, background; two more faces;
      erase, undo, redo; download → `saveAs` called once with `SAMPLE_EXPORT` text and `isometricks.svg`
- [x] The Frame's `viewBox` attribute equals the export's `viewBox` (invariant: keep them in sync)
- [x] Breaks on purpose: shift only the Frame viewBox; change `faces*2+2`
**Files:** `src/App.flow.test.jsx` · **Scope:** M

**Results (2026-12-10):** 2 tests, both pass on the first run: under jsdom, the replayed sample drawing exports the 872-byte CRA reference
exactly, with the drawn faces checked after each step (grid, 3 faces, 3 colours, 2 faces, erase, undo, redo). No warnings in
the output; the file runs in 2.2 s. The render happens in `beforeEach`, with a fresh `createRoot` per test. Helpers: `click`, `typeInto`,
`toolbarButton`, `clickTriangle`, `drawnFaces`, `setGridSize`, `applyColour`, `exportedSvg`.
- Breaks on purpose: Frame viewBox `/ 2` → `/ 4` fails the viewBox test; `faces*2+1` fails both tests; reverted.

## Task 5: App.flow.test.jsx: history and editing
One `it` each, fresh render, small grid:
- [x] Duplicate face: drawing the same face again (new colour) leaves one copy, moved to the top of the stack
- [x] Erase removes only the topmost face covering the clicked triangle; a click on empty space adds no history step
- [x] Undo/redo: backward disabled at start; after 2 faces, backward → 1 face, forward enabled; forward → 2 faces, forward disabled
- [x] A new face after undo cuts the forward history (forward disabled, the undone face is gone)
- [x] Grid size change empties the drawing and the history (backward disabled), and turns off erase mode
- [x] Face recolouring ("color existing faces" + left target): every left face changes colour, other faces don't; one undo restores them
- [x] Clicks on the grid do nothing while a dialog is open
- [x] Breaks on purpose: remove the forward-history cut; stop erase at the first match from the bottom
**Files:** `src/App.flow.test.jsx` · **Scope:** M

**Results (2026-12-10):** 16 more tests (18 in the file), all pass. Besides the list: erase works from either half, choosing a face turns erase off,
a new colour applies only to faces drawn afterwards. **Top-face bug confirmed in the app** ("KNOWN BUG" tests): drawing the top face of 2,1 again
through 3,1 stacks a second copy, and erasing it by clicking 3,1 does nothing (clicking 2,1 works). Backlog item updated.
- Breaks on purpose, each failing exactly its own test: no forward-history cut; erase searching from the bottom; no erase reset on grid change;
  duplicate removal disabled. All reverted.

## Checkpoint B: all tests pass (note the time), each new file fails when broken on purpose, `npm run build` identical to `origin/master` (blob hashes) ✔
111 tests in 5 files, no warnings, 8.5 s (was ~3 s; the flow tests render the default 16×39 grid in `beforeEach`). Build identical to `master` `912c709`; no app file changed.

## Task 6: Docs, wrap-up and PR
- [ ] `docs/decisions/0004-…md`: testing approach (jsdom flow tests instead of a browser runner, shared fixture, tests that record today's behaviour, bugs found)
- [ ] CLAUDE.md: replace the "Tests are minimal" line with the new test map
- [ ] Remove the focused-tests line from `tasks/backlog.md`; delete `tasks/plan.md` and `tasks/todo.md`
- [ ] Open the PR against `develop`
