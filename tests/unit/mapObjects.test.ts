import { describe, expect, it } from 'vitest';
import { blankMap, type MapDef } from '../../src/game/maps';
import {
  autoPartner,
  canLink,
  checkObjects,
  defaultProps,
  link,
  makeObject,
  moveObjectsIn,
  objectsAt,
  partnerOf,
  syncObjects,
  typeOfChar,
  unlink
} from '../../src/game/mapObjects';

const put = (m: MapDef, f: number, x: number, y: number, c: string) => {
  const r = m.floors[f].rows[y];
  m.floors[f].rows[y] = r.slice(0, x) + c + r.slice(x + 1);
};

describe('types et cases', () => {
  it('reconnaît les cases à objet', () => {
    expect(typeOfChar('U')).toBe('stairs');
    expect(typeOfChar('N')).toBe('stairs');
    expect(typeOfChar('V')).toBe('vent');
    expect(typeOfChar('T')).toBe('pc');
    expect(typeOfChar('S')).toBe('safe');
    expect(typeOfChar('X')).toBe('exit');
    expect(typeOfChar('2')).toBe('door');
    expect(typeOfChar('d')).toBe('furniture');
    expect(typeOfChar('.')).toBeNull();
    expect(typeOfChar('#')).toBeNull();
  });
  it('propriétés par défaut', () => {
    expect(defaultProps('camera')).toMatchObject({ angle: 0, sweep: 30, period: 10, fov: 60, range: 8 });
    expect(defaultProps('pc')).toMatchObject({ name: '', a_door: true, a_disco: false });
    expect(defaultProps('inconnu')).toEqual({});
  });
});

describe('synchronisation avec les cases', () => {
  it('crée un objet pour chaque escalier, gaine, PC, coffre et sortie', () => {
    const m = blankMap('S', 20, 20, 2);
    put(m, 0, 3, 3, 'U');
    put(m, 1, 3, 4, 'N');
    put(m, 0, 5, 5, 'T');
    put(m, 0, 6, 6, 'S');
    put(m, 0, 7, 7, 'X');
    put(m, 0, 8, 8, 'V');
    expect(syncObjects(m)).toBe(true);
    expect(m.objects.map(o => o.type).sort()).toEqual(['exit', 'pc', 'safe', 'stairs', 'stairs', 'vent']);
    expect(syncObjects(m)).toBe(false);
  });
  it('un bureau n’a pas d’objet tant qu’on ne lui en donne pas', () => {
    const m = blankMap('S', 20, 20, 1);
    put(m, 0, 3, 3, 'd');
    syncObjects(m);
    expect(m.objects).toHaveLength(0);
  });
  it('retire l’objet quand la case change de nature, le garde si elle reste du même type', () => {
    const m = blankMap('S', 20, 20, 2);
    put(m, 0, 3, 3, 'U');
    syncObjects(m);
    const id = m.objects[0].id;
    put(m, 0, 3, 3, 'N');
    syncObjects(m);
    expect(m.objects[0].id).toBe(id);
    put(m, 0, 3, 3, '.');
    syncObjects(m);
    expect(m.objects).toHaveLength(0);
  });
  it('les objets libres ne dépendent pas des cases mais restent dans la carte', () => {
    const m = blankMap('S', 20, 20, 1);
    m.objects.push(makeObject(m, 'camera', 0, 5, 5), makeObject(m, 'switch', 0, 30, 5));
    syncObjects(m);
    expect(m.objects.map(o => o.type)).toEqual(['camera']);
  });
  it('efface les liens vers des objets disparus', () => {
    const m = blankMap('S', 20, 20, 2);
    put(m, 0, 3, 3, 'U');
    put(m, 1, 3, 3, 'N');
    syncObjects(m);
    link(m, m.objects[0], m.objects[1]);
    put(m, 1, 3, 3, '.');
    syncObjects(m);
    expect(m.objects[0].props?.to).toBeUndefined();
  });
  it('identifiants uniques', () => {
    const m = blankMap('S', 30, 30, 1);
    for (let i = 1; i < 25; i++) put(m, 0, i, 2, 'T');
    syncObjects(m);
    expect(new Set(m.objects.map(o => o.id)).size).toBe(24);
  });
});

describe('liens', () => {
  const base = () => {
    const m = blankMap('L', 20, 20, 3);
    put(m, 0, 2, 2, 'U');
    put(m, 1, 5, 5, 'N');
    put(m, 1, 9, 9, 'U');
    put(m, 2, 4, 4, 'N');
    put(m, 0, 15, 15, 'V');
    put(m, 2, 12, 12, 'V');
    syncObjects(m);
    return m;
  };
  const at = (m: MapDef, f: number, x: number, y: number) => objectsAt(m, f, x, y)[0];
  it('relie dans les deux sens et délie', () => {
    const m = base();
    const a = at(m, 0, 2, 2),
      b = at(m, 1, 5, 5);
    expect(link(m, a, b)).toBe(true);
    expect(partnerOf(m, a)).toBe(b);
    expect(partnerOf(m, b)).toBe(a);
    unlink(m, a);
    expect(partnerOf(m, a)).toBeUndefined();
    expect(partnerOf(m, b)).toBeUndefined();
  });
  it('refuse deux escaliers du même étage, deux types différents, un objet avec lui-même', () => {
    const m = base();
    expect(canLink(at(m, 1, 5, 5), at(m, 1, 9, 9))).toBe(false);
    expect(canLink(at(m, 0, 2, 2), at(m, 0, 15, 15))).toBe(false);
    expect(canLink(at(m, 0, 2, 2), at(m, 0, 2, 2))).toBe(false);
  });
  it('les gaines se relient entre étages', () => {
    const m = base();
    expect(link(m, at(m, 0, 15, 15), at(m, 2, 12, 12))).toBe(true);
  });
  it('relier à un nouveau partenaire défait l’ancien lien', () => {
    const m = base();
    const a = at(m, 0, 2, 2),
      b = at(m, 1, 5, 5),
      c = at(m, 1, 9, 9);
    link(m, a, b);
    link(m, a, c);
    expect(partnerOf(m, b)).toBeUndefined();
    expect(partnerOf(m, a)).toBe(c);
  });
  it('liaison automatique : un escalier montant trouve le descendant de l’étage du dessus', () => {
    const m = base();
    expect(autoPartner(m, at(m, 0, 2, 2))).toBe(at(m, 1, 5, 5));
    expect(autoPartner(m, at(m, 1, 9, 9))).toBe(at(m, 2, 4, 4));
    expect(autoPartner(m, at(m, 2, 4, 4))).toBe(at(m, 1, 9, 9));
  });
  it('remarques : les objets non reliés sont signalés', () => {
    const m = base();
    expect(checkObjects(m)).toHaveLength(6);
    link(m, at(m, 0, 2, 2), at(m, 1, 5, 5));
    expect(checkObjects(m)).toHaveLength(4);
  });
});

describe('déplacement groupé', () => {
  it('ne touche que les objets du rectangle et de l’étage', () => {
    const m = blankMap('M', 20, 20, 2);
    m.objects.push(
      makeObject(m, 'camera', 0, 3, 3),
      makeObject(m, 'camera', 0, 10, 10),
      makeObject(m, 'camera', 1, 3, 3)
    );
    moveObjectsIn(m, 0, [0, 0, 5, 5], (x, y) => [x + 1, y + 2]);
    expect(m.objects.map(o => [o.f, o.x, o.y])).toEqual([
      [0, 4, 5],
      [0, 10, 10],
      [1, 3, 3]
    ]);
  });
});
