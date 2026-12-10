import { vi } from 'vitest';
import { cssColorSyntaxValidator, gridContrastedGrey, textContrastedGrey } from './colorUtils';

// The two contrast functions read the computed colour from the DOM. jsdom computes the same
// values as Chrome for every colour used here (checked on 2026-12-10).

const LIGHT_GRID = [137, 137, 137]; // dark grey lines on a light background
const DARK_GRID = [225, 225, 225]; // light grey lines on a dark background
const LIGHT_TEXT = [108, 108, 108];
const DARK_TEXT = [237, 237, 237];
const GRID_FALLBACK = [255, 255, 255];
const TEXT_FALLBACK = [0, 0, 0];

describe('cssColorSyntaxValidator', () => {
  // Expects a trimmed input. Callers test it with `!`; it returns true, or null/false.
  it.each([
    '#fff', '#FFF', '#ffff', '#ffffff', '#ffffff80',
    'rgb(1, 2, 3)', 'rgb(1 2 3)', 'rgba(1, 2, 3, 0.5)', 'rgb(10%, 20%, 30%)',
    'hsl(120, 50%, 50%)', 'hsl(120deg 50% 50%)', 'hsla(120, 50%, 50%, 0.3)',
    'gold', 'GOLD', 'rebeccapurple', 'transparent',
  ])('accepts %s', (color) => {
    expect(cssColorSyntaxValidator(color)).toBe(true);
  });

  it.each([
    'notacolor', '#12', '#12345', 'red;', 'xred', 'gold2', 'rgb(1,2)', '',
    'red ', // not trimmed
  ])('rejects %j', (color) => {
    expect(cssColorSyntaxValidator(color)).toBeFalsy();
  });
});

describe.each([
  ['gridContrastedGrey', gridContrastedGrey, LIGHT_GRID, DARK_GRID, GRID_FALLBACK],
  ['textContrastedGrey', textContrastedGrey, LIGHT_TEXT, DARK_TEXT, TEXT_FALLBACK],
])('%s', (_, contrastedGrey, onLight, onDark, fallback) => {
  let logSpy;
  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    logSpy.mockRestore();
  });

  // Threshold: relative luminance above 0.5 counts as light.
  it.each(['white', 'gold', 'rgb(200, 200, 200)'])('%s is light', (color) => {
    expect(contrastedGrey(color)).toEqual(onLight);
  });

  it.each(['black', 'mediumblue', '#808080', '#777'])('%s is dark', (color) => {
    expect(contrastedGrey(color)).toEqual(onDark);
  });

  // An alpha channel mixes the colour with the white layer under the background.
  it.each([
    ['rgba(0, 0, 0, 0.1)', 'light'],
    ['hsla(0, 0%, 0%, 0.1)', 'light'],
    ['rgba(0, 0, 0, 0.9)', 'dark'],
  ])('%s over white is %s', (color, expected) => {
    expect(contrastedGrey(color)).toEqual(expected === 'light' ? onLight : onDark);
  });

  it('leaves no temporary element in the document', () => {
    contrastedGrey('gold');
    expect(document.querySelector('#for-computed-style')).toBeNull();
  });

  // KNOWN BUG (backlog): the parser only accepts an alpha written as one digit, a dot and one
  // digit. The computed colour of `rgba(…, 0.25)` (two decimals) and of `transparent`
  // (`rgba(0, 0, 0, 0)`) doesn't match, so both fall back. Chrome computes the same strings.
  // This test pins today's behaviour; when the bug is fixed, it should expect the contrast greys.
  it.each(['rgba(0, 0, 0, 0.25)', 'rgba(255, 255, 255, 0.25)', 'transparent'])(
    'KNOWN BUG: %s cannot be parsed, so it falls back and logs the error',
    (color) => {
      expect(contrastedGrey(color)).toEqual(fallback);
      expect(logSpy).toHaveBeenCalledTimes(1);
      expect(String(logSpy.mock.calls[0][0])).toContain(`Color ${color} could not be parsed.`);
      expect(document.querySelector('#for-computed-style')).toBeNull();
    },
  );
});
