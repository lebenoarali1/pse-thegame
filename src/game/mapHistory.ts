/** Fichier : Cartes de l'éditeur : historique des versions d'une carte (enregistrées dans ce navigateur, une clé par carte, huit versions au plus) */
import { checkMap, cloneMap, type MapDef } from './maps';

/** Une version enregistrée : date, nom, automatique ou non, contenu */
export interface Version {
  id: string;
  t: number;
  label: string;
  auto: boolean;
  map: MapDef;
}
/** Nombre de versions conservées par carte */
export const HIST_MAX = 8;
/** Délai minimal entre deux versions automatiques (10 minutes) */
export const AUTO_EVERY = 10 * 60 * 1000;
const KEY = 'plansocial.hist.';
const store = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};
/** Contenu qui compte pour savoir si deux versions sont identiques */
const content = (m: MapDef) =>
  JSON.stringify({ n: m.name, w: m.w, h: m.h, f: m.floors, o: m.objects, p: m.npcs });
/** Versions d'une carte, la plus récente en premier */
export function listVersions(mapId: string): Version[] {
  try {
    const a = JSON.parse(store()?.getItem(KEY + mapId) || '[]') as Version[];
    return a
      .map(v => {
        const m = checkMap(v.map);
        return typeof m === 'string' ? null : { ...v, map: m };
      })
      .filter((v): v is Version => !!v)
      .sort((x, y) => y.t - x.t);
  } catch {
    return [];
  }
}
function write(mapId: string, list: Version[]): boolean {
  const s = store();
  if (!s) return false;
  try {
    if (list.length) s.setItem(KEY + mapId, JSON.stringify(list));
    else s.removeItem(KEY + mapId);
    return true;
  } catch {
    return false;
  }
}
/** Retire les versions en trop : les automatiques les plus anciennes d'abord, puis les plus anciennes */
function trim(list: Version[]): Version[] {
  const l = list.slice().sort((a, b) => b.t - a.t);
  while (l.length > HIST_MAX) {
    let i = -1;
    for (let k = l.length - 1; k >= 0; k--)
      if (l[k].auto) {
        i = k;
        break;
      }
    l.splice(i >= 0 ? i : l.length - 1, 1);
  }
  return l;
}
/** Ajoute une version ; renvoie null si elle est identique à la dernière, ou (version automatique espacée) trop proche de la dernière */
export function addVersion(
  m: MapDef,
  label: string,
  auto: boolean,
  now = Date.now(),
  spaced = true
): Version | null {
  if (m.builtin) return null;
  const list = listVersions(m.id),
    last = list[0];
  if (last && content(last.map) === content(m)) return null;
  if (auto && spaced && last && now - last.t < AUTO_EVERY) return null;
  const v: Version = {
    id: 'v' + now.toString(36) + Math.random().toString(36).slice(2, 5),
    t: now,
    label,
    auto,
    map: { ...cloneMap(m), builtin: undefined } as MapDef
  };
  let next = trim([v, ...list]);
  /* stockage plein : on retire la plus ancienne et on réessaie */
  while (!write(m.id, next) && next.length > 1) next = next.slice(0, -1);
  return next.includes(v) ? v : null;
}
/** Une version précise */
export const getVersion = (mapId: string, vid: string): Version | undefined =>
  listVersions(mapId).find(v => v.id === vid);
/** Supprime une version */
export function deleteVersion(mapId: string, vid: string) {
  write(
    mapId,
    listVersions(mapId).filter(v => v.id !== vid)
  );
}
/** Supprime tout l'historique d'une carte */
export function clearVersions(mapId: string) {
  write(mapId, []);
}
