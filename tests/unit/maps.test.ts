import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FLOORS_MAX,
  MAP_MAX,
  MAP_MIN,
  addFloor,
  blankMap,
  checkMap,
  cloneMap,
  deleteMap,
  hasWalledBorder,
  lastMapId,
  listMaps,
  loadMap,
  mapFromJson,
  mapToJson,
  moveFloor,
  removeFloor,
  resizeMap,
  saveMap,
  setLastMap,
  type MapDef
} from '../../src/game/maps';
import { demoMap, partyMap, templates } from '../../src/game/mapTemplates';
import { checkObjects } from '../../src/game/mapObjects';

const mem = () => {
  const d = new Map<string, string>();
  return {
    getItem: (k: string) => d.get(k) ?? null,
    setItem: (k: string, v: string) => void d.set(k, String(v)),
    removeItem: (k: string) => void d.delete(k),
    clear: () => d.clear()
  };
};

describe('carte vierge', () => {
  it('respecte la taille, les étages et le pourtour', () => {
    const m = blankMap('Test', 30, 20, 3);
    expect([m.w, m.h, m.floors.length]).toEqual([30, 20, 3]);
    expect(m.floors.every(f => f.rows.length === 20 && f.rows.every(r => r.length === 30))).toBe(true);
    expect(m.floors.every(hasWalledBorder)).toBe(true);
    expect(m.floors.map(f => f.name)).toEqual(['RDC', 'R+1', 'R+2']);
  });
  it('sans murs : pas de pourtour', () => {
    expect(hasWalledBorder(blankMap('X', 10, 10, 1, false).floors[0])).toBe(false);
  });
  it('borne la taille à 8..100 et les étages à 1..5', () => {
    const a = blankMap('A', 500, 2, 9);
    expect([a.w, a.h, a.floors.length]).toEqual([MAP_MAX, MAP_MIN, FLOORS_MAX]);
    expect(blankMap('B', 50, 50, 0).floors.length).toBe(1);
  });
  it('la carte maximale 100 x 100 sur 5 étages est valide', () => {
    expect(typeof checkMap(blankMap('Max', 100, 100, 5))).toBe('object');
  });
});

describe('redimensionnement', () => {
  const m = blankMap('R', 20, 20, 2);
  m.floors[0].rows[5] = m.floors[0].rows[5].slice(0, 5) + 'p' + m.floors[0].rows[5].slice(6);
  m.objects.push(
    { id: 'o1', type: 'switch', f: 0, x: 18, y: 18 },
    { id: 'o2', type: 'switch', f: 1, x: 3, y: 3 }
  );
  it('agrandit en gardant le contenu collé en haut à gauche', () => {
    const r = resizeMap(m, 40, 30, 'nw');
    expect(r.map.floors[0].rows[5][5]).toBe('p');
    expect(r.map.floors[0].rows.length).toBe(30);
    expect(r.dropped).toBe(0);
  });
  it('agrandit vers le bas à droite : le contenu se décale', () => {
    const r = resizeMap(m, 40, 30, 'se');
    expect(r.map.floors[0].rows[5 + 10][5 + 20]).toBe('p');
    expect(r.map.objects[1]).toMatchObject({ x: 23, y: 13 });
  });
  it('réduit : les objets hors carte sont comptés et retirés', () => {
    const r = resizeMap(m, 10, 10, 'nw');
    expect(r.dropped).toBe(1);
    expect(r.map.objects.map(o => o.id)).toEqual(['o2']);
    expect(r.map.floors[0].rows.every(l => l.length === 10)).toBe(true);
  });
  it('refait le pourtour sur demande', () => {
    const r = resizeMap(m, 30, 30, 'nw', true);
    expect(r.map.floors.every(hasWalledBorder)).toBe(true);
    expect(hasWalledBorder(resizeMap(m, 30, 30, 'nw', false).map.floors[0])).toBe(false);
  });
  it('ne modifie pas la carte d’origine', () => {
    resizeMap(m, 10, 10);
    expect([m.w, m.h, m.objects.length]).toEqual([20, 20, 2]);
  });
});

describe('étages', () => {
  const m = blankMap('E', 12, 12, 2);
  m.objects.push({ id: 'o', type: 'switch', f: 1, x: 2, y: 2 });
  it('ajoute jusqu’à 5 étages puis refuse', () => {
    let c: MapDef | null = m;
    for (let i = 2; i < FLOORS_MAX; i++) c = addFloor(c!);
    expect(c!.floors.length).toBe(FLOORS_MAX);
    expect(addFloor(c!)).toBeNull();
  });
  it('duplique un étage', () => {
    const c = addFloor(m, 0)!;
    expect(c.floors[2].rows).toEqual(c.floors[0].rows);
  });
  it('supprime un étage, jamais le dernier, et décale les objets des suivants', () => {
    const c = removeFloor(m, 0)!;
    expect(c.floors.length).toBe(1);
    expect(c.objects[0].f).toBe(0);
    expect(removeFloor(c, 0)).toBeNull();
  });
  it('supprimer un étage retire ses objets', () => {
    expect(removeFloor(m, 1)!.objects.length).toBe(0);
  });
  it('déplace un étage avec ses objets', () => {
    const c = moveFloor(m, 1, -1)!;
    expect(c.floors.map(f => f.name)).toEqual(['R+1', 'RDC']);
    expect(c.objects[0].f).toBe(0);
    expect(moveFloor(m, 0, -1)).toBeNull();
  });
});

describe('JSON', () => {
  it('aller-retour sans perte', () => {
    const m = blankMap('J', 16, 12, 2);
    m.objects.push({ id: 'a', type: 'pc', f: 0, x: 3, y: 3, props: { nom: 'Poste 1' } });
    const r = mapFromJson(mapToJson(m));
    expect(typeof r).toBe('object');
    expect(r).toMatchObject({ name: 'J', w: 16, h: 12 });
    expect((r as MapDef).objects[0].props).toEqual({ nom: 'Poste 1' });
  });
  it('refuse un texte invalide avec un message', () => {
    expect(typeof mapFromJson('pas du json')).toBe('string');
    expect(typeof mapFromJson('{"v":2}')).toBe('string');
  });
  it('refuse des lignes de mauvaise longueur', () => {
    const m = cloneMap(blankMap('K', 10, 10, 1));
    m.floors[0].rows[3] = '###';
    expect(typeof checkMap(JSON.parse(JSON.stringify(m)))).toBe('string');
  });
  it('refuse une taille hors limites', () => {
    const m = JSON.parse(JSON.stringify(blankMap('L', 10, 10, 1)));
    m.w = 101;
    expect(typeof checkMap(m)).toBe('string');
  });
});

describe('bibliothèque locale', () => {
  beforeEach(() => vi.stubGlobal('localStorage', mem()));
  it('enregistre, liste, relit et supprime', () => {
    const a = blankMap('Alpha', 20, 20, 1),
      b = blankMap('Beta', 30, 30, 2);
    expect(saveMap(a) && saveMap(b)).toBe(true);
    expect(
      listMaps()
        .map(i => i.name)
        .sort()
    ).toEqual(['Alpha', 'Beta']);
    expect(loadMap(b.id)).toMatchObject({ name: 'Beta', w: 30 });
    deleteMap(a.id);
    expect(listMaps().map(i => i.name)).toEqual(['Beta']);
    expect(loadMap(a.id)).toBeNull();
  });
  it('un nouvel enregistrement remplace l’ancien', () => {
    const a = blankMap('Alpha', 20, 20, 1);
    saveMap(a);
    a.name = 'Alpha 2';
    saveMap(a);
    expect(listMaps()).toHaveLength(1);
    expect(listMaps()[0].name).toBe('Alpha 2');
  });
  it('un modèle livré ne s’enregistre pas', () => {
    expect(saveMap(demoMap())).toBe(false);
    expect(listMaps()).toHaveLength(0);
  });
  it('mémorise la dernière carte et l’oublie à la suppression', () => {
    const a = blankMap('Alpha', 20, 20, 1);
    saveMap(a);
    setLastMap(a.id);
    expect(lastMapId()).toBe(a.id);
    deleteMap(a.id);
    expect(lastMapId()).toBe('');
  });
  it('stockage plein : renvoie false sans lever d’erreur', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined
    });
    expect(saveMap(blankMap('Z', 20, 20, 1))).toBe(false);
  });
});

describe('modèles livrés', () => {
  it('la démo : 24 x 14, 3 étages, valide', () => {
    const d = demoMap();
    expect([d.w, d.h, d.floors.length, d.builtin]).toEqual([24, 14, 3, true]);
    expect(typeof checkMap(JSON.parse(JSON.stringify(d)))).toBe('object');
  });
  it('le pot de départ : 60 x 40, 1 étage, valide', () => {
    const p = partyMap();
    expect([p.w, p.h, p.floors.length]).toEqual([60, 40, 1]);
    expect(typeof checkMap(JSON.parse(JSON.stringify(p)))).toBe('object');
  });
  it('la liste commence par la démo et les identifiants sont uniques', () => {
    const t = templates();
    expect(t[0].id).toBe('tpl-demo');
    expect(new Set(t.map(x => x.id)).size).toBe(t.length);
  });
});

describe('objets des modèles livrés', () => {
  const d = demoMap();
  const count = (t: string) => d.objects.filter(o => o.type === t).length;
  it('la démo a ses interrupteurs, caméras, lieux, ordinateurs, escaliers et gaines', () => {
    expect(count('switch')).toBe(3);
    expect(count('camera')).toBe(3);
    expect(count('poi')).toBe(2);
    expect(count('pc')).toBe(3);
    expect(count('stairs')).toBe(4);
    expect(count('vent')).toBe(2);
    expect(count('safe')).toBe(1);
    expect(count('exit')).toBe(1);
  });
  it('tous les escaliers et gaines de la démo sont reliés', () => {
    expect(checkObjects(d)).toEqual([]);
  });
  it('les ordinateurs nommés de la démo', () => {
    expect(
      d.objects
        .filter(o => o.type === 'pc')
        .map(o => o.props?.name)
        .sort()
    ).toEqual(['', 'accueil', 'serveur']);
  });
  it('une caméra de la démo garde ses réglages', () => {
    const c = d.objects.find(o => o.id === 'cam1');
    expect(c).toMatchObject({ f: 2, x: 1, y: 7 });
    expect(c?.props).toMatchObject({ angle: 0, fov: 58, range: 10, period: 13 });
  });
  it('le modèle sort valide du contrôle et sans objet en trop', () => {
    expect(typeof checkMap(JSON.parse(JSON.stringify(d)))).toBe('object');
  });
});
