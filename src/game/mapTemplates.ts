/** Fichier : Cartes livrées avec le jeu (démo, pot de départ de Sam, cartes du dossier src/maps) : modèles en lecture seule de la bibliothèque */
import demo from '../levels/demo.json';
import { DEMO_ZONES } from './levelData';
import { buildPartyMap, PARTY_ZONES } from './party/layout';
import { checkMap, floorName, type MapDef, type MapObject, type Zone } from './maps';

/** Cartes ajoutées au dépôt par l'éditeur (commit GitHub) : tous les fichiers de src/maps */
const FILES = import.meta.glob('../maps/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;
/** Zones copiées pour que l'éditeur ne modifie jamais les données du moteur */
const zones = (z: Zone[]) => z.map(q => [...q] as Zone);

/** La démo (parking, 3 étages de 24 x 14) convertie au format v2 */
export function demoMap(): MapDef {
  const objects: MapObject[] = demo.switches.map((s, f) => ({
    id: 'sw-' + f,
    type: 'switch',
    f,
    x: Math.floor(s.x),
    y: Math.floor(s.y)
  }));
  return {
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
    objects,
    npcs: [],
    updated: 0,
    builtin: true
  };
}
/** Le pot de départ de Sam (étage 14, 60 x 40, un seul étage) converti au format v2 */
export function partyMap(): MapDef {
  return {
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
}
/** Tous les modèles livrés : démo, pot de départ, puis les cartes du dépôt */
export function templates(): MapDef[] {
  const shipped: MapDef[] = [];
  for (const d of Object.values(FILES)) {
    const m = checkMap(d);
    if (typeof m !== 'string') shipped.push({ ...m, id: 'file-' + m.id, builtin: true });
  }
  return [demoMap(), partyMap(), ...shipped];
}
