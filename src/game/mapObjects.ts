/** Fichier : Cartes de l'éditeur : objets posés (types, propriétés, liens entre escaliers et gaines, synchronisation avec les cases) */
import type { MapDef, MapObject } from './maps';
import { ITEM_ICONS } from './mission';

export type PropValue = string | number | boolean;
/** Une propriété modifiable d'un objet */
export interface PropDef {
  key: string;
  label: string;
  kind: 'text' | 'int' | 'bool' | 'choice';
  def: PropValue;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  choices?: [string, string][];
}
/** Un type d'objet : nom, icône, famille, propriétés, et caractères de case auxquels il est attaché */
export interface ObjType {
  key: string;
  label: string;
  icon: string;
  group: string;
  /** Objet libre (posé sur n'importe quelle case) ; sinon attaché à une case de la carte */
  pure: boolean;
  /** Caractères de case de ce type d'objet */
  chars?: string;
  /** Créé tout seul quand la case apparaît (sinon seulement à la demande) */
  auto?: boolean;
  props: PropDef[];
}

/** Actions que le menu d'un ordinateur peut proposer */
export const PC_ACTIONS: [string, string][] = [
  ['door', '🚪 Ouvrir la porte'],
  ['notif', '🔔 Envoyer une notification'],
  ['cafe', '☕ Rendez-vous pause café'],
  ['reu', '📅 Réunion urgente'],
  ['cam', '📷 Éteindre les caméras'],
  ['print', '🖨 Imprimer à distance'],
  ['eval', '🧑‍💼 Entretien d’évaluation'],
  ['copies', '📄 Le DG veut 12 copies'],
  ['disco', '🪩 Disco'],
  ['lights', '💡 Éteindre la lumière'],
  ['dl', '💾 Télécharger un fichier (mission)']
];
/** Genres de lieux (points d'intérêt) */
export const POI_KINDS: [string, string, string][] = [
  ['cafe', '☕', 'Cafétéria'],
  ['smoke', '🚬', 'Coin fumeur'],
  ['print', '🖨', 'Imprimante'],
  ['meeting', '🗣', 'Salle de réunion']
];
/** Portes : caractère de case et libellé du niveau d'accès */
export const DOOR_KINDS: [string, string][] = [
  ['1', 'Porte bleue (niveau 1)'],
  ['2', 'Porte rouge (niveau 2)'],
  ['3', 'Porte de la direction (niveau 3)'],
  ['4', 'Porte à digicode'],
  ['g', 'Porte vitrée'],
  ['e', 'Porte verrouillée'],
  ['E', 'Porte déverrouillée']
];
export const DIRS = ['Nord', 'Est', 'Sud', 'Ouest'];
/** Les quatre héros : clé du moteur et prénom affiché */
export const HEROES: [string, string][] = [
  ['kevin', 'Kévin'],
  ['nadege', 'Nadia'],
  ['marc', 'Djibril'],
  ['jordan', 'Max']
];

export const OBJ_TYPES: ObjType[] = [
  {
    key: 'switch',
    label: 'Interrupteur',
    icon: '⚡',
    group: 'Équipement',
    pure: true,
    props: [
      {
        key: 'x0',
        label: 'Zone éclairée : colonne de départ (-1 = tout l’étage)',
        kind: 'int',
        def: -1,
        min: -1,
        max: 99
      },
      { key: 'y0', label: 'Ligne de départ', kind: 'int', def: -1, min: -1, max: 99 },
      { key: 'x1', label: 'Colonne d’arrivée', kind: 'int', def: -1, min: -1, max: 99 },
      { key: 'y1', label: 'Ligne d’arrivée', kind: 'int', def: -1, min: -1, max: 99 }
    ]
  },
  {
    key: 'camera',
    label: 'Caméra',
    icon: '📷',
    group: 'Équipement',
    pure: true,
    props: [
      {
        key: 'angle',
        label: 'Direction (0 = vers la droite, 90 = vers le bas)',
        kind: 'int',
        def: 0,
        min: 0,
        max: 359,
        step: 15,
        unit: '°'
      },
      {
        key: 'sweep',
        label: 'Balayage de part et d’autre',
        kind: 'int',
        def: 30,
        min: 0,
        max: 90,
        step: 5,
        unit: '°'
      },
      { key: 'period', label: 'Durée d’un balayage', kind: 'int', def: 10, min: 3, max: 30, unit: ' s' },
      {
        key: 'fov',
        label: 'Ouverture du champ',
        kind: 'int',
        def: 60,
        min: 20,
        max: 120,
        step: 5,
        unit: '°'
      },
      { key: 'range', label: 'Portée', kind: 'int', def: 8, min: 3, max: 15, unit: ' cases' }
    ]
  },
  {
    key: 'poi',
    label: 'Lieu',
    icon: '📍',
    group: 'Lieux',
    pure: true,
    props: [
      {
        key: 'kind',
        label: 'Genre',
        kind: 'choice',
        def: 'cafe',
        choices: POI_KINDS.map(k => [k[0], k[1] + ' ' + k[2]])
      },
      { key: 'name', label: 'Nom', kind: 'text', def: '' }
    ]
  },
  {
    key: 'spawn',
    label: 'Départ',
    icon: '🚩',
    group: 'Lieux',
    pure: true,
    props: [
      { key: 'name', label: 'Nom', kind: 'text', def: '' },
      {
        key: 'hero',
        label: 'Héros qui part d’ici',
        kind: 'choice',
        def: '',
        choices: [['', 'Au choix du jeu'], ...HEROES]
      }
    ]
  },
  {
    key: 'item',
    label: 'Objet à récupérer',
    icon: '🗝',
    group: 'Mission',
    pure: true,
    props: [
      { key: 'name', label: 'Nom', kind: 'text', def: 'Dossier', max: 40 },
      {
        key: 'icon',
        label: 'Icône',
        kind: 'choice',
        def: '📁',
        choices: ITEM_ICONS.map(([i, n]): [string, string] => [i, i + ' ' + n])
      },
      { key: 'req', label: 'Obligatoire (sinon bonus)', kind: 'bool', def: true },
      {
        key: 'who',
        label: 'Qui peut le prendre',
        kind: 'choice',
        def: '',
        choices: [['', 'Tous les héros'], ...HEROES]
      },
      { key: 'hint', label: 'Indice affiché au joueur', kind: 'text', def: '', max: 80 }
    ]
  },
  {
    key: 'stairs',
    label: 'Escalier',
    icon: '🪜',
    group: 'Passages',
    pure: false,
    chars: 'UN',
    auto: true,
    props: []
  },
  {
    key: 'vent',
    label: 'Gaine',
    icon: '🕳',
    group: 'Passages',
    pure: false,
    chars: 'V',
    auto: true,
    props: []
  },
  {
    key: 'pc',
    label: 'Ordinateur',
    icon: '💻',
    group: 'Équipement',
    pure: false,
    chars: 'T',
    auto: true,
    props: [
      { key: 'name', label: 'Nom', kind: 'text', def: '' },
      ...PC_ACTIONS.map(([k, n]): PropDef => ({
        key: 'a_' + k,
        label: n,
        kind: 'bool',
        def: k === 'door' || k === 'notif'
      })),
      { key: 'file', label: 'Fichier à télécharger', kind: 'text', def: 'Fichier confidentiel', max: 40 },
      { key: 'req', label: 'Fichier obligatoire (sinon bonus)', kind: 'bool', def: true },
      { key: 'hint', label: 'Indice affiché au joueur', kind: 'text', def: '', max: 80 }
    ]
  },
  {
    key: 'safe',
    label: 'Coffre',
    icon: '🔒',
    group: 'Équipement',
    pure: false,
    chars: 'S',
    auto: true,
    props: [{ key: 'code', label: 'Code à 4 chiffres', kind: 'text', def: '' }]
  },
  {
    key: 'exit',
    label: 'Sortie',
    icon: '⬆',
    group: 'Passages',
    pure: false,
    chars: 'X',
    auto: true,
    props: []
  },
  { key: 'door', label: 'Porte', icon: '🚪', group: 'Passages', pure: false, chars: '1234geE', props: [] },
  {
    key: 'furniture',
    label: 'Mobilier',
    icon: '🪑',
    group: 'Mobilier',
    pure: false,
    chars: 'dpmbxrBPokWMwaFu',
    props: []
  }
];
export const TYPE_BY: Record<string, ObjType> = Object.fromEntries(OBJ_TYPES.map(t => [t.key, t]));
const CHAR_TYPE: Record<string, string> = {};
for (const t of OBJ_TYPES) for (const c of t.chars || '') CHAR_TYPE[c] = t.key;
/** Type d'objet attaché à un caractère de case, ou null */
export const typeOfChar = (c: string): string | null => CHAR_TYPE[c] || null;
/** Icône d'un objet (le genre d'un lieu choisit l'icône) */
export function iconOf(o: MapObject): string {
  if (o.type === 'poi') {
    const k = POI_KINDS.find(p => p[0] === o.props?.kind);
    return k ? k[1] : '📍';
  }
  if (o.type === 'stairs') return '🪜';
  if (o.type === 'item') return String(o.props?.icon || '📁');
  return TYPE_BY[o.type]?.icon || '?';
}

const key = (f: number, x: number, y: number) => f + ',' + x + ',' + y;
/** Identifiant libre */
export function newObjId(m: MapDef): string {
  const used = new Set(m.objects.map(o => o.id));
  for (;;) {
    const id = 'o' + Math.random().toString(36).slice(2, 7);
    if (!used.has(id)) return id;
  }
}
/** Propriétés par défaut d'un type */
export function defaultProps(type: string): Record<string, PropValue> {
  const p: Record<string, PropValue> = {};
  for (const d of TYPE_BY[type]?.props || []) p[d.key] = d.def;
  return p;
}
/** Crée un objet (sans le ranger dans la carte) */
export function makeObject(
  m: MapDef,
  type: string,
  f: number,
  x: number,
  y: number,
  props: Record<string, PropValue> = {}
): MapObject {
  const base = defaultProps(type);
  return { id: newObjId(m), type, f, x, y, props: { ...base, ...props } };
}
/** Tous les objets d'une case (les objets libres d'abord) */
export function objectsAt(m: MapDef, f: number, x: number, y: number): MapObject[] {
  const a = m.objects.filter(o => o.f === f && o.x === x && o.y === y);
  return a.sort((p, q) => Number(!TYPE_BY[p.type]?.pure) - Number(!TYPE_BY[q.type]?.pure));
}
export const objectById = (m: MapDef, id: string | null) =>
  id ? m.objects.find(o => o.id === id) : undefined;

/**
 * Met les objets en accord avec les cases : un escalier, une gaine, un ordinateur, un coffre ou une sortie a toujours son objet ;
 * un objet attaché à une case qui a changé de nature est retiré ; les liens vers des objets disparus sont effacés.
 * Renvoie true si quelque chose a changé.
 */
export function syncObjects(m: MapDef): boolean {
  let changed = false;
  const at = new Map<string, MapObject>(),
    keep: MapObject[] = [];
  for (const o of m.objects) {
    const t = TYPE_BY[o.type];
    if (t && !t.pure) {
      const c = m.floors[o.f]?.rows[o.y]?.[o.x] ?? ' ',
        ok = typeOfChar(c) === o.type && !at.has(key(o.f, o.x, o.y));
      if (!ok) {
        changed = true;
        continue;
      }
      at.set(key(o.f, o.x, o.y), o);
    } else if (o.f < 0 || o.f >= m.floors.length || o.x < 0 || o.y < 0 || o.x >= m.w || o.y >= m.h) {
      changed = true;
      continue;
    }
    keep.push(o);
  }
  m.floors.forEach((fl, f) => {
    for (let y = 0; y < m.h; y++) {
      const row = fl.rows[y];
      for (let x = 0; x < m.w; x++) {
        const c = row[x];
        if (c === '.' || c === '#') continue;
        const ty = CHAR_TYPE[c];
        if (!ty || !TYPE_BY[ty].auto || at.has(key(f, x, y))) continue;
        const o = makeObject({ ...m, objects: keep }, ty, f, x, y);
        keep.push(o);
        at.set(key(f, x, y), o);
        changed = true;
      }
    }
  });
  const ids = new Set(keep.map(o => o.id));
  for (const o of keep)
    if (typeof o.props?.to === 'string' && !ids.has(o.props.to)) {
      delete o.props.to;
      changed = true;
    }
  if (changed || keep.length !== m.objects.length) m.objects = keep;
  return changed;
}

/** Objet relié à celui-ci (escalier ou gaine), s'il existe */
export function partnerOf(m: MapDef, o: MapObject): MapObject | undefined {
  const to = o.props?.to;
  return typeof to === 'string' ? objectById(m, to) : undefined;
}
/** Peut-on relier ces deux objets ? */
export function canLink(a: MapObject, b: MapObject): boolean {
  if (a.id === b.id || a.type !== b.type) return false;
  if (a.type === 'stairs') return a.f !== b.f;
  return a.type === 'vent';
}
/** Délie un objet et son partenaire */
export function unlink(m: MapDef, o: MapObject) {
  const p = partnerOf(m, o);
  if (p?.props) delete p.props.to;
  if (o.props) delete o.props.to;
}
/** Relie deux objets dans les deux sens (les anciens liens de chacun sont défaits) ; renvoie false si impossible */
export function link(m: MapDef, a: MapObject, b: MapObject): boolean {
  if (!canLink(a, b)) return false;
  unlink(m, a);
  unlink(m, b);
  a.props = { ...a.props, to: b.id };
  b.props = { ...b.props, to: a.id };
  return true;
}
/** Candidat de liaison automatique : l'objet libre le plus proche qui convient (escalier montant vers descendant de l'étage au dessus) */
export function autoPartner(m: MapDef, o: MapObject): MapObject | undefined {
  const ch = (p: MapObject) => m.floors[p.f].rows[p.y][p.x];
  let best: MapObject | undefined,
    bd = Infinity;
  for (const p of m.objects) {
    if (!canLink(o, p) || partnerOf(m, p)) continue;
    if (o.type === 'stairs') {
      const up = ch(o) === 'U';
      if (p.f !== o.f + (up ? 1 : -1) || ch(p) !== (up ? 'N' : 'U')) continue;
    }
    const d = Math.hypot(p.x - o.x, p.y - o.y) + Math.abs(p.f - o.f) * 100;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}
/** Déplace les objets d'un rectangle (x0, y0, x1, y1 inclus) de l'étage f selon une fonction de case ; les autres ne bougent pas */
export function moveObjectsIn(
  m: MapDef,
  f: number,
  r: [number, number, number, number],
  fn: (x: number, y: number) => [number, number]
) {
  for (const o of m.objects)
    if (o.f === f && o.x >= r[0] && o.x <= r[2] && o.y >= r[1] && o.y <= r[3]) {
      const [nx, ny] = fn(o.x, o.y);
      o.x = nx;
      o.y = ny;
    }
}
/** Libellé lisible d'un objet : « Escalier · RDC (19, 1) » */
export function describe(m: MapDef, o: MapObject): string {
  const t = TYPE_BY[o.type],
    nm = typeof o.props?.name === 'string' && o.props.name ? ' « ' + o.props.name + ' »' : '',
    kind = o.type === 'poi' ? POI_KINDS.find(k => k[0] === o.props?.kind)?.[2] : '';
  return (
    (kind || t?.label || o.type) + nm + ' · ' + (m.floors[o.f]?.name ?? '?') + ' (' + o.x + ', ' + o.y + ')'
  );
}
/** Escaliers et gaines qui ne sont reliés à rien */
export const unlinked = (m: MapDef): MapObject[] =>
  m.objects.filter(o => (o.type === 'stairs' || o.type === 'vent') && !partnerOf(m, o));
/** Remarques sur les objets d'une carte (escaliers et gaines sans lien) */
export function checkObjects(m: MapDef): string[] {
  return unlinked(m).map(o => describe(m, o) + ' n’est relié à rien');
}
