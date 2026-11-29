import { describe, expect, it } from 'vitest';
import { blankMap, type MapDef } from '../../src/game/maps';
import { makeObject, syncObjects } from '../../src/game/mapObjects';
import { makeNpc } from '../../src/game/mapNpcs';
import { buildLevel, enemyOf, startsOf, tooBig } from '../../src/game/customLevel';
import { demoMap } from '../../src/game/mapTemplates';

const put = (m: MapDef, f: number, x: number, y: number, c: string) => {
  const r = m.floors[f].rows[y];
  m.floors[f].rows[y] = r.slice(0, x) + c + r.slice(x + 1);
};
const small = () => {
  const m = blankMap('t', 20, 10, 1);
  m.objects.push(makeObject(m, 'spawn', 0, 2, 2));
  put(m, 0, 17, 5, 'X');
  syncObjects(m);
  return m;
};

describe('carte jouable : construction du niveau', () => {
  it('quatre héros même avec un seul départ, sur des cases différentes', () => {
    const s = startsOf(small());
    expect(s.map(h => h.id)).toEqual(['kevin', 'nadege', 'marc', 'jordan']);
    expect(new Set(s.map(h => h.x + ',' + h.y)).size).toBe(4);
    expect(s[0]).toMatchObject({ f: 0, x: 2.5, y: 2.5 });
  });
  it('un départ réservé à un héros lui revient', () => {
    const m = small();
    const o = makeObject(m, 'spawn', 0, 8, 8);
    o.props = { ...o.props, hero: 'marc' };
    m.objects.push(o);
    const s = startsOf(m);
    expect(s.find(h => h.id === 'marc')).toMatchObject({ x: 8.5, y: 8.5 });
    expect(s.find(h => h.id === 'kevin')).toMatchObject({ x: 2.5, y: 2.5 });
  });
  it('les sorties sont repérées', () => {
    expect(buildLevel(small()).exits).toEqual([[0, 17, 5]]);
  });
  it('un PNJ en aller-retour déplie sa ronde', () => {
    const n = makeNpc(small(), 'vigile', 0, 3, 3);
    n.route = [
      { x: 3.5, y: 3.5, wait: 0 },
      { x: 6.5, y: 3.5, wait: 2 },
      { x: 9.5, y: 3.5, wait: 0 }
    ];
    n.loop = true;
    n.back = true;
    const e = enemyOf(n);
    const r = e.opts.route as { x: number; wait: number }[];
    expect(r.map(p => p.x)).toEqual([3.5, 6.5, 9.5, 6.5]);
    expect(r[1].wait).toBe(2);
    expect(e.opts.loop).toBe(true);
  });
  it('un PNJ sans ronde regarde et balaie', () => {
    const n = makeNpc(small(), 'vigile', 0, 3, 3);
    n.route = [];
    n.face = 90;
    n.sweep = 40;
    n.period = 6;
    const e = enemyOf(n);
    expect(e.opts.face).toBeCloseTo(Math.PI / 2);
    expect(e.opts.scan).toMatchObject({ period: 6 });
    expect(e.opts.route).toBeUndefined();
  });
  it('la démo livrée se construit : trois étages, PNJ, escaliers, départs', () => {
    const m = demoMap();
    const l = buildLevel(m);
    expect(l.nf).toBe(3);
    expect(l.starts).toHaveLength(4);
    expect(l.enemies.length).toBeGreaterThanOrEqual(10);
    expect(l.stairs.length).toBeGreaterThanOrEqual(2);
    expect(l.exits.length).toBeGreaterThan(0);
    for (const s of l.stairs)
      expect(m.floors[s.to.f].rows[Math.floor(s.to.y)][Math.floor(s.to.x)]).not.toBe('#');
  });
  it('limite de taille : 60 x 40 sur 3 étages passe, 100 x 100 non', () => {
    expect(tooBig(blankMap('a', 60, 40, 3))).toBe('');
    expect(tooBig(blankMap('b', 80, 60, 1))).toBe('');
    expect(tooBig(blankMap('c', 100, 100, 1))).toContain('trop grande');
    expect(tooBig(blankMap('d', 60, 40, 5))).toContain('trop grande');
  });
});
