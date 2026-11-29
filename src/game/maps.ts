/** Fichier : Cartes autonomes (format v2) : taille de 8 à 100 cases, 1 à 5 étages, objets et PNJ ; création, redimensionnement, étages, import et export JSON, bibliothèque locale (pur, sans dépendance au moteur) */
import { cleanMission, type Mission } from './mission';

/** Taille minimale et maximale d'une carte (cases), nombre d'étages permis */
export const MAP_MIN = 8,
  MAP_MAX = 100,
  FLOORS_MIN = 1,
  FLOORS_MAX = 5;

/** Zone de sol : [x0, y0, x1, y1, matière] ; la dernière zone qui contient la case l'emporte */
export type Zone = [number, number, number, number, string];

/** Un étage : nom, lignes de caractères (une par rangée) et zones de matière de sol */
export interface MapFloor {
  name: string;
  rows: string[];
  zones: Zone[];
}

/** Objet posé sur la carte (interrupteur, PC, caméra, point d'intérêt, etc.) ; x et y sont des cases entières */
export interface MapObject {
  id: string;
  type: string;
  f: number;
  x: number;
  y: number;
  /** Orientation en quarts de tour (0 à 3) */
  r?: number;
  props?: Record<string, string | number | boolean>;
}

/** Point de passage d'une ronde : case et attente en secondes */
export interface RoutePoint {
  x: number;
  y: number;
  wait: number;
}

/** PNJ : type, nom, position, vision, vitesse et ronde */
export interface MapNpc {
  id: string;
  name: string;
  kind: string;
  f: number;
  x: number;
  y: number;
  fov: number;
  range: number;
  speed: number;
  route: RoutePoint[];
  /** Ronde en circuit (retour au premier point) ; faux : le parcours s'arrête au dernier point */
  loop: boolean;
  /** Avec loop : aller-retour sur les mêmes points au lieu d'un circuit */
  back?: boolean;
  /** Secondes avant le premier déplacement */
  delay?: number;
  /** Fait des pauses à la cafétéria, au coin fumeur */
  cafe?: boolean;
  smoke?: boolean;
  /** Sans ronde : direction du regard (degrés, 0 vers la droite), balayage de part et d'autre et durée d'un balayage */
  face?: number;
  sweep?: number;
  period?: number;
  /** Ne donne pas l'alerte ; technicien */
  calm?: boolean;
  tech?: boolean;
}

/** Une carte complète */
export interface MapDef {
  v: 2;
  id: string;
  name: string;
  w: number;
  h: number;
  floors: MapFloor[];
  objects: MapObject[];
  npcs: MapNpc[];
  /** Mission : briefing, temps, messages minutés, fin ; les objectifs viennent des objets posés */
  mission?: Mission;
  /** Date de dernière modification (ms) */
  updated: number;
  /** Carte livrée avec le jeu : lecture seule (non enregistrée dans la bibliothèque) */
  builtin?: boolean;
}

/** Cases dessinables : caractère, libellé, couleur, symbole, famille */
export interface Tile {
  c: string;
  n: string;
  col: string;
  g: string;
  group: string;
}
export const TILES: Tile[] = [
  { c: '.', n: 'Sol', col: '#3d4d69', g: '', group: 'Structure' },
  { c: '#', n: 'Mur', col: '#a9b4c4', g: '', group: 'Structure' },
  { c: 'c', n: 'Cloison', col: '#7a8a99', g: '', group: 'Structure' },
  { c: ' ', n: 'Vide', col: '#000', g: '', group: 'Structure' },
  { c: 'k', n: 'Garde-corps', col: '#8aa0b8', g: '┃', group: 'Structure' },
  { c: 'G', n: 'Cloison vitrée', col: '#9fd3e6', g: '▥', group: 'Structure' },
  { c: 'd', n: 'Bureau', col: '#c9a46a', g: '🖥', group: 'Mobilier' },
  { c: 'p', n: 'Plante', col: '#2f9e57', g: '🌿', group: 'Mobilier' },
  { c: 'm', n: 'Machine à café', col: '#d9dde4', g: '☕', group: 'Mobilier' },
  { c: 'b', n: 'Banquette', col: '#c0504d', g: '', group: 'Mobilier' },
  { c: 'x', n: 'Copieur, frigo', col: '#e8eaee', g: '🖨', group: 'Mobilier' },
  { c: 'r', n: 'Baie serveur', col: '#27323f', g: '▤', group: 'Mobilier' },
  { c: 'B', n: 'Bar, buffet', col: '#b9774a', g: '🍸', group: 'Mobilier' },
  { c: 'P', n: 'Table de beer pong', col: '#3f8f9f', g: '🏓', group: 'Mobilier' },
  { c: 'o', n: 'Table haute', col: '#b08d57', g: '', group: 'Mobilier' },
  { c: 'W', n: 'Cabine de WC', col: '#9bb0c7', g: '🚽', group: 'Mobilier' },
  { c: 'M', n: 'Table de réunion', col: '#c9a06a', g: '▭', group: 'Mobilier' },
  { c: 'w', n: 'Fontaine à eau', col: '#8fd3f0', g: '💧', group: 'Mobilier' },
  { c: 'a', n: 'Armoire, casiers', col: '#8a95a3', g: '🗄', group: 'Mobilier' },
  { c: 'F', n: 'Canapé', col: '#5f7fa6', g: '🛋', group: 'Mobilier' },
  { c: 'u', n: 'Pouf', col: '#f08a3c', g: '●', group: 'Mobilier' },
  { c: '1', n: 'Porte bleue', col: '#3b82f6', g: '🚪', group: 'Passages' },
  { c: '2', n: 'Porte rouge', col: '#ef4444', g: '🚪', group: 'Passages' },
  { c: '3', n: 'Porte DG', col: '#9aa3b0', g: '🚪', group: 'Passages' },
  { c: '4', n: 'Porte digicode', col: '#34b8c4', g: '🔐', group: 'Passages' },
  { c: 'g', n: 'Porte vitrée', col: '#a8d8ea', g: '', group: 'Passages' },
  { c: 'e', n: 'Porte verrouillée', col: '#6d5a8a', g: '🔒', group: 'Passages' },
  { c: 'E', n: 'Porte déverrouillée', col: '#8a78a8', g: '', group: 'Passages' },
  { c: 'U', n: 'Escalier montant', col: '#ffd166', g: '▲', group: 'Passages' },
  { c: 'N', n: 'Escalier descendant', col: '#ffd166', g: '▼', group: 'Passages' },
  { c: 'V', n: 'Gaine', col: '#20252e', g: '🕳', group: 'Passages' },
  { c: 'X', n: 'Sortie', col: '#2a2f3a', g: '⬆', group: 'Spécial' },
  { c: 'T', n: 'Ordinateur', col: '#4ee3f0', g: '💻', group: 'Spécial' },
  { c: 'S', n: 'Coffre', col: '#8e98a6', g: '🔒', group: 'Spécial' }
];
/** Caractères reconnus dans une carte */
export const TILE_CHARS = new Set(TILES.map(t => t.c));

/** Couleurs des moquettes (deux tons pour voir la trame) : la moquette se choisit dans la couleur voulue */
export const CARPET_COL: Record<string, [string, string]> = {
  carpet: ['#4b6086', '#455a7f'],
  carpet_grey: ['#6d7480', '#666d79'],
  carpet_red: ['#8c3f46', '#84393f'],
  carpet_green: ['#3f7358', '#396a51'],
  carpet_orange: ['#b8703a', '#ae6834'],
  carpet_purple: ['#62508c', '#5a4983'],
  carpet_beige: ['#bfae8c', '#b5a584'],
  carpet_teal: ['#3b838a', '#357b81'],
  carpet_yellow: ['#c4a83f', '#bb9f39']
};
/** Cette matière est-elle une moquette (quelle que soit sa couleur) ? */
export const isCarpet = (z: string) => z === 'carpet' || z.startsWith('carpet_');

/** Matières de sol connues (clé du moteur) et libellé */
export const MATERIALS: [string, string][] = [
  ['carpet', 'Moquette bleue'],
  ['carpet_grey', 'Moquette grise'],
  ['carpet_red', 'Moquette rouge'],
  ['carpet_green', 'Moquette verte'],
  ['carpet_orange', 'Moquette orange'],
  ['carpet_purple', 'Moquette violette'],
  ['carpet_beige', 'Moquette beige'],
  ['carpet_teal', 'Moquette turquoise'],
  ['carpet_yellow', 'Moquette jaune'],
  ['marble', 'Marbre'],
  ['wood', 'Parquet'],
  ['lino', 'Lino'],
  ['tile', 'Carrelage'],
  ['concrete', 'Béton'],
  ['corridor', 'Couloir'],
  ['server', 'Salle serveur'],
  ['dance', 'Piste de danse'],
  ['pongfloor', 'Sol du beer pong'],
  ['deck', 'Terrasse'],
  ['grass', 'Pelouse']
];

const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v)));
/** Nom par défaut d'un étage (0 = RDC) */
export const floorName = (i: number) => (i === 0 ? 'RDC' : 'R+' + i);
/** Identifiant unique d'une carte */
export const newMapId = () => 'map-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
/** Copie profonde */
export function cloneMap(m: MapDef): MapDef {
  return JSON.parse(JSON.stringify(m)) as MapDef;
}
/** Rangée de caractères */
const row = (w: number, c: string) => c.repeat(w);

/** Étage vierge : sol, et murs sur le pourtour si demandé */
export function blankFloor(w: number, h: number, name: string, walls: boolean): MapFloor {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    if (walls && (y === 0 || y === h - 1)) rows.push(row(w, '#'));
    else rows.push(walls ? '#' + row(w - 2, '.') + '#' : row(w, '.'));
  }
  return { name, rows, zones: [] };
}

/** Nouvelle carte vierge */
export function blankMap(name: string, w: number, h: number, nf: number, walls = true): MapDef {
  w = clampN(w, MAP_MIN, MAP_MAX);
  h = clampN(h, MAP_MIN, MAP_MAX);
  nf = clampN(nf, FLOORS_MIN, FLOORS_MAX);
  return {
    v: 2,
    id: newMapId(),
    name: name.trim() || 'Nouvelle carte',
    w,
    h,
    floors: Array.from({ length: nf }, (_, i) => blankFloor(w, h, floorName(i), walls)),
    objects: [],
    npcs: [],
    updated: Date.now()
  };
}

/** Ancrage d'un redimensionnement : le contenu reste collé à ce bord ou à ce coin */
export type Anchor = 'nw' | 'n' | 'ne' | 'w' | 'c' | 'e' | 'sw' | 's' | 'se';
/** Le pourtour de l'étage est-il entièrement en murs ? */
export function hasWalledBorder(f: MapFloor): boolean {
  const h = f.rows.length,
    w = f.rows[0].length;
  return f.rows.every((r, y) =>
    y === 0 || y === h - 1 ? r === row(w, '#') : r[0] === '#' && r[w - 1] === '#'
  );
}
/** Résultat d'un redimensionnement : la nouvelle carte et le nombre d'objets et de PNJ sortis de la carte */
export interface ResizeResult {
  map: MapDef;
  dropped: number;
}
/** Redimensionne une carte (le contenu est conservé selon l'ancrage ; objets et PNJ suivent, ceux qui sortent sont retirés) */
export function resizeMap(
  m: MapDef,
  w: number,
  h: number,
  anchor: Anchor = 'nw',
  rewall = false
): ResizeResult {
  w = clampN(w, MAP_MIN, MAP_MAX);
  h = clampN(h, MAP_MIN, MAP_MAX);
  const dx = anchor.includes('w') ? 0 : anchor.includes('e') ? w - m.w : Math.floor((w - m.w) / 2),
    dy = anchor.includes('n') ? 0 : anchor.includes('s') ? h - m.h : Math.floor((h - m.h) / 2);
  const floors = m.floors.map(f => {
    const rows: string[] = [];
    for (let y = 0; y < h; y++) {
      let r = '';
      for (let x = 0; x < w; x++) {
        const sx = x - dx,
          sy = y - dy;
        r += sx >= 0 && sy >= 0 && sx < m.w && sy < m.h ? f.rows[sy][sx] : '.';
      }
      rows.push(r);
    }
    const zones: Zone[] = [];
    for (const z of f.zones) {
      const x0 = Math.max(0, z[0] + dx),
        y0 = Math.max(0, z[1] + dy),
        x1 = Math.min(w - 1, z[2] + dx),
        y1 = Math.min(h - 1, z[3] + dy);
      if (x0 <= x1 && y0 <= y1) zones.push([x0, y0, x1, y1, z[4]]);
    }
    return { name: f.name, rows, zones };
  });
  if (rewall)
    for (const f of floors)
      f.rows = f.rows.map((r, y) => (y === 0 || y === h - 1 ? row(w, '#') : '#' + r.slice(1, w - 1) + '#'));
  let dropped = 0;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h;
  const objects = m.objects
    .map(o => ({ ...o, x: o.x + dx, y: o.y + dy }))
    .filter(o => inside(o.x, o.y) || (dropped++, false));
  const npcs = m.npcs
    .map(n => ({
      ...n,
      x: n.x + dx,
      y: n.y + dy,
      route: n.route.map(p => ({ ...p, x: p.x + dx, y: p.y + dy })).filter(p => inside(p.x, p.y))
    }))
    .filter(n => inside(n.x, n.y) || (dropped++, false));
  return { map: { ...m, w, h, floors, objects, npcs, updated: Date.now() }, dropped };
}

/** Ajoute un étage à la fin (vierge, ou copie d'un étage existant) ; renvoie null si la limite est atteinte */
export function addFloor(m: MapDef, copyOf = -1): MapDef | null {
  if (m.floors.length >= FLOORS_MAX) return null;
  const f: MapFloor =
    copyOf >= 0
      ? {
          name: m.floors[copyOf].name + ' (copie)',
          rows: m.floors[copyOf].rows.slice(),
          zones: m.floors[copyOf].zones.map(z => [...z] as Zone)
        }
      : blankFloor(m.w, m.h, floorName(m.floors.length), true);
  return { ...m, floors: [...m.floors, f], updated: Date.now() };
}
/** Retire un étage (le dernier ne peut pas l'être) ; objets et PNJ de cet étage disparaissent, les autres suivent */
export function removeFloor(m: MapDef, i: number): MapDef | null {
  if (m.floors.length <= FLOORS_MIN || i < 0 || i >= m.floors.length) return null;
  const shift = <T extends { f: number }>(a: T[]) =>
    a.filter(o => o.f !== i).map(o => (o.f > i ? { ...o, f: o.f - 1 } : o));
  return {
    ...m,
    floors: m.floors.filter((_, k) => k !== i),
    objects: shift(m.objects),
    npcs: shift(m.npcs),
    updated: Date.now()
  };
}
/** Échange l'étage i avec son voisin (d = -1 ou 1) ; objets et PNJ suivent leur étage */
export function moveFloor(m: MapDef, i: number, d: number): MapDef | null {
  const j = i + d;
  if (i < 0 || j < 0 || i >= m.floors.length || j >= m.floors.length) return null;
  const floors = m.floors.slice();
  [floors[i], floors[j]] = [floors[j], floors[i]];
  const swap = <T extends { f: number }>(a: T[]) =>
    a.map(o => (o.f === i ? { ...o, f: j } : o.f === j ? { ...o, f: i } : o));
  return { ...m, floors, objects: swap(m.objects), npcs: swap(m.npcs), updated: Date.now() };
}

/** Vérifie la forme d'une carte v2 et la normalise ; renvoie le message d'erreur sinon */
export function checkMap(d: unknown): MapDef | string {
  const m = d as Partial<MapDef> | null;
  if (!m || typeof m !== 'object') return 'Ce texte n’est pas une carte.';
  if (m.v !== 2) return 'Format de carte inconnu (version 2 attendue).';
  if (typeof m.name !== 'string') return 'Nom de carte manquant.';
  const w = Number(m.w),
    h = Number(m.h);
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < MAP_MIN ||
    h < MAP_MIN ||
    w > MAP_MAX ||
    h > MAP_MAX
  )
    return 'Taille hors limites (' + MAP_MIN + ' à ' + MAP_MAX + ' cases).';
  if (!Array.isArray(m.floors) || m.floors.length < FLOORS_MIN || m.floors.length > FLOORS_MAX)
    return 'Nombre d’étages hors limites (' + FLOORS_MIN + ' à ' + FLOORS_MAX + ').';
  const floors: MapFloor[] = [];
  for (const f of m.floors) {
    if (!f || typeof f.name !== 'string' || !Array.isArray(f.rows) || f.rows.length !== h)
      return 'Un étage n’a pas la bonne hauteur.';
    if (!f.rows.every(r => typeof r === 'string' && r.length === w))
      return 'Une rangée n’a pas la bonne largeur.';
    const zones = (Array.isArray(f.zones) ? f.zones : []).filter(
      z =>
        Array.isArray(z) && z.length === 5 && z.slice(0, 4).every(Number.isFinite) && typeof z[4] === 'string'
    ) as Zone[];
    floors.push({ name: f.name.slice(0, 30), rows: f.rows.map(r => r.replace(/[^\S ]/g, '.')), zones });
  }
  const nf = floors.length;
  const objects = (Array.isArray(m.objects) ? m.objects : []).filter(
    o =>
      o &&
      typeof o.id === 'string' &&
      typeof o.type === 'string' &&
      Number.isInteger(o.f) &&
      o.f >= 0 &&
      o.f < nf &&
      Number.isFinite(o.x) &&
      Number.isFinite(o.y)
  );
  const npcs = (Array.isArray(m.npcs) ? m.npcs : [])
    .filter(
      n =>
        n &&
        typeof n.id === 'string' &&
        Number.isInteger(n.f) &&
        n.f >= 0 &&
        n.f < nf &&
        Number.isFinite(n.x) &&
        Number.isFinite(n.y) &&
        Array.isArray(n.route)
    )
    .map(n => cleanNpc(n, w, h));
  const mission = cleanMission(m.mission);
  return {
    v: 2,
    id: typeof m.id === 'string' && m.id ? m.id : newMapId(),
    name: m.name.slice(0, 40) || 'Carte importée',
    w,
    h,
    floors,
    objects,
    npcs,
    ...(mission ? { mission } : {}),
    updated: Number(m.updated) || Date.now()
  };
}

/** Ramène un PNJ importé dans des limites sûres (nom, vision, vitesse, points de ronde dans la carte) */
export function cleanNpc(n: MapNpc, w: number, h: number): MapNpc {
  const num = (v: unknown, d: number, a: number, b: number) =>
    Math.max(a, Math.min(b, Number.isFinite(Number(v)) ? Number(v) : d));
  const out: MapNpc = {
    ...n,
    name: String(n.name ?? '').slice(0, 30),
    kind: typeof n.kind === 'string' && n.kind ? n.kind : 'employe',
    x: num(n.x, 0, 0, w - 0.01),
    y: num(n.y, 0, 0, h - 0.01),
    fov: num(n.fov, 80, 20, 180),
    range: num(n.range, 6, 1, 20),
    speed: Math.round(num(n.speed, 1.2, 0.3, 3) * 10) / 10,
    loop: n.loop !== false,
    route: n.route
      .filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))
      .slice(0, 60)
      .map(p => ({
        x: num(p.x, 0, 0, w - 0.01),
        y: num(p.y, 0, 0, h - 0.01),
        wait: num(p.wait, 0, 0, 60)
      }))
  };
  if (n.delay !== undefined) out.delay = num(n.delay, 0, 0, 300);
  if (n.face !== undefined) out.face = num(n.face, 0, -360, 360);
  if (n.sweep !== undefined) out.sweep = num(n.sweep, 0, 0, 180);
  if (n.period !== undefined) out.period = num(n.period, 8, 3, 60);
  return out;
}

/** Carte au format JSON (compacte pour les rangées : une ligne par rangée) */
export function mapToJson(m: MapDef): string {
  return JSON.stringify({ ...m, builtin: undefined }, null, 1);
}
/** Lit une carte depuis un texte JSON ; renvoie le message d'erreur sinon */
export function mapFromJson(text: string): MapDef | string {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return 'Ce texte n’est pas du JSON valide.';
  }
  return checkMap(d);
}

/* Bibliothèque : une clé par carte et un index léger pour la liste */
const IDX = 'plansocial.maps.idx',
  ONE = 'plansocial.map.',
  LAST = 'plansocial.map.last';
/** Fiche d'une carte dans la liste */
export interface MapInfo {
  id: string;
  name: string;
  w: number;
  h: number;
  n: number;
  u: number;
}
const store = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};
const info = (m: MapDef): MapInfo => ({
  id: m.id,
  name: m.name,
  w: m.w,
  h: m.h,
  n: m.floors.length,
  u: m.updated
});
/** Liste des cartes enregistrées dans ce navigateur, la plus récente en premier */
export function listMaps(): MapInfo[] {
  try {
    const a = JSON.parse(store()?.getItem(IDX) || '[]') as MapInfo[];
    return (Array.isArray(a) ? a : []).filter(i => i && typeof i.id === 'string').sort((p, q) => q.u - p.u);
  } catch {
    return [];
  }
}
/** Identifiant de la copie de jeu : la carte lancée est copiée à part, la bibliothèque n'est pas touchée (et un modèle livré se joue aussi) */
export const PLAY_ID = 'play';
export function savePlayCopy(m: MapDef): boolean {
  try {
    const s = store();
    if (!s) return false;
    s.setItem(ONE + PLAY_ID, mapToJson(m));
    return true;
  } catch {
    return false;
  }
}
/** Lit une carte enregistrée */
export function loadMap(id: string): MapDef | null {
  try {
    const t = store()?.getItem(ONE + id);
    if (!t) return null;
    const r = checkMap(JSON.parse(t));
    return typeof r === 'string' ? null : { ...r, id };
  } catch {
    return null;
  }
}
/** Enregistre une carte (renvoie false si le stockage est plein ou indisponible) */
export function saveMap(m: MapDef): boolean {
  const s = store();
  if (!s || m.builtin) return false;
  try {
    m.updated = Date.now();
    s.setItem(ONE + m.id, mapToJson(m));
    const rest = listMaps().filter(i => i.id !== m.id);
    s.setItem(IDX, JSON.stringify([...rest, info(m)]));
    return true;
  } catch {
    return false;
  }
}
/** Supprime une carte de la bibliothèque */
export function deleteMap(id: string) {
  const s = store();
  if (!s) return;
  try {
    s.removeItem(ONE + id);
    s.setItem(IDX, JSON.stringify(listMaps().filter(i => i.id !== id)));
    if (s.getItem(LAST) === id) s.removeItem(LAST);
  } catch {
    /* stockage indisponible */
  }
}
/** Dernière carte ouverte */
export function lastMapId(): string {
  try {
    return store()?.getItem(LAST) || '';
  } catch {
    return '';
  }
}
/** Mémorise la dernière carte ouverte */
export function setLastMap(id: string) {
  try {
    store()?.setItem(LAST, id);
  } catch {
    /* stockage indisponible */
  }
}
