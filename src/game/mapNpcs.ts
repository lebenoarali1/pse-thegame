/** Fichier : Cartes de l'éditeur : PNJ (types, valeurs par défaut), rondes (chemins, durée du cycle, points inaccessibles), cônes de vision, aperçu animé (pur, sans dépendance au moteur) */
import type { MapDef, MapNpc } from './maps';

/** Un type de PNJ : libellé, icône, couleur du repère, vision et vitesse par défaut */
export interface NpcKind {
  key: string;
  label: string;
  icon: string;
  col: string;
  fov: number;
  range: number;
  speed: number;
}
export const NPC_KINDS: NpcKind[] = [
  { key: 'employe', label: 'Employé', icon: '🧑‍💼', col: '#4f7bd9', fov: 70, range: 5, speed: 1 },
  { key: 'vigile', label: 'Vigile', icon: '💂', col: '#c0392b', fov: 84, range: 8, speed: 1 },
  { key: 'manager', label: 'Manager', icon: '👔', col: '#8e5bd1', fov: 80, range: 8, speed: 1.2 },
  { key: 'beaugosse', label: 'Sécurité', icon: '😎', col: '#d9822b', fov: 80, range: 7, speed: 1 },
  { key: 'drh', label: 'DRH', icon: '🗂', col: '#2a9d8f', fov: 72, range: 8, speed: 1.1 },
  { key: 'assistante', label: 'Assistante', icon: '📞', col: '#d6639a', fov: 90, range: 7, speed: 1 },
  { key: 'dg', label: 'Direction', icon: '🎩', col: '#444b57', fov: 100, range: 7, speed: 1.2 }
];
export const NPC_BY: Record<string, NpcKind> = Object.fromEntries(NPC_KINDS.map(k => [k.key, k]));
/** Type connu ou, à défaut, l'employé */
export const kindOf = (key: string): NpcKind => NPC_BY[key] || NPC_KINDS[0];

/** Façons de parcourir la ronde */
export const NPC_MODES: [string, string][] = [
  ['loop', 'Circuit (retour au premier point)'],
  ['back', 'Aller-retour'],
  ['once', 'Une seule fois']
];
/** Mode de ronde d'un PNJ */
export const modeOf = (n: MapNpc): string => (!n.loop ? 'once' : n.back ? 'back' : 'loop');
/** Règle le mode de ronde d'un PNJ */
export function setMode(n: MapNpc, mode: string) {
  n.loop = mode !== 'once';
  if (mode === 'back') n.back = true;
  else delete n.back;
}

/** Identifiant libre */
export function newNpcId(m: MapDef): string {
  const used = new Set(m.npcs.map(n => n.id));
  for (;;) {
    const id = 'n' + Math.random().toString(36).slice(2, 7);
    if (!used.has(id)) return id;
  }
}
/** Prénoms donnés aux PNJ posés, dans l'ordre */
const NAMES = [
  'Camille',
  'Théo',
  'Inès',
  'Hugo',
  'Léa',
  'Nathan',
  'Sofia',
  'Yanis',
  'Manon',
  'Louis',
  'Jade',
  'Enzo',
  'Zoé',
  'Adam',
  'Lina',
  'Paul'
];
/** Nom libre d'après le nombre de PNJ déjà posés */
export function freeName(m: MapDef): string {
  const used = new Set(m.npcs.map(n => n.name));
  for (const n of NAMES) if (!used.has(n)) return n;
  for (let i = m.npcs.length + 1; ; i++) if (!used.has('PNJ ' + i)) return 'PNJ ' + i;
}
/** Crée un PNJ au centre d'une case (sans le ranger dans la carte) */
export function makeNpc(m: MapDef, kind: string, f: number, x: number, y: number): MapNpc {
  const k = kindOf(kind);
  return {
    id: newNpcId(m),
    name: freeName(m),
    kind: k.key,
    f,
    x: x + 0.5,
    y: y + 0.5,
    fov: k.fov,
    range: k.range,
    speed: k.speed,
    route: [],
    loop: true,
    face: 0
  };
}
/** Le PNJ posé sur une case de l'étage f (la case de départ), s'il y en a un */
export const npcAt = (m: MapDef, f: number, x: number, y: number): MapNpc | undefined =>
  m.npcs.find(n => n.f === f && Math.floor(n.x) === x && Math.floor(n.y) === y);
/** Indice du point de ronde situé sur une case, ou -1 */
export const pointAt = (n: MapNpc, x: number, y: number): number =>
  n.route.findIndex(p => Math.floor(p.x) === x && Math.floor(p.y) === y);

/** Cases infranchissables (mêmes que le moteur) */
const SOLID = new Set('# crdpmbTSxBPoWkeGMwaFu'.split(''));
/** Cases qui arrêtent le regard (les portes fermées aussi) */
const BLOCK = new Set('# cr1234'.split(''));
/** La case est-elle franchissable à pied ? */
export function walkable(m: MapDef, f: number, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  return !SOLID.has(m.floors[f]?.rows[y]?.[x] ?? ' ');
}
const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
];
/** Plus court chemin à pied entre deux cases (8 directions, sans couper les angles) : liste de centres de cases, ou null si impossible */
export function findRoute(
  m: MapDef,
  f: number,
  a: [number, number],
  b: [number, number]
): [number, number][] | null {
  const sx = Math.floor(a[0]),
    sy = Math.floor(a[1]),
    tx = Math.floor(b[0]),
    ty = Math.floor(b[1]);
  if (!walkable(m, f, sx, sy) || !walkable(m, f, tx, ty)) return null;
  if (sx === tx && sy === ty) return [[sx + 0.5, sy + 0.5]];
  const W = m.w,
    dist = new Float64Array(W * m.h).fill(Infinity),
    from = new Int32Array(W * m.h).fill(-1),
    heap: [number, number][] = [];
  const push = (d: number, k: number) => {
    heap.push([d, k]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          r = l + 1;
        let s = i;
        if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
        if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
        if (s === i) break;
        [heap[s], heap[i]] = [heap[i], heap[s]];
        i = s;
      }
    }
    return top;
  };
  const start = sy * W + sx,
    goal = ty * W + tx;
  dist[start] = 0;
  push(0, start);
  while (heap.length) {
    const [d, k] = pop();
    if (d > dist[k]) continue;
    if (k === goal) break;
    const cx = k % W,
      cy = (k - cx) / W;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx,
        ny = cy + dy;
      if (!walkable(m, f, nx, ny)) continue;
      if (dx && dy && (!walkable(m, f, cx + dx, cy) || !walkable(m, f, cx, cy + dy))) continue;
      const nk = ny * W + nx,
        nd = d + (dx && dy ? Math.SQRT2 : 1);
      if (nd < dist[nk]) {
        dist[nk] = nd;
        from[nk] = k;
        push(nd, nk);
      }
    }
  }
  if (from[goal] < 0) return null;
  const out: [number, number][] = [];
  for (let k = goal; k >= 0; k = from[k]) {
    out.push([(k % W) + 0.5, Math.floor(k / W) + 0.5]);
    if (k === start) break;
  }
  return out.reverse();
}
const len = (p: [number, number][]) => {
  let d = 0;
  for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return d;
};

/** Un tronçon de ronde : d'un point (ou du départ) au suivant */
export interface Leg {
  /** Indice du point d'arrivée dans la ronde */
  to: number;
  pts: [number, number][];
  /** Longueur en cases */
  len: number;
  /** Faux si aucun chemin à pied n'existe (le tronçon est alors tracé en ligne droite) */
  ok: boolean;
  /** Attente à l'arrivée (secondes) */
  wait: number;
}
/** Analyse d'une ronde */
export interface RouteInfo {
  /** Tronçons dans l'ordre : départ vers le point 1, puis point 1 vers 2, etc. (sans le retour) */
  legs: Leg[];
  /** Tronçon de retour au premier point (circuit) ou tronçons de retour (aller-retour) */
  back: Leg[];
  /** Indices des points de ronde inaccessibles (dans un mur, ou sans chemin depuis le précédent) */
  bad: number[];
  /** Le départ lui-même est-il dans un mur ? */
  badStart: boolean;
  /** Durée d'un tour complet en secondes (0 si la ronde n'est pas répétée) */
  cycle: number;
  /** Durée du parcours jusqu'à l'arrivée sur le dernier point, départ différé compris */
  total: number;
}
const straight = (a: [number, number], b: [number, number]): [number, number][] => [a, b];
/** Chemins, durées et points inaccessibles de la ronde d'un PNJ */
export function analyzeRoute(m: MapDef, n: MapNpc): RouteInfo {
  const info: RouteInfo = { legs: [], back: [], bad: [], badStart: false, cycle: 0, total: 0 };
  const r = n.route;
  if (!r.length) return info;
  info.badStart = !walkable(m, n.f, Math.floor(n.x), Math.floor(n.y));
  const mk = (a: [number, number], b: [number, number], to: number, wait: number): Leg => {
    const p = findRoute(m, n.f, a, b),
      ok = !!p,
      pts = p || straight(a, b);
    return { to, pts, len: len(pts), ok, wait };
  };
  let prev: [number, number] = [n.x, n.y];
  r.forEach((p, i) => {
    const l = mk(prev, [p.x, p.y], i, p.wait || 0);
    if (!l.ok) info.bad.push(i);
    info.legs.push(l);
    prev = [p.x, p.y];
  });
  const sp = Math.max(0.1, n.speed);
  info.total = (n.delay || 0) + info.legs.reduce((s, l) => s + l.len / sp + l.wait, 0);
  if (n.loop && r.length > 1) {
    if (n.back) {
      for (let i = r.length - 2; i >= 0; i--) {
        const a = info.legs[i + 1],
          l: Leg = {
            to: i,
            pts: a.pts.slice().reverse(),
            len: a.len,
            ok: a.ok,
            wait: r[i].wait || 0
          };
        info.back.push(l);
      }
      /* le tour va de l'arrivée sur le premier point à l'arrivée suivante : l'attente du premier point en fait partie */
      const run = info.legs.slice(1).concat(info.back);
      info.cycle = run.reduce((s, l) => s + l.len / sp + l.wait, 0);
    } else {
      const l = mk([r[r.length - 1].x, r[r.length - 1].y], [r[0].x, r[0].y], 0, r[0].wait || 0);
      /* le retour échoue aussi quand le dernier point est lui-même inaccessible : on ne le reproche alors pas au premier */
      if (!l.ok && !info.bad.includes(0) && !info.bad.includes(r.length - 1)) info.bad.push(0);
      info.back.push(l);
      const run = info.legs.slice(1).concat(info.back);
      info.cycle = run.reduce((s, x) => s + x.len / sp + x.wait, 0);
    }
  }
  return info;
}

/** Un échantillon de l'aperçu : position et instant */
export interface Sample {
  x: number;
  y: number;
  t: number;
}
/** Trajectoire horodatée d'un PNJ : départ, parcours, pauses ; `from` est l'indice du premier échantillon du tour répété (-1 : pas de tour) */
export interface Timeline {
  s: Sample[];
  from: number;
  cycle: number;
}
/** Construit la trajectoire horodatée (pour l'aperçu animé) */
export function timeline(m: MapDef, n: MapNpc): Timeline {
  const tl: Timeline = { s: [{ x: n.x, y: n.y, t: 0 }], from: -1, cycle: 0 };
  if (!n.route.length) return tl;
  const info = analyzeRoute(m, n),
    sp = Math.max(0.1, n.speed);
  let t = n.delay || 0;
  const add = (x: number, y: number) => tl.s.push({ x, y, t });
  add(n.x, n.y);
  const walk = (l: Leg, last: boolean) => {
    for (let i = 1; i < l.pts.length; i++) {
      t += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]) / sp;
      add(l.pts[i][0], l.pts[i][1]);
    }
    if (!last && l.wait > 0) {
      t += l.wait;
      add(l.pts[l.pts.length - 1][0], l.pts[l.pts.length - 1][1]);
    }
  };
  walk(info.legs[0], false);
  tl.from = tl.s.length - 1 - (info.legs[0].wait > 0 ? 1 : 0);
  if (n.loop && n.route.length > 1) {
    const base = tl.s[tl.from].t,
      tour = info.legs.slice(1).concat(info.back);
    /* le tour repart de l'arrivée sur le premier point, attente comprise, et s'achève à l'arrivée suivante */
    tour.forEach((l, i) => walk(l, i === tour.length - 1));
    tl.cycle = t - base;
  } else {
    info.legs.slice(1).forEach(l => walk(l, false));
    tl.from = -1;
  }
  return tl;
}
/** Position d'un PNJ à l'instant t de l'aperçu */
export function posAt(tl: Timeline, t: number): [number, number] {
  const s = tl.s;
  if (s.length === 1) return [s[0].x, s[0].y];
  if (tl.cycle > 0 && tl.from >= 0 && t > s[tl.from].t) t = s[tl.from].t + ((t - s[tl.from].t) % tl.cycle);
  if (t <= s[0].t) return [s[0].x, s[0].y];
  for (let i = 1; i < s.length; i++)
    if (t <= s[i].t) {
      const a = s[i - 1],
        b = s[i],
        k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
      return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
    }
  const e = s[s.length - 1];
  return [e.x, e.y];
}
/** Direction du regard (radians) : celle de la marche, ou celle réglée quand le PNJ ne bouge pas */
export function faceAt(n: MapNpc, tl: Timeline, t: number): number {
  if (tl.s.length > 1) {
    /* à l'arrêt, le PNJ garde le regard de sa dernière marche, ou à défaut regarde vers où il va */
    for (const [a, b] of [
      [t, t + 0.4],
      [t - 0.4, t]
    ]) {
      const [x, y] = posAt(tl, Math.max(0, a)),
        [x2, y2] = posAt(tl, b);
      if (Math.hypot(x2 - x, y2 - y) > 0.01) return Math.atan2(y2 - y, x2 - x);
    }
  }
  return ((n.face ?? 0) * Math.PI) / 180;
}
/** Direction initiale du regard d'un PNJ (radians) */
export function baseFace(m: MapDef, n: MapNpc): number {
  const r = n.route[0];
  if (r) {
    const info = analyzeRoute(m, n),
      p = info.legs[0]?.pts;
    if (p && p.length > 1) return Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
    return Math.atan2(r.y - n.y, r.x - n.x);
  }
  return ((n.face ?? 0) * Math.PI) / 180;
}
/** Polygone du cône de vision (arrêté par les murs et les portes fermées) : points en coordonnées de carte */
export function conePoly(
  m: MapDef,
  f: number,
  x: number,
  y: number,
  face: number,
  fov: number,
  range: number
) {
  const pts: [number, number][] = [[x, y]],
    half = (fov * Math.PI) / 360,
    st = Math.max(8, Math.round(fov / 5));
  const rows = m.floors[f]?.rows;
  for (let i = 0; i <= st; i++) {
    const a = face - half + (2 * half * i) / st,
      ca = Math.cos(a),
      sa = Math.sin(a);
    let d = 0;
    while (d < range) {
      const nx = x + ca * (d + 0.25),
        ny = y + sa * (d + 0.25),
        c = rows?.[Math.floor(ny)]?.[Math.floor(nx)] ?? ' ';
      if (BLOCK.has(c)) break;
      d += 0.25;
    }
    pts.push([x + ca * d, y + sa * d]);
  }
  return pts;
}
/** Durée en secondes, écrite « 1 min 05 s » */
export function dur(s: number): string {
  const t = Math.round(s);
  return t >= 60 ? Math.floor(t / 60) + ' min ' + String(t % 60).padStart(2, '0') + ' s' : t + ' s';
}
/** Remarques sur un PNJ : départ ou point dans un mur, point inaccessible */
export function npcIssues(m: MapDef, n: MapNpc): string[] {
  const out: string[] = [],
    where = ' (' + (m.floors[n.f]?.name ?? '?') + ')';
  if (!walkable(m, n.f, Math.floor(n.x), Math.floor(n.y))) out.push(n.name + ' est dans un mur' + where);
  for (const i of analyzeRoute(m, n).bad)
    out.push(n.name + ' : le point ' + (i + 1) + ' est inaccessible' + where);
  return out;
}
/** Remarques sur les PNJ d'une carte */
export const checkNpcs = (m: MapDef): string[] => m.npcs.flatMap(n => npcIssues(m, n));

/** Déplace les PNJ dont le départ est dans un rectangle (x0, y0, x1, y1 inclus) de l'étage f, et les points de leur ronde situés dans ce rectangle */
export function moveNpcsIn(
  m: MapDef,
  f: number,
  r: [number, number, number, number],
  fn: (x: number, y: number) => [number, number]
) {
  const inR = (x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
  const mv = (p: { x: number; y: number }) => {
    const cx = Math.floor(p.x),
      cy = Math.floor(p.y),
      [nx, ny] = fn(cx, cy);
    p.x = nx + (p.x - cx);
    p.y = ny + (p.y - cy);
  };
  for (const n of m.npcs) {
    if (n.f !== f || !inR(Math.floor(n.x), Math.floor(n.y))) continue;
    mv(n);
    for (const p of n.route) if (inR(Math.floor(p.x), Math.floor(p.y))) mv(p);
  }
}
