import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { vi } from 'vitest';
import { saveAs } from 'file-saver';
import App from './App';
import {
  SAMPLE_GRID_IN_TRIANGLES,
  SAMPLE_POLYGONS,
  SAMPLE_EXPORT,
} from './editor/sampleDrawing.fixture';

// Tests of the whole app, driven like a user: clicks and typing, then what's drawn and what's
// exported. The drawing history logic lives inside Editor and can only be tested this way.
// The sample drawing scenario is the browser script used for the CRA → Vite migration
// (git history: b219264^:tasks/baseline/sample-drawing.js), with act() instead of timed waits.

// Tells React this is a test environment, so act() flushes each render before the test continues.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Capture what would be downloaded instead of downloading it.
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

let container;
let root;

beforeEach(() => {
  saveAs.mockClear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<App />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

// --- Helpers --------------------------------------------------------------------------------

const $ = (selector) => container.querySelector(selector);

function click(element) {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

// Sets the value the way a user's typing does, so React's onChange runs.
function typeInto(input, value) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// Toolbar buttons by class: left, top, right, erase, backward, forward, download, grid-size, palette.
const toolbarButton = (name) => $(`button.${name}.toolbar-btn`);

// The click layer is the last TrianglesGrid. Its triangles are in x-major order, so the triangle
// at x,y has index x * heightInTriangles + y.
const clickLayer = () => [...container.querySelectorAll('svg.Frame-svg g.TrianglesGrid')].pop();
const triangleCount = () => clickLayer().querySelectorAll('polygon').length;

function clickTriangle(index) {
  const triangles = clickLayer().querySelectorAll('polygon');
  if (index >= triangles.length) throw new Error(`triangle ${index} out of range (${triangles.length})`);
  click(triangles[index]);
}

// The drawn faces, bottom of the stack first: the <polygon> children of the frame's <svg>
// (the grid triangles are inside <g> elements).
const drawnFaces = () => [...container.querySelectorAll('svg.Frame-svg > polygon')].map((polygon) => ({
  points: polygon.getAttribute('points'),
  fill: polygon.getAttribute('fill'),
}));

const frameBackground = () => $('svg.Frame-svg rect.Frame-background').getAttribute('fill');

function setGridSize(widthInTriangles, heightInFaces) {
  click(toolbarButton('grid-size'));
  const [width, height] = container.querySelectorAll('.custom-size-input');
  typeInto(width, String(widthInTriangles));
  typeInto(height, String(heightInFaces));
  click($('button.apply-grid-size'));
}

// Opens the palette, types a colour and applies it to a target: 'left', 'top', 'right' or
// 'background'. With recolourExisting, also ticks "color existing faces" first. Closes the palette.
function applyColour(value, target, { recolourExisting = false } = {}) {
  click(toolbarButton('palette'));
  typeInto($('.color-input input'), value);
  if (recolourExisting) click($('#color-change'));
  const faceIndex = { left: 0, top: 1, right: 2 };
  const targetElement = target === 'background'
    ? $('button.background-target')
    // the face handlers are on the <polygon> inside each button, not on the button
    : container.querySelectorAll('.faces-wrapper button')[faceIndex[target]].querySelector('polygon');
  click(targetElement);
  if ($('.palette-dropdown')) click(toolbarButton('palette'));
}

async function exportedSvg() {
  click(toolbarButton('download'));
  expect(saveAs).toHaveBeenCalledTimes(1);
  const [blob, fileName] = saveAs.mock.calls[0];
  expect(fileName).toBe('isometricks.svg');
  return blob.text();
}

// --- The sample drawing, from clicks to the exported file ------------------------------------

describe('sample drawing', () => {
  // The sample grid is 8 triangles wide and 14 high; the triangle at x,y has index x * 14 + y.
  const H = SAMPLE_GRID_IN_TRIANGLES.height;
  // The left face of triangle 1,6, drawn first and erased later.
  const ERASED_FACE = {
    points: '0.8660254037844386,2.5 1.7320508075688772,3 1.7320508075688772,4 0.8660254037844386,3.5',
    fill: 'dodgerblue',
  };

  it('draws, recolours, erases, undoes, redoes and exports the reference file byte for byte', async () => {
    // 1. Grid: 8 wide, 6 faces high = 8 × (6*2+2) triangles
    setGridSize(8, 6);
    expect(triangleCount()).toBe(8 * 14);
    expect(drawnFaces()).toEqual([]);

    // 2. One face of each type in the default colours
    click(toolbarButton('left'));
    clickTriangle(1 * H + 6);
    expect(drawnFaces()).toEqual([ERASED_FACE]);

    click(toolbarButton('top'));
    clickTriangle(2 * H + 7);
    expect(drawnFaces()).toEqual([ERASED_FACE, SAMPLE_POLYGONS[0]]);

    click(toolbarButton('right'));
    clickTriangle(3 * H + 8);
    expect(drawnFaces()).toEqual([ERASED_FACE, SAMPLE_POLYGONS[0], SAMPLE_POLYGONS[1]]);

    // 3. New colours for left and top faces, and the background: faces already drawn keep theirs
    applyColour('#e63946', 'left');
    applyColour('rgb(42, 157, 143)', 'top');
    applyColour('gold', 'background');
    expect(drawnFaces()).toEqual([ERASED_FACE, SAMPLE_POLYGONS[0], SAMPLE_POLYGONS[1]]);
    expect(frameBackground()).toBe('gold');

    // 4. Two more faces in the new colours
    click(toolbarButton('left'));
    clickTriangle(4 * H + 9);
    click(toolbarButton('top'));
    clickTriangle(5 * H + 10);
    const allFive = [ERASED_FACE, ...SAMPLE_POLYGONS];
    expect(drawnFaces()).toEqual(allFive);

    // 5. Erase the first face, undo the erase, redo it
    click(toolbarButton('erase'));
    clickTriangle(1 * H + 6);
    expect(drawnFaces()).toEqual(SAMPLE_POLYGONS);
    click(toolbarButton('backward'));
    expect(drawnFaces()).toEqual(allFive);
    click(toolbarButton('forward'));
    expect(drawnFaces()).toEqual(SAMPLE_POLYGONS);

    // 6. The export is the file the CRA build exported for this drawing
    expect(await exportedSvg()).toBe(SAMPLE_EXPORT);
  });

  // Invariant (CLAUDE.md): the frame and the export crop half a row at the top and the bottom
  // with the same viewBox.
  it('uses the same viewBox in the frame and in the export', async () => {
    setGridSize(8, 6);
    const frameViewBox = $('svg.Frame-svg').getAttribute('viewBox');
    const exportViewBox = (await exportedSvg()).match(/viewBox="([^"]*)"/)[1];
    expect(frameViewBox).toBe('0 0.5 6.928203230275509 6.5');
    expect(exportViewBox).toBe(frameViewBox);
  });
});
