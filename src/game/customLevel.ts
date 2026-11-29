/** Fichier : Niveau tiré d'une carte de l'éditeur : cases, zones, passages, lieux, interrupteurs, départs des héros, PNJ, caméras et sorties, au format que lit le moteur (pur, sans dépendance au moteur) */
import type { MapDef, MapNpc, Zone } from './maps';
import { HEROES, partnerOf } from './mapObjects';
import { walkable } from './mapNpcs';

/** Passage vers un autre étage : escalier (arrivée en coordonnées décimales) ou gaine (case d'arrivée) */
export interface Link {
  f: number;
  x: number;
  y: number;
  to: { f: number; x: number; y: number };
}
export interface Spot {
  x: number;
  y: number;
}
/** Un PNJ au format du moteur */
export interface CustomEnemy {
  id: string;
  name: string;
  type: string;
  f: number;
  x: number;
  y: number;
  opts: Record<string, unknown>;
}
/** Un héros et sa case de départ */
export interface Start {
  id: string;
  f: number;
  x: number;
  y: number;
}
export interface CustomLevel {
  nf: number;
  rows: string[][][];
  zones: Zone[][];
  stairs: Link[];
  vents: Link[];
  smk: (Spot | null)[];
  cafe: (Spot | null)[];
  meet: (Spot | null)[];
  prn: (Spot | null)[];
  /** Interrupteur de chaque étage (hors de la carte s'il n'y en a pas) */
  switches: Spot[];
  starts: Start[];
  enemies: CustomEnemy[];
  /** Cases de sortie (étage, colonne, ligne) */
  exits: [number, number, number][];
  /** Propriétés des ordinateurs, par « étage,colonne,ligne » */
  pcs: Record<string, Record<string, string | number | boolean>>;
}
const centre = (x: number, y: number): Spot => ({ x: x + 0.5, y: y + 0.5 });
/** Case franchissable voisine d'une case (sinon la case elle-même) : point d'arrivée d'un escalier */
function arrival(m: MapDef, f: number, x: number, y: number): Spot {
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1]
  ]) {
    const c = m.floors[f].rows[y + dy]?.[x + dx];
    if (walkable(m, f, x + dx, y + dy) && c !== 'U' && c !== 'N' && c !== 'V') return centre(x + dx, y + dy);
  }
  return centre(x, y);
}
/** Cases libres autour d'un départ, pour y poser les héros qui n'ont pas de départ à eux */
function around(m: MapDef, f: number, x: number, y: number, taken: Set<string>): [number, number] {
  for (let r = 0; r < 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const k = f + ',' + (x + dx) + ',' + (y + dy);
        if (!taken.has(k) && walkable(m, f, x + dx, y + dy)) return [x + dx, y + dy];
      }
  return [x, y];
}
/** Les quatre héros sur les départs : celui qui a son héros d'abord, les autres sur les départs restants puis autour du premier */
export function startsOf(m: MapDef): Start[] {
  const spawns = m.objects.filter(o => o.type === 'spawn'),
    out: Start[] = [],
    taken = new Set<string>(),
    free = spawns.slice();
  const put = (id: string, f: number, x: number, y: number) => {
    out.push({ id, f, x: x + 0.5, y: y + 0.5 });
    taken.add(f + ',' + x + ',' + y);
  };
  for (const [id] of HEROES) {
    const i = free.findIndex(o => o.props?.hero === id);
    if (i >= 0) {
      const o = free.splice(i, 1)[0];
      put(id, o.f, o.x, o.y);
    }
  }
  for (const [id] of HEROES) {
    if (out.some(s => s.id === id)) continue;
    const o = free.shift();
    if (o) put(id, o.f, o.x, o.y);
    else {
      const b = spawns[0] || { f: 0, x: 1, y: 1 },
        [x, y] = around(m, b.f, b.x, b.y, taken);
      put(id, b.f, x, y);
    }
  }
  return out;
}
/** Un PNJ de la carte, au format du moteur : ronde (aller-retour déplié), regard, balayage, départ différé */
export function enemyOf(n: MapNpc): CustomEnemy {
  const opts: Record<string, unknown> = { fov: n.fov, range: n.range, sp: n.speed };
  const pts = n.route.map(p => ({ x: p.x, y: p.y, wait: p.wait || 0 }));
  if (n.loop && n.back && pts.length > 2) for (let i = pts.length - 2; i >= 1; i--) pts.push({ ...pts[i] });
  if (pts.length) {
    opts.route = pts;
    opts.loop = n.loop;
  } else {
    const base = ((n.face ?? 0) * Math.PI) / 180;
    opts.face = base;
    if ((n.sweep || 0) > 0)
      opts.scan = { base, amp: ((n.sweep || 0) * Math.PI) / 180, period: n.period || 8 };
  }
  if (n.delay) opts.wait = n.delay;
  if (n.calm) opts.calm = true;
  if (n.tech) opts.tech = true;
  if (n.cafe) opts.cafe = true;
  if (n.smoke) opts.smoke = true;
  return { id: n.id, name: n.name, type: n.kind, f: n.f, x: n.x, y: n.y, opts };
}
/** Construit le niveau jouable d'une carte */
export function buildLevel(m: MapDef): CustomLevel {
  const nf = m.floors.length,
    lv: CustomLevel = {
      nf,
      rows: m.floors.map(f => f.rows.map(r => r.split(''))),
      zones: m.floors.map(f => f.zones.map(z => [...z] as Zone)),
      stairs: [],
      vents: [],
      smk: Array.from({ length: nf }, () => null),
      cafe: Array.from({ length: nf }, () => null),
      meet: Array.from({ length: nf }, () => null),
      prn: Array.from({ length: nf }, () => null),
      switches: Array.from({ length: nf }, () => ({ x: -99, y: -99 })),
      starts: startsOf(m),
      enemies: m.npcs.map(enemyOf),
      exits: [],
      pcs: {}
    };
  const seenSw = new Set<number>();
  const kinds: Record<string, (Spot | null)[]> = {
    smoke: lv.smk,
    cafe: lv.cafe,
    meeting: lv.meet,
    print: lv.prn
  };
  for (const o of m.objects) {
    if (o.type === 'stairs' || o.type === 'vent') {
      const p = partnerOf(m, o);
      if (!p) continue;
      if (o.type === 'vent') lv.vents.push({ f: o.f, x: o.x, y: o.y, to: { f: p.f, x: p.x, y: p.y } });
      else lv.stairs.push({ f: o.f, x: o.x, y: o.y, to: { f: p.f, ...arrival(m, p.f, p.x, p.y) } });
    } else if (o.type === 'poi') {
      const a = kinds[String(o.props?.kind)];
      if (a && !a[o.f]) a[o.f] = centre(o.x, o.y);
    } else if (o.type === 'switch') {
      if (!seenSw.has(o.f)) {
        seenSw.add(o.f);
        lv.switches[o.f] = centre(o.x, o.y);
      }
    } else if (o.type === 'camera') {
      const p = o.props || {},
        base = (Number(p.angle) * Math.PI) / 180;
      lv.enemies.push({
        id: o.id,
        name: 'Caméra',
        type: 'camera',
        f: o.f,
        x: o.x + 0.5,
        y: o.y + 0.5,
        opts: {
          fov: Number(p.fov) || 60,
          range: Number(p.range) || 8,
          scan: { base, amp: ((Number(p.sweep) || 0) * Math.PI) / 180, period: Number(p.period) || 10 }
        }
      });
    } else if (o.type === 'pc') lv.pcs[o.f + ',' + o.x + ',' + o.y] = { ...o.props };
  }
  m.floors.forEach((fl, f) =>
    fl.rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) if (r[x] === 'X') lv.exits.push([f, x, y]);
    })
  );
  return lv;
}
/** Poids du sol à dessiner (pixels de canevas) : un canevas par étage, limité par la mémoire des téléphones */
export function floorPixels(m: MapDef): number {
  const s = m.w + m.h;
  return m.floors.length * ((s * 32 + 140) * (s * 16 + 220));
}
/** Limite de mémoire de sol pour jouer une carte (environ 20 millions de pixels au total, un étage au plus 16 millions) */
export const PLAY_MAX_PIXELS = 20_000_000;
/** Une carte est-elle trop grande pour être jouée ? Renvoie la phrase d'explication, ou '' */
export function tooBig(m: MapDef): string {
  const s = m.w + m.h,
    one = (s * 32 + 140) * (s * 16 + 220);
  if (one <= 16_000_000 && floorPixels(m) <= PLAY_MAX_PIXELS) return '';
  return (
    'Carte trop grande pour être jouée (' +
    m.w +
    ' × ' +
    m.h +
    ' sur ' +
    m.floors.length +
    ' étage' +
    (m.floors.length > 1 ? 's' : '') +
    ') : le sol de chaque étage est dessiné en une image, trop lourde pour un téléphone. Limite : environ 60 × 40 sur 3 étages, ou 80 × 60 sur 1 étage.'
  );
}
