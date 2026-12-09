import { vi } from 'vitest';
import { buildAndSave } from './downloadUtils';
import { saveAs } from 'file-saver';

// Capture what would be downloaded instead of downloading it.
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

// The sample drawing used to check the CRA → Vite migration: an 8×6-face grid (8×14 triangles,
// as faces*2+2) with a gold background and four faces. The expected text is the file the CRA build
// exported, byte for byte (872 bytes), including the newline before <svg> and the trailing spaces.
const SAMPLE_GRID_IN_TRIANGLES = { width: 8, height: 14 };
const SAMPLE_POLYGONS = [
  { points: '2.598076211353316,3.5 3.4641016151377544,4 2.598076211353316,4.5 1.7320508075688772,4', fill: 'lightskyblue' },
  { points: '3.4641016151377544,4 3.4641016151377544,5 2.598076211353316,5.5 2.598076211353316,4.5', fill: 'mediumblue' },
  { points: '3.4641016151377544,4 4.330127018922193,4.5 4.330127018922193,5.5 3.4641016151377544,5', fill: '#e63946' },
  { points: '5.196152422706631,5 6.0621778264910695,5.5 5.196152422706631,6 4.330127018922193,5.5', fill: 'rgb(42, 157, 143)' },
];
const SAMPLE_EXPORT = [
  '',
  '<svg class="isometricks-svg" version="1.1" xmlns="http://www.w3.org/2000/svg" width="207.84609690826525px" height="195px" preserveAspectRatio="xMinYMin" viewBox="0 0.5 6.928203230275509 6.5">',
  '  <polygon points="0,0 6.928203230275509,0 6.928203230275509,7.5 0,7.5" stroke="none" fill="gold" />',
  '  <polygon points="2.598076211353316,3.5 3.4641016151377544,4 2.598076211353316,4.5 1.7320508075688772,4" stroke="none" fill="lightskyblue" />',
  '  <polygon points="3.4641016151377544,4 3.4641016151377544,5 2.598076211353316,5.5 2.598076211353316,4.5" stroke="none" fill="mediumblue" />',
  '  <polygon points="3.4641016151377544,4 4.330127018922193,4.5 4.330127018922193,5.5 3.4641016151377544,5" stroke="none" fill="#e63946" />',
  '  <polygon points="5.196152422706631,5 6.0621778264910695,5.5 5.196152422706631,6 4.330127018922193,5.5" stroke="none" fill="rgb(42, 157, 143)" />',
  '</svg>',
  '  ',
].join('\n');

describe('buildAndSave', () => {
  beforeEach(() => {
    saveAs.mockClear();
  });

  it('exports the sample drawing exactly as the CRA build did', async () => {
    buildAndSave(SAMPLE_POLYGONS, SAMPLE_GRID_IN_TRIANGLES, 'gold');

    expect(saveAs).toHaveBeenCalledTimes(1);
    const [blob, fileName] = saveAs.mock.calls[0];
    expect(fileName).toBe('isometricks.svg');
    expect(blob.type).toBe('image/svg+xml');
    expect(await blob.text()).toBe(SAMPLE_EXPORT);
  });

  it('uses a white background when no background colour is set', async () => {
    buildAndSave([], SAMPLE_GRID_IN_TRIANGLES, undefined);

    const [blob] = saveAs.mock.calls[0];
    expect(await blob.text()).toContain(
      '<polygon points="0,0 6.928203230275509,0 6.928203230275509,7.5 0,7.5" stroke="none" fill="white" />'
    );
  });
});

describe('file-saver', () => {
  // The tests above mock saveAs, which would hide a broken CommonJS import of the real package.
  it('provides saveAs as a named export', async () => {
    const actual = await vi.importActual('file-saver');
    expect(typeof actual.saveAs).toBe('function');
  });
});
