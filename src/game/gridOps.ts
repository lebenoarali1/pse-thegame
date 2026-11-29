/** Fichier : Éditeur de cartes : opérations pures sur des grilles de caractères (miroir, rotation, formes) */

/** Grille de caractères, ligne par ligne */
export type Grid = string[][];
export type Cell = [number, number];

/** Miroir gauche droite */
export const flipH = (g: Grid): Grid => g.map(r => [...r].reverse());
/** Miroir haut bas */
export const flipV = (g: Grid): Grid => [...g].reverse().map(r => [...r]);
/** Rotation d'un quart de tour dans le sens des aiguilles d'une montre (la grille change de proportions) */
export const rotCW = (g: Grid): Grid => {
  const h = g.length,
    w = h ? g[0].length : 0;
  return Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => g[h - 1 - x][y]));
};
/** Rotation d'un quart de tour dans le sens inverse */
export const rotCCW = (g: Grid): Grid => rotCW(rotCW(rotCW(g)));

/** Cases d'un segment (Bresenham), extrémités comprises */
export function lineCells(x0: number, y0: number, x1: number, y1: number): Cell[] {
  const out: Cell[] = [],
    dx = Math.abs(x1 - x0),
    dy = -Math.abs(y1 - y0),
    sx = x0 < x1 ? 1 : -1,
    sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    out.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
  return out;
}
/** Cases d'un rectangle entre deux coins (contour ou plein) */
export function rectCells(a: Cell, b: Cell, filled: boolean): Cell[] {
  const x0 = Math.min(a[0], b[0]),
    x1 = Math.max(a[0], b[0]),
    y0 = Math.min(a[1], b[1]),
    y1 = Math.max(a[1], b[1]),
    out: Cell[] = [];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      if (filled || x === x0 || x === x1 || y === y0 || y === y1) out.push([x, y]);
  return out;
}
/** Cases d'une forme glissée de a à b : ligne, rectangle (contour) ou rectangle plein */
export function shapeCells(tool: string, a: Cell, b: Cell): Cell[] {
  if (tool === 'line') return lineCells(a[0], a[1], b[0], b[1]);
  return rectCells(a, b, tool === 'rectf');
}
