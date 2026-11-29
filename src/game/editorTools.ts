/** Fichier : Éditeur de cartes : opérations sur les cases (crayon, ligne, remplissage, sélection, copier, coller) */
import { E } from './editorState';
import { flipH, flipV, rotCW, shapeCells, type Cell } from './gridOps';
import { TYPE_BY, makeObject, moveObjectsIn } from './mapObjects';
import { freeName, moveNpcsIn, newNpcId } from './mapNpcs';
import type { MapNpc, MapObject } from './maps';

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
  for (const [x, y] of shapeCells('line', [x0, y0], [x1, y1])) if (plot(x, y, ch)) changed = true;
  return changed;
}
/** Pose une forme (ligne, rectangle, rectangle plein) de a à b ; renvoie le nombre de cases changées */
export function shape(tool: string, a: Cell, b: Cell, ch: string): number {
  let n = 0;
  for (const [x, y] of shapeCells(tool, a, b)) if (plot(x, y, ch)) n++;
  return n;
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
  /* les objets de la zone suivent le motif (sans leurs liens) */
  E.clipObjs = E.cur.objects
    .filter(o => o.f === E.floor && o.x >= r[0] && o.x <= r[2] && o.y >= r[1] && o.y <= r[3])
    .map(o => {
      const props = { ...o.props };
      delete props.to;
      return { ...o, x: o.x - r[0], y: o.y - r[1], props };
    });
  /* les PNJ dont le départ est dans la zone suivent aussi, avec leur ronde */
  E.clipNpcs = E.cur.npcs
    .filter(n => n.f === E.floor && n.x >= r[0] && n.x < r[2] + 1 && n.y >= r[1] && n.y < r[3] + 1)
    .map(n => {
      const c = JSON.parse(JSON.stringify(n)) as MapNpc;
      c.x -= r[0];
      c.y -= r[1];
      c.route.forEach(p => {
        p.x -= r[0];
        p.y -= r[1];
      });
      return c;
    });
  return E.clip.length * E.clip[0].length;
}
/** Efface le rectangle sélectionné (sol) ; renvoie le nombre de cases changées */
export function clearSel(): number {
  const r = selRect();
  if (!r) return 0;
  let n = 0;
  for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if (plot(x, y, '.')) n++;
  /* les objets libres de la zone partent avec elle (ceux attachés à une case disparaissent avec la case) */
  const before = E.cur.objects.length;
  E.cur.objects = E.cur.objects.filter(
    o =>
      !(o.f === E.floor && o.x >= r[0] && o.x <= r[2] && o.y >= r[1] && o.y <= r[3] && TYPE_BY[o.type]?.pure)
  );
  const nb = E.cur.npcs.length;
  E.cur.npcs = E.cur.npcs.filter(
    q => !(q.f === E.floor && q.x >= r[0] && q.x < r[2] + 1 && q.y >= r[1] && q.y < r[3] + 1)
  );
  return n + before - E.cur.objects.length + nb - E.cur.npcs.length;
}
/** Colle le presse-papiers (cases et objets), coin haut gauche en (x, y) ; renvoie le nombre de cases et d'objets changés */
export function pasteAt(x: number, y: number): number {
  let n = 0;
  E.clip.forEach((row, dy) => row.forEach((c, dx) => plot(x + dx, y + dy, c) && n++));
  for (const o of E.clipObjs) {
    const nx = x + o.x,
      ny = y + o.y;
    if (!inMap(nx, ny)) continue;
    E.cur.objects = E.cur.objects.filter(
      e => !(e.f === E.floor && e.x === nx && e.y === ny && e.type === o.type)
    );
    const c: MapObject = makeObject(E.cur, o.type, E.floor, nx, ny, o.props || {});
    if (o.r !== undefined) c.r = o.r;
    E.cur.objects.push(c);
    n++;
  }
  for (const q of E.clipNpcs) {
    if (!inMap(Math.floor(x + q.x), Math.floor(y + q.y))) continue;
    const c = JSON.parse(JSON.stringify(q)) as MapNpc;
    c.id = newNpcId(E.cur);
    c.f = E.floor;
    c.x = x + q.x;
    c.y = y + q.y;
    if (E.cur.npcs.some(e => e.name === c.name)) c.name = freeName(E.cur);
    c.route = c.route
      .map(p => ({ ...p, x: x + p.x, y: y + p.y }))
      .filter(p => inMap(Math.floor(p.x), Math.floor(p.y)));
    E.cur.npcs.push(c);
    n++;
  }
  return n;
}
/** Applique un miroir ou une rotation au contenu de la sélection (rotation autour du centre) ; renvoie le nombre de cases changées */
export function selTransform(op: 'flipH' | 'flipV' | 'rot'): number {
  const r = selRect();
  if (!r) return 0;
  const f = E.cur.floors[E.floor],
    before = f.rows.slice(),
    g: string[][] = [];
  for (let y = r[1]; y <= r[3]; y++) g.push(f.rows[y].slice(r[0], r[2] + 1).split(''));
  const out = op === 'flipH' ? flipH(g) : op === 'flipV' ? flipV(g) : rotCW(g);
  const oh = out.length,
    ow = oh ? out[0].length : 0;
  /* le nouveau rectangle reste centré sur l'ancien, puis il est ramené dans la carte si possible */
  const cx = (r[0] + r[2] + 1) / 2,
    cy = (r[1] + r[3] + 1) / 2;
  let nx = Math.round(cx - ow / 2),
    ny = Math.round(cy - oh / 2);
  nx = Math.max(0, Math.min(E.cur.w - ow, nx));
  ny = Math.max(0, Math.min(E.cur.h - oh, ny));
  const rw = r[2] - r[0] + 1,
    rh = r[3] - r[1] + 1;
  const place = (x: number, y: number): [number, number] => {
    const lx = x - r[0],
      ly = y - r[1];
    return op === 'flipH'
      ? [r[0] + rw - 1 - lx, y]
      : op === 'flipV'
        ? [x, r[1] + rh - 1 - ly]
        : [nx + rh - 1 - ly, ny + lx];
  };
  moveObjectsIn(E.cur, E.floor, r, place);
  moveNpcsIn(E.cur, E.floor, r, place);
  for (let y = r[1]; y <= r[3]; y++) plot2(y, r[0], r[2], '.');
  for (let dy = 0; dy < oh; dy++) for (let dx = 0; dx < ow; dx++) plot(nx + dx, ny + dy, out[dy][dx]);
  E.selA = [Math.max(0, nx), Math.max(0, ny)];
  E.selB = [Math.min(E.cur.w - 1, nx + ow - 1), Math.min(E.cur.h - 1, ny + oh - 1)];
  let n = 0;
  f.rows.forEach((row, y) => {
    if (row !== before[y]) for (let x = 0; x < row.length; x++) if (row[x] !== before[y][x]) n++;
  });
  return n;
}
/** Vide une portion de ligne (sol) sans compter */
function plot2(y: number, x0: number, x1: number, ch: string) {
  for (let x = x0; x <= x1; x++) plot(x, y, ch);
}
/** Sélectionne tout l'étage affiché */
export function selectAll() {
  E.selA = [0, 0];
  E.selB = [E.cur.w - 1, E.cur.h - 1];
}
/** Applique un miroir ou une rotation au presse-papiers (avant de coller) */
export function clipTransform(op: 'flipH' | 'flipV' | 'rot') {
  if (!E.clip.length) return;
  const h = E.clip.length,
    w = E.clip[0].length;
  E.clip = op === 'flipH' ? flipH(E.clip) : op === 'flipV' ? flipV(E.clip) : rotCW(E.clip);
  E.clipObjs = E.clipObjs.map(o => ({
    ...o,
    x: op === 'flipH' ? w - 1 - o.x : op === 'flipV' ? o.x : h - 1 - o.y,
    y: op === 'flipH' ? o.y : op === 'flipV' ? h - 1 - o.y : o.x
  }));
  /* PNJ : coordonnées décimales (le centre d'une case vaut x + 0,5) */
  const tx = (x: number, y: number): [number, number] =>
    op === 'flipH' ? [w - x, y] : op === 'flipV' ? [x, h - y] : [h - y, x];
  E.clipNpcs = E.clipNpcs.map(q => {
    const [nx, ny] = tx(q.x, q.y);
    return {
      ...q,
      x: nx,
      y: ny,
      route: q.route.map(p => {
        const [px, py] = tx(p.x, p.y);
        return { ...p, x: px, y: py };
      })
    };
  });
}

/** Ajoute une zone de matière de sol (rectangle entre deux cases) sur l'étage affiché ; elle recouvre les zones précédentes */
export function addZone(a: Cell, b: Cell, mat: string): boolean {
  const x0 = Math.max(0, Math.min(a[0], b[0])),
    y0 = Math.max(0, Math.min(a[1], b[1])),
    x1 = Math.min(E.cur.w - 1, Math.max(a[0], b[0])),
    y1 = Math.min(E.cur.h - 1, Math.max(a[1], b[1]));
  if (x0 > x1 || y0 > y1) return false;
  E.cur.floors[E.floor].zones.push([x0, y0, x1, y1, mat]);
  return true;
}
