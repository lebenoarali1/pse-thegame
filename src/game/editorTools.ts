/** Fichier : Éditeur de cartes : opérations sur les cases (crayon, ligne, remplissage, sélection, copier, coller) */
import { E } from './editorState';

/** La case est-elle dans la carte ? */
export const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < E.cur.w && y < E.cur.h;
/** Pose un caractère sur une case de l'étage affiché ; renvoie true si la case a changé */
export function plot(x: number, y: number, ch: string): boolean {
  if (!inMap(x, y)) return false;
  const rows = E.cur.floors[E.floor].rows;
  if (rows[y][x] === ch) return false;
  rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1);
  return true;
}
/** Trace une ligne de cases (Bresenham) ; renvoie true si quelque chose a changé */
export function line(x0: number, y0: number, x1: number, y1: number, ch: string): boolean {
  let changed = false;
  const dx = Math.abs(x1 - x0),
    dy = -Math.abs(y1 - y0),
    sx = x0 < x1 ? 1 : -1,
    sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    if (plot(x0, y0, ch)) changed = true;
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
  return changed;
}
/** Remplit d'un coup la zone connexe de cases identiques ; renvoie le nombre de cases changées */
export function flood(x: number, y: number, ch: string): number {
  if (!inMap(x, y)) return 0;
  const f = E.cur.floors[E.floor],
    g = f.rows.map(r => r.split('')),
    from = g[y][x];
  if (from === ch) return 0;
  const q: number[] = [x, y];
  let n = 0;
  while (q.length) {
    const b = q.pop() as number,
      a = q.pop() as number;
    if (a < 0 || b < 0 || a >= E.cur.w || b >= E.cur.h || g[b][a] !== from) continue;
    g[b][a] = ch;
    n++;
    q.push(a + 1, b, a - 1, b, a, b + 1, a, b - 1);
  }
  f.rows = g.map(r => r.join(''));
  return n;
}
/** Rectangle sélectionné (x0, y0, x1, y1 inclus) ou null */
export function selRect(): [number, number, number, number] | null {
  if (!E.selA || !E.selB) return null;
  return [
    Math.min(E.selA[0], E.selB[0]),
    Math.min(E.selA[1], E.selB[1]),
    Math.max(E.selA[0], E.selB[0]),
    Math.max(E.selA[1], E.selB[1])
  ];
}
/** Copie le rectangle sélectionné dans le presse-papiers de l'éditeur ; renvoie le nombre de cases */
export function copySel(): number {
  const r = selRect();
  if (!r) return 0;
  E.clip = [];
  for (let y = r[1]; y <= r[3]; y++)
    E.clip.push(E.cur.floors[E.floor].rows[y].slice(r[0], r[2] + 1).split(''));
  return E.clip.length * E.clip[0].length;
}
/** Efface le rectangle sélectionné (sol) ; renvoie le nombre de cases changées */
export function clearSel(): number {
  const r = selRect();
  if (!r) return 0;
  let n = 0;
  for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if (plot(x, y, '.')) n++;
  return n;
}
/** Colle le presse-papiers, coin haut gauche en (x, y) ; renvoie le nombre de cases changées */
export function pasteAt(x: number, y: number): number {
  let n = 0;
  E.clip.forEach((row, dy) => row.forEach((c, dx) => plot(x + dx, y + dy, c) && n++));
  return n;
}
