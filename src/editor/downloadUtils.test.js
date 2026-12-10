import { vi } from 'vitest';
import { buildAndSave } from './downloadUtils';
import { saveAs } from 'file-saver';
import { SAMPLE_GRID_IN_TRIANGLES, SAMPLE_POLYGONS, SAMPLE_EXPORT } from './sampleDrawing.fixture';

// Capture what would be downloaded instead of downloading it.
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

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
