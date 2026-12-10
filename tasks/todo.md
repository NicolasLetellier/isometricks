# Todo: focused tests for geometry and history

Status: plan approved 2026-12-10 (decisions in `tasks/plan.md`). Task 1 done on branch `add-focused-geometry-and-history-tests`. Next: task 2 (`gridUtils.test.js`).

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
- [ ] `calculateGridDimensions(8, 14)` → width `6.928203230275509`, height `7.5` (the sample's viewBox and background); `(16, 39)` → height `20`
- [ ] Orientation: `(0,0)` right, `(1,0)` left, `(0,1)` left (checkerboard)
- [ ] Exact `triangleCoord`, `leftFaceCoord`, `topFaceCoord`, `rightFaceCoord` strings for one inside triangle of each orientation,
      top vertex first then clockwise (pinned)
- [ ] The 4 `SAMPLE_POLYGONS` point strings each equal the matching `trianglesMapBuilder(8, 14)` face (ties the pinned values to the CRA-era export)
- [ ] Half-faces equal `triangleCoord`: top row (`yUp < 0`), bottom row (`yDown > height`), left edge (right-pointing, top face),
      right edge (left-pointing, top face, including the rounding tolerance case)
- [ ] Breaks on purpose: reorder one face's points; drop the tolerance
**Files:** `src/editor/gridUtils.test.js` · **Scope:** S

## Task 3: colorUtils.test.js
- [ ] `cssColorSyntaxValidator`: accepts hex 3/4/6/8, `rgb`/`rgba`/`hsl`/`hsla`, named colours (any case); rejects `notacolor`, `#12`, `red;`, leading junk
- [ ] `gridContrastedGrey` / `textContrastedGrey`: light colour → `[137,137,137]` / `[108,108,108]`; dark → `[225,225,225]` / `[237,237,237]`;
      `rgba(0, 0, 0, 0.1)` uses the alpha over white
- [ ] Unparsable colour → fallback `[255,255,255]` / `[0,0,0]`, error passed to `console.log` (spied, kept quiet)
- [ ] No `#for-computed-style` element left in the document after a call
- [ ] Two-decimal alpha (`rgba(0, 0, 0, 0.25)`): pin what really happens; if it falls back, comment it as a bug and add it to the backlog
- [ ] Breaks on purpose: flip the 0.5 threshold
**Files:** `src/editor/colorUtils.test.js` (+ `tasks/backlog.md` if a bug is found) · **Scope:** S

## Checkpoint A: unit tests pass and fail when broken on purpose; commit

## Task 4: App.flow.test.jsx: sample drawing end to end
- [ ] Helpers: `render()`, `click(el)`, `typeInto(input, value)`, `triangle(i)`, `toolbar(name)`, `drawnFaces()`, all through `act()`
- [ ] Replays the script, checking the drawn faces after **each step** (so a failure names the step): grid 8×6 → 112 triangles; left/top/right faces; palette colours for left, top, background; two more faces;
      erase, undo, redo; download → `saveAs` called once with `SAMPLE_EXPORT` text and `isometricks.svg`
- [ ] The Frame's `viewBox` attribute equals the export's `viewBox` (invariant: keep them in sync)
- [ ] Breaks on purpose: shift only the Frame viewBox; change `faces*2+2`
**Files:** `src/App.flow.test.jsx` · **Scope:** M

## Task 5: App.flow.test.jsx: history and editing
One `it` each, fresh render, small grid:
- [ ] Duplicate face: drawing the same face again (new colour) leaves one copy, moved to the top of the stack
- [ ] Erase removes only the topmost face covering the clicked triangle; a click on empty space adds no history step
- [ ] Undo/redo: backward disabled at start; after 2 faces, backward → 1 face, forward enabled; forward → 2 faces, forward disabled
- [ ] A new face after undo cuts the forward history (forward disabled, the undone face is gone)
- [ ] Grid size change empties the drawing and the history (backward disabled), and turns off erase mode
- [ ] Face recolouring ("color existing faces" + left target): every left face changes colour, other faces don't; one undo restores them
- [ ] Clicks on the grid do nothing while a dialog is open
- [ ] Breaks on purpose: remove the forward-history cut; stop erase at the first match from the bottom
**Files:** `src/App.flow.test.jsx` · **Scope:** M

## Checkpoint B: all tests pass (note the time), each new file fails when broken on purpose, `npm run build` identical to `origin/master` (blob hashes)

## Task 6: Docs, wrap-up and PR
- [ ] `docs/decisions/0004-…md`: testing approach (jsdom flow tests instead of a browser runner, shared fixture, tests that record today's behaviour, bugs found)
- [ ] CLAUDE.md: replace the "Tests are minimal" line with the new test map
- [ ] Remove the focused-tests line from `tasks/backlog.md`; delete `tasks/plan.md` and `tasks/todo.md`
- [ ] Open the PR against `develop`
