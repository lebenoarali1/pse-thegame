/** Fichier : Cartes de l'éditeur : contrôle de fiabilité (départs, sortie, passages reliés, PNJ, objets inaccessibles, chemin du départ à la sortie sur tous les étages) (pur, sans dépendance au moteur) */
import type { MapDef, MapObject } from './maps';
import { npcIssues, walkable } from './mapNpcs';
import { describe, partnerOf, unlinked } from './mapObjects';

/** Une remarque : gravité, texte, et endroit à montrer (étage, colonne, ligne) */
export interface Issue {
  level: 'error' | 'warn';
  text: string;
  at?: [number, number, number];
}
/** Une case de la carte : étage, colonne, ligne */
export type Cell3 = [number, number, number];
/** Résultat du contrôle */
export interface Report {
  issues: Issue[];
  /** Chemin le plus court du départ à la sortie (cases, tous étages), vide s'il n'y en a pas */
  path: Cell3[];
  /** Nombre de départs et de sorties trouvés */
  starts: number;
  exits: number;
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
/** Cases franchissables selon qu'une porte verrouillée (e) passe ou non */
function passable(m: MapDef, f: number, x: number, y: number, locked: boolean): boolean {
  if (walkable(m, f, x, y)) return true;
  return locked && m.floors[f]?.rows[y]?.[x] === 'e';
}
/** Cases atteignables depuis des départs : marche à huit directions, escaliers et gaines reliés. Renvoie les distances (en pas) et le parent de chaque case */
export function reach(
  m: MapDef,
  starts: Cell3[],
  locked: boolean
): { seen: Set<number>; from: Map<number, number> } {
  const W = m.w,
    H = m.h,
    key = (f: number, x: number, y: number) => (f * H + y) * W + x,
    seen = new Set<number>(),
    from = new Map<number, number>(),
    q: Cell3[] = [];
  const link = new Map<number, Cell3>();
  for (const o of m.objects) {
    if (o.type !== 'stairs' && o.type !== 'vent') continue;
    const p = partnerOf(m, o);
    if (p) link.set(key(o.f, o.x, o.y), [p.f, p.x, p.y]);
  }
  for (const s of starts)
    if (passable(m, s[0], s[1], s[2], locked)) {
      seen.add(key(...s));
      q.push(s);
    }
  for (let i = 0; i < q.length; i++) {
    const [f, x, y] = q[i],
      k = key(f, x, y);
    const go = (nf: number, nx: number, ny: number) => {
      const nk = key(nf, nx, ny);
      if (seen.has(nk) || !passable(m, nf, nx, ny, locked)) return;
      seen.add(nk);
      from.set(nk, k);
      q.push([nf, nx, ny]);
    };
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!passable(m, f, nx, ny, locked)) continue;
      if (dx && dy && (!passable(m, f, x + dx, y, locked) || !passable(m, f, x, y + dy, locked))) continue;
      go(f, nx, ny);
    }
    const l = link.get(k);
    if (l) go(l[0], l[1], l[2]);
  }
  return { seen, from };
}
/** La case ou l'une de ses voisines est-elle atteignable ? (un ordinateur, un coffre sont des cases pleines : on les atteint de côté) */
function near(m: MapDef, seen: Set<number>, f: number, x: number, y: number): boolean {
  const key = (ff: number, xx: number, yy: number) => (ff * m.h + yy) * m.w + xx;
  if (seen.has(key(f, x, y))) return true;
  for (const [dx, dy] of DIRS.slice(0, 4))
    if (x + dx >= 0 && y + dy >= 0 && x + dx < m.w && y + dy < m.h && seen.has(key(f, x + dx, y + dy)))
      return true;
  return false;
}
const where = (m: MapDef, f: number) => ' (' + (m.floors[f]?.name ?? '?') + ')';
const label = (o: MapObject) =>
  o.type === 'pc'
    ? 'L’ordinateur'
    : o.type === 'safe'
      ? 'Le coffre'
      : o.type === 'poi'
        ? 'Le lieu « ' + String(o.props?.name || o.props?.kind || '') + ' »'
        : o.type === 'item'
          ? 'L’objet « ' + String(o.props?.name || 'Objet') + ' »'
          : 'L’objet';
/** Contrôle complet d'une carte */
export function checkAll(m: MapDef): Report {
  const issues: Issue[] = [],
    rep: Report = { issues, path: [], starts: 0, exits: 0 };
  const starts: Cell3[] = m.objects.filter(o => o.type === 'spawn').map(o => [o.f, o.x, o.y]);
  const exits: Cell3[] = [];
  m.floors.forEach((fl, f) =>
    fl.rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) if (r[x] === 'X') exits.push([f, x, y]);
    })
  );
  rep.starts = starts.length;
  rep.exits = exits.length;
  if (!starts.length)
    issues.push({
      level: 'error',
      text: 'Aucun point de départ : posez un 🚩 Départ pour placer les héros.'
    });
  if (!exits.length)
    issues.push({
      level: 'error',
      text: 'Aucune sortie : peignez une case ⬆ Sortie pour terminer la partie.'
    });
  for (const s of starts)
    if (!walkable(m, s[0], s[1], s[2]))
      issues.push({
        level: 'error',
        text: 'Un départ est dans un mur' + where(m, s[0]),
        at: s
      });
  /* chemin du départ à la sortie : sans, puis avec les portes verrouillées */
  const good = starts.filter(s => walkable(m, s[0], s[1], s[2]));
  if (good.length && exits.length) {
    const strict = reach(m, good, false),
      loose = reach(m, good, true),
      key = (c: Cell3) => (c[0] * m.h + c[2]) * m.w + c[1];
    const hit = exits.find(e => strict.seen.has(key(e)) || near(m, strict.seen, e[0], e[1], e[2]));
    const hitLoose = exits.find(e => loose.seen.has(key(e)) || near(m, loose.seen, e[0], e[1], e[2]));
    if (hit) {
      /* la sortie est une case franchissable : le chemin s'y termine ; sinon on s'arrête à côté */
      const goal = strict.seen.has(key(hit))
        ? hit
        : ((): Cell3 => {
            for (const [dx, dy] of DIRS.slice(0, 4)) {
              const c: Cell3 = [hit[0], hit[1] + dx, hit[2] + dy];
              if (strict.seen.has(key(c))) return c;
            }
            return hit;
          })();
      const p: Cell3[] = [];
      let k: number | undefined = key(goal);
      while (k !== undefined) {
        const x = k % m.w,
          y = Math.floor(k / m.w) % m.h,
          f = Math.floor(k / (m.w * m.h));
        p.push([f, x, y]);
        k = strict.from.get(k);
      }
      rep.path = p.reverse();
    } else if (hitLoose)
      issues.push({
        level: 'warn',
        text: 'Le chemin vers la sortie passe par une porte verrouillée : il faudra la débloquer.',
        at: hitLoose
      });
    else
      issues.push({
        level: 'error',
        text: 'La sortie est inaccessible depuis le départ : aucun chemin, même par les escaliers et les gaines.',
        at: exits[0]
      });
    /* objets du jeu qu'aucun héros ne peut atteindre */
    const seen = hitLoose ? loose.seen : strict.seen;
    for (const o of m.objects) {
      if (o.type !== 'pc' && o.type !== 'safe' && o.type !== 'poi' && o.type !== 'item') continue;
      if (near(m, seen, o.f, o.x, o.y)) continue;
      /* un objectif obligatoire qu'on ne peut pas atteindre rend la mission impossible */
      const goal = o.type === 'item' || (o.type === 'pc' && o.props?.a_dl === true),
        must = goal && o.props?.req !== false;
      issues.push({
        level: must ? 'error' : 'warn',
        text:
          label(o) +
          ' est inaccessible depuis le départ' +
          where(m, o.f) +
          (must ? ' : la mission est impossible' : ''),
        at: [o.f, o.x, o.y]
      });
    }
  }
  /* mission : messages minutés qui arrivent après la fin du temps */
  const lim = m.mission?.limit || 0;
  for (const q of m.mission?.msgs || [])
    if (lim && q.t > lim)
      issues.push({
        level: 'warn',
        text: 'Un message prévu à ' + q.t + ' s n’apparaîtra jamais : la mission dure ' + lim + ' s.'
      });
  for (const o of unlinked(m))
    issues.push({
      level: 'warn',
      text: describe(m, o) + ' n’est relié à rien',
      at: [o.f, o.x, o.y]
    });
  for (const n of m.npcs)
    for (const t of npcIssues(m, n))
      issues.push({ level: 'warn', text: t, at: [n.f, Math.floor(n.x), Math.floor(n.y)] });
  return rep;
}
/** Une phrase de bilan : « Carte jouable » ou le nombre d'erreurs et d'avertissements */
export function summary(r: Report): string {
  const e = r.issues.filter(i => i.level === 'error').length,
    w = r.issues.length - e;
  if (!e && !w) return 'Carte jouable : départ, sortie et chemin en ordre.';
  const p = (n: number, s: string) => n + ' ' + s + (n > 1 ? 's' : '');
  return [e ? p(e, 'erreur') : '', w ? p(w, 'avertissement') : ''].filter(Boolean).join(', ');
}
/** La carte peut-elle être jouée (aucune erreur) ? */
export const playable = (r: Report): boolean => !r.issues.some(i => i.level === 'error');
