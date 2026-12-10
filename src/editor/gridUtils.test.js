import { trianglesMapBuilder, calculateGridDimensions, TRIANGLE_EDGE_LENGTH } from './gridUtils';
import { SAMPLE_GRID_IN_TRIANGLES, SAMPLE_POLYGONS } from './sampleDrawing.fixture';

// The expected strings below were copied from the current output (2026-12-10) and are tied to the
// CRA-era sample export by the "sample drawing" tests. Face `points` strings are compared for
// equality by duplicate and erase detection, so the exact text matters, not just the geometry.

const FACES = ['leftFaceCoord', 'topFaceCoord', 'rightFaceCoord'];

// The sample grid: 8 triangles wide, 14 high (an 8×6-face grid, as faces*2+2).
const map = trianglesMapBuilder(SAMPLE_GRID_IN_TRIANGLES.width, SAMPLE_GRID_IN_TRIANGLES.height);

describe('TRIANGLE_EDGE_LENGTH', () => {
  it('is the unit of the whole geometry', () => {
    expect(TRIANGLE_EDGE_LENGTH).toBe(1);
  });
});

describe('calculateGridDimensions', () => {
  it.each([
    // [width in triangles, height in triangles, width, height]
    [8, 14, 6.928203230275509, 7.5], // the sample: matches its export's viewBox and background
    [16, 39, 13.856406460551018, 20], // the default grid on start
    [1, 2, 0.8660254037844386, 1.5],
  ])('%i×%i triangles → %f × %f', (w, h, width, height) => {
    expect(calculateGridDimensions(w, h)).toEqual({ width, height });
  });
});

describe('trianglesMapBuilder', () => {
  it('has one entry per triangle, indexed [x][y]', () => {
    expect(map).toHaveLength(8);
    map.forEach((column) => expect(column).toHaveLength(14));
  });

  // The grid starts at 0,0 with a right-pointing triangle, then alternates like a checkerboard.
  it.each([
    [0, 0, 'right'],
    [1, 0, 'left'],
    [0, 1, 'left'],
    [1, 1, 'right'],
    [2, 6, 'right'],
    [3, 6, 'left'],
  ])('triangle %i,%i points %s', (x, y, orientation) => {
    expect(map[x][y].orientation).toBe(orientation);
  });

  // Inside the grid, every face is a full rhombus: 4 points, top vertex first, then clockwise.
  describe.each([
    ['right-pointing', 2, 6, {
      triangleCoord: '1.7320508075688772,3 2.598076211353316,3.5 1.7320508075688772,4',
      leftFaceCoord: '1.7320508075688772,3 2.598076211353316,3.5 2.598076211353316,4.5 1.7320508075688772,4',
      topFaceCoord: '1.7320508075688772,3 2.598076211353316,3.5 1.7320508075688772,4 0.8660254037844386,3.5',
      rightFaceCoord: '2.598076211353316,2.5 2.598076211353316,3.5 1.7320508075688772,4 1.7320508075688772,3',
    }],
    ['left-pointing', 3, 6, {
      triangleCoord: '3.4641016151377544,3 3.4641016151377544,4 2.598076211353316,3.5',
      leftFaceCoord: '2.598076211353316,2.5 3.4641016151377544,3 3.4641016151377544,4 2.598076211353316,3.5',
      topFaceCoord: '3.4641016151377544,3 4.330127018922193,3.5 3.4641016151377544,4 2.598076211353316,3.5',
      rightFaceCoord: '3.4641016151377544,3 3.4641016151377544,4 2.598076211353316,4.5 2.598076211353316,3.5',
    }],
  ])('inside %s triangle %i,%i', (_, x, y, expected) => {
    it.each(['triangleCoord', ...FACES])('%s', (key) => {
      expect(map[x][y][key]).toBe(expected[key]);
    });
  });

  // A face whose fourth vertex would fall outside the grid is drawn as the clicked triangle only.
  describe('half faces at the grid edges', () => {
    it.each([
      ['top row, left-pointing: left face', 1, 0, 'leftFaceCoord'],
      ['top row, right-pointing: right face', 0, 0, 'rightFaceCoord'],
      ['bottom row, right-pointing: left face', 3, 13, 'leftFaceCoord'],
      ['bottom row, left-pointing: right face', 4, 13, 'rightFaceCoord'],
      ['left edge, right-pointing: top face', 0, 6, 'topFaceCoord'],
      ['right edge, left-pointing: top face', 7, 6, 'topFaceCoord'],
    ])('%s (triangle %i,%i)', (_, x, y, key) => {
      expect(map[x][y][key]).toBe(map[x][y].triangleCoord);
    });

    it.each([
      ['top row, left-pointing: top and right faces', 1, 0, ['topFaceCoord', 'rightFaceCoord']],
      ['bottom row, right-pointing: top and right faces', 3, 13, ['topFaceCoord', 'rightFaceCoord']],
      ['right edge, right-pointing: all faces', 7, 7, FACES],
    ])('stay full: %s (triangle %i,%i)', (_, x, y, keys) => {
      keys.forEach((key) => {
        expect(map[x][y][key]).not.toBe(map[x][y].triangleCoord);
        expect(map[x][y][key].split(' ')).toHaveLength(4);
      });
    });

    // In the 16-wide default grid, this top face ends exactly on the right edge, but its last
    // vertex is computed as 13.85640646055102 > width 13.856406460551018. The width/100 tolerance
    // keeps it a full face.
    it('stays full when rounding puts the top face just past the right edge (16-wide grid, triangle 14,1)', () => {
      const defaultMap = trianglesMapBuilder(16, 39);
      const triangle = defaultMap[14][1];
      expect(triangle.orientation).toBe('left');
      expect(triangle.topFaceCoord).toBe('12.99038105676658,0.5 13.85640646055102,1 12.99038105676658,1.5 12.12435565298214,1');
    });
  });

  // Ties these strings to the file the CRA build exported: each face of the sample drawing is
  // exactly the face computed for the triangles the sample script clicked (index = x * 14 + y).
  describe('sample drawing faces', () => {
    it.each([
      [0, 2, 7, 'topFaceCoord'],
      [1, 3, 8, 'rightFaceCoord'],
      [2, 4, 9, 'leftFaceCoord'],
      [3, 5, 10, 'topFaceCoord'],
    ])('SAMPLE_POLYGONS[%i] is the face of triangle %i,%i (%s)', (index, x, y, key) => {
      expect(map[x][y][key]).toBe(SAMPLE_POLYGONS[index].points);
    });

    // A full face covers two triangles; both must give the same string, or duplicate and erase
    // detection would miss it.
    it.each([
      [1, 3, 8, 3, 9, 'rightFaceCoord'],
      [2, 4, 8, 4, 9, 'leftFaceCoord'],
    ])('SAMPLE_POLYGONS[%i] is also the face of the other half, %i,%i and %i,%i', (index, x1, y1, x2, y2, key) => {
      expect(map[x1][y1][key]).toBe(SAMPLE_POLYGONS[index].points);
      expect(map[x2][y2][key]).toBe(SAMPLE_POLYGONS[index].points);
    });
  });

  // KNOWN BUG (backlog): for some top faces, the two halves compute the left vertex differently
  // (x1 - height vs x2 + height), and floating-point rounding gives two different strings for the
  // same face. In the 8×14 grid, 28 of the 153 full faces are affected, all of them top faces.
  // This test pins today's behaviour; when the bug is fixed, it should assert equality instead.
  it('KNOWN BUG: the top face of triangles 2,1 and 3,1 gets two different strings', () => {
    expect(map[2][1].topFaceCoord).toBe('2.598076211353316,0.5 3.4641016151377544,1 2.598076211353316,1.5 1.7320508075688772,1');
    expect(map[3][1].topFaceCoord).toBe('2.598076211353316,0.5 3.4641016151377544,1 2.598076211353316,1.5 1.7320508075688774,1');
  });
});
