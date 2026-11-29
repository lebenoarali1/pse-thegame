/** Fichier : Cartes livrées avec le jeu (démo, pot de départ de Sam, cartes du dossier src/maps) : modèles en lecture seule de la bibliothèque */
import demo from '../levels/demo.json';
import { DEMO_CAFE, DEMO_SMK, DEMO_STAIRS, DEMO_VENTS, DEMO_ZONES } from './levelData';
import { makeChars, makeEnemies } from './castData';
import { PC_ACTIONS, link, makeObject, objectsAt, syncObjects } from './mapObjects';
import { buildPartyMap, PARTY_ZONES } from './party/layout';
import { checkMap, floorName, type MapDef, type MapNpc, type Zone } from './maps';
import { kindOf } from './mapNpcs';

/** Cartes ajoutées au dépôt par l'éditeur (commit GitHub) : tous les fichiers de src/maps */
const FILES = import.meta.glob('../maps/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;
/** Zones copiées pour que l'éditeur ne modifie jamais les données du moteur */
const zones = (z: Zone[]) => z.map(q => [...q] as Zone);

/** Ordinateurs nommés de la démo (étage, colonne, ligne) */
const DEMO_PCS: Record<string, string> = { '0,12,3': 'accueil', '1,3,5': 'serveur' };
/** Objets de la démo : interrupteurs, caméras, lieux, ordinateurs nommés, escaliers et gaines reliés */
function demoObjects(m: MapDef) {
  demo.switches.forEach((s, f) =>
    m.objects.push({
      ...makeObject(m, 'switch', f, Math.floor(s.x), Math.floor(s.y)),
      id: 'sw-' + f
    })
  );
  /* les caméras sont lues dans les données des PNJ de la démo */
  makeEnemies((id, name, type, f, x, y, o) => ({ id, name, type, f, x, y, ...o }) as never).forEach(e => {
    const en = e as unknown as {
      id: string;
      type: string;
      f: number;
      x: number;
      y: number;
      fov?: number;
      range?: number;
      scan?: { base: number; amp: number; period: number };
    };
    if (en.type !== 'camera') return;
    const sc = en.scan || { base: 0, amp: 0, period: 10 },
      deg = (r: number) => Math.round((r * 180) / Math.PI);
    m.objects.push({
      ...makeObject(m, 'camera', en.f, Math.floor(en.x), Math.floor(en.y), {
        angle: ((deg(sc.base) % 360) + 360) % 360,
        sweep: deg(sc.amp),
        period: Math.round(sc.period),
        fov: Math.round(en.fov || 60),
        range: Math.round(en.range || 8)
      }),
      id: en.id
    });
  });
  /* départs : la position de chaque héros au début de la démo */
  makeChars((id, name, x, y, _sp, o) => ({ id, name, x, y, f: 0, ...o }) as never).forEach(c => {
    const h = c as unknown as { id: string; name: string; x: number; y: number; f: number };
    m.objects.push(
      makeObject(m, 'spawn', h.f, Math.floor(h.x), Math.floor(h.y), { name: h.name, hero: h.id })
    );
  });
  DEMO_SMK.forEach(
    (p, f) =>
      p &&
      m.objects.push(
        makeObject(m, 'poi', f, Math.floor(p.x), Math.floor(p.y), { kind: 'smoke', name: 'Fumoir' })
      )
  );
  DEMO_CAFE.forEach(
    (p, f) =>
      p &&
      m.objects.push(
        makeObject(m, 'poi', f, Math.floor(p.x), Math.floor(p.y), { kind: 'cafe', name: 'Cafétéria' })
      )
  );
  syncObjects(m);
  for (const o of m.objects) {
    if (o.type !== 'pc') continue;
    o.props = { ...o.props, name: DEMO_PCS[o.f + ',' + o.x + ',' + o.y] || '' };
    for (const [k] of PC_ACTIONS) o.props['a_' + k] = true;
  }
  /* escaliers : chacun est relié à l'escalier de l'étage d'arrivée qui ramène vers lui et dont la case est la plus proche de l'arrivée */
  const find = (f: number, x: number, y: number) =>
    objectsAt(m, f, x, y).find(o => o.type === 'stairs' || o.type === 'vent');
  for (const a of DEMO_STAIRS) {
    const back = DEMO_STAIRS.filter(b => b.f === a.to.f && b.to.f === a.f).sort(
      (p, q) => Math.hypot(p.x - a.to.x, p.y - a.to.y) - Math.hypot(q.x - a.to.x, q.y - a.to.y)
    )[0];
    const oa = find(a.f, a.x, a.y),
      ob = back && find(back.f, back.x, back.y);
    if (oa && ob) link(m, oa, ob);
  }
  /* gaines : la case d'arrivée est la case de l'autre gaine */
  for (const a of DEMO_VENTS) {
    const oa = find(a.f, a.x, a.y),
      ob = find(a.to.f, a.to.x, a.to.y);
    if (oa && ob) link(m, oa, ob);
  }
}
/** PNJ de la démo : type, nom, position, vision, vitesse, ronde (les caméras sont des objets, pas des PNJ) */
function demoNpcs(m: MapDef) {
  makeEnemies((id, name, type, f, x, y, o) => ({ id, name, type, f, x, y, ...o }) as never).forEach(e => {
    const en = e as unknown as {
      id: string;
      name: string;
      type: string;
      f: number;
      x: number;
      y: number;
      fov?: number;
      range?: number;
      sp?: number;
      face?: number;
      calm?: boolean;
      tech?: boolean;
      route?: { x: number; y: number; wait?: number }[];
      scan?: { base: number; amp: number; period: number };
    };
    if (en.type === 'camera') return;
    const k = kindOf(en.type),
      deg = (r: number) => Math.round((r * 180) / Math.PI);
    const n: MapNpc = {
      id: en.id,
      name: en.name,
      kind: k.key,
      f: en.f,
      x: en.x,
      y: en.y,
      fov: en.fov ?? 80,
      range: en.range ?? 8,
      speed: en.sp ?? 1.2,
      route: (en.route || []).map(p => ({ x: p.x, y: p.y, wait: p.wait || 0 })),
      loop: true
    };
    if (en.scan) {
      n.face = deg(en.scan.base);
      n.sweep = deg(en.scan.amp);
      n.period = Math.round(en.scan.period);
    } else if (en.face !== undefined) n.face = deg(en.face);
    if (en.calm) n.calm = true;
    if (en.tech) n.tech = true;
    m.npcs.push(n);
  });
}
/** La démo (parking, 3 étages de 24 x 14) convertie au format v2 */
export function demoMap(): MapDef {
  const m: MapDef = {
    v: 2,
    id: 'tpl-demo',
    name: 'Démo : le parking',
    w: 24,
    h: 14,
    floors: demo.floors.map((rows, f) => ({
      name: floorName(f),
      rows: rows.slice(),
      zones: zones(DEMO_ZONES[f])
    })),
    objects: [],
    npcs: [],
    updated: 0,
    builtin: true
  };
  demoObjects(m);
  demoNpcs(m);
  return m;
}
/** Le pot de départ de Sam (étage 14, 60 x 40, un seul étage) converti au format v2 */
export function partyMap(): MapDef {
  const m: MapDef = {
    v: 2,
    id: 'tpl-party',
    name: 'Pot de départ de Sam (étage 14)',
    w: 60,
    h: 40,
    floors: [{ name: 'Étage 14', rows: buildPartyMap().map(r => r.join('')), zones: zones(PARTY_ZONES) }],
    objects: [],
    npcs: [],
    updated: 0,
    builtin: true
  };
  syncObjects(m);
  return m;
}
/** Le menu Administration (choix du niveau, éditeur de cartes) est derrière un code ; une fois saisi, il reste ouvert pour la session et débloque les dix cartes de bureaux livrées (identifiants « livre-... ») */
export const ADMIN_KEY = 'plansocial.unlock.admin';
export const ADMIN_CODE = '1234';
export const cartesUnlocked = (): boolean => {
  try {
    return sessionStorage.getItem(ADMIN_KEY) === '1';
  } catch {
    return false;
  }
};
/** Les plans, du plus petit au plus grand ; pour chacun la version sans PNJ puis avec PNJ */
const PLAN_ORDER = [
  'Petit plateau avec terrasse',
  'Plateau parquet',
  'Grand plateau ouvert',
  'Rez-de-chaussée du siège',
  'Siège sur deux étages'
];
/** Cartes du dossier src/maps, en lecture seule ; les cartes de bureaux livrées ne sortent que si `all` ou si le code a été saisi */
export function shippedMaps(all = false): MapDef[] {
  const out: MapDef[] = [];
  for (const d of Object.values(FILES)) {
    const m = checkMap(d);
    if (typeof m !== 'string') out.push({ ...m, id: 'file-' + m.id, builtin: true });
  }
  const rank = (m: MapDef) => {
    const i = PLAN_ORDER.indexOf(m.name.split(' · ')[0]);
    return (i < 0 ? 99 : i) * 2 + (m.npcs.length ? 1 : 0);
  };
  return out
    .filter(m => all || cartesUnlocked() || !m.id.startsWith('file-livre-'))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
/** Tous les modèles livrés : démo, pot de départ, puis les cartes du dépôt */
export function templates(): MapDef[] {
  return [demoMap(), partyMap(), ...shippedMaps()];
}
