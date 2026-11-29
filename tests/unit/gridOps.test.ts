import { describe, expect, it } from 'vitest';
import { flipH, flipV, lineCells, rectCells, rotCCW, rotCW, shapeCells } from '../../src/game/gridOps';

const G = [
  ['a', 'b', 'c'],
  ['d', 'e', 'f']
];

describe('miroir et rotation', () => {
  it('miroir gauche droite', () => {
    expect(flipH(G)).toEqual([
      ['c', 'b', 'a'],
      ['f', 'e', 'd']
    ]);
  });
  it('miroir haut bas', () => {
    expect(flipV(G)).toEqual([
      ['d', 'e', 'f'],
      ['a', 'b', 'c']
    ]);
  });
  it('quart de tour horaire : 2 x 3 devient 3 x 2', () => {
    expect(rotCW(G)).toEqual([
      ['d', 'a'],
      ['e', 'b'],
      ['f', 'c']
    ]);
  });
  it('quatre quarts de tour reviennent à l’origine, et l’inverse annule', () => {
    expect(rotCW(rotCW(rotCW(rotCW(G))))).toEqual(G);
    expect(rotCCW(rotCW(G))).toEqual(G);
  });
  it('ne modifie pas la grille d’origine', () => {
    flipH(G);
    flipV(G);
    rotCW(G);
    expect(G[0]).toEqual(['a', 'b', 'c']);
  });
  it('grille vide', () => {
    expect(rotCW([])).toEqual([]);
  });
});

describe('formes', () => {
  it('ligne horizontale, verticale et diagonale', () => {
    expect(lineCells(1, 2, 4, 2)).toEqual([
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2]
    ]);
    expect(lineCells(0, 0, 0, 2)).toEqual([
      [0, 0],
      [0, 1],
      [0, 2]
    ]);
    expect(lineCells(0, 0, 2, 2)).toEqual([
      [0, 0],
      [1, 1],
      [2, 2]
    ]);
  });
  it('ligne dans l’autre sens : mêmes extrémités et même longueur', () => {
    const a = lineCells(5, 1, 1, 4),
      b = lineCells(1, 4, 5, 1);
    expect(a).toHaveLength(b.length);
    expect(a[0]).toEqual([5, 1]);
    expect(a[a.length - 1]).toEqual([1, 4]);
    expect(b[0]).toEqual([1, 4]);
  });
  it('un point', () => {
    expect(lineCells(3, 3, 3, 3)).toEqual([[3, 3]]);
  });
  it('rectangle plein et contour', () => {
    expect(rectCells([1, 1], [4, 3], true)).toHaveLength(12);
    expect(rectCells([1, 1], [4, 3], false)).toHaveLength(10);
    expect(rectCells([4, 3], [1, 1], false)).toHaveLength(10);
  });
  it('rectangle d’une seule case ou d’une seule ligne', () => {
    expect(rectCells([2, 2], [2, 2], false)).toEqual([[2, 2]]);
    expect(rectCells([1, 2], [3, 2], false)).toHaveLength(3);
  });
  it('shapeCells choisit la forme selon l’outil', () => {
    expect(shapeCells('line', [0, 0], [3, 0])).toHaveLength(4);
    expect(shapeCells('rect', [0, 0], [2, 2])).toHaveLength(8);
    expect(shapeCells('rectf', [0, 0], [2, 2])).toHaveLength(9);
  });
});
