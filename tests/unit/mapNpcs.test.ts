import { describe, expect, it } from 'vitest';
import { blankMap, checkMap, cleanNpc, resizeMap, type MapDef } from '../../src/game/maps';
import {
  analyzeRoute,
  checkNpcs,
  conePoly,
  dur,
  findRoute,
  kindOf,
  makeNpc,
  modeOf,
  moveNpcsIn,
  npcAt,
  pointAt,
  posAt,
  setMode,
  timeline,
  walkable
} from '../../src/game/mapNpcs';
import { demoMap } from '../../src/game/mapTemplates';

const put = (m: MapDef, x: number, y: number, c: string) => {
  const r = m.floors[0].rows[y];
  m.floors[0].rows[y] = r.slice(0, x) + c + r.slice(x + 1);
};
/** Carte 20 x 10 vide avec un mur vertical en colonne 10, percé en ligne 8 */
const walled = () => {
  const m = blankMap('t', 20, 10, 1);
  for (let y = 1; y < 9; y++) put(m, 10, y, '#');
  put(m, 10, 8, '.');
  return m;
};

describe('PNJ : création', () => {
  it('prend les valeurs du type et centre le PNJ sur la case', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'vigile', 0, 3, 4);
    expect([n.x, n.y]).toEqual([3.5, 4.5]);
    expect(n.fov).toBe(kindOf('vigile').fov);
    expect(n.route).toEqual([]);
    expect(n.loop).toBe(true);
    m.npcs.push(n);
    expect(npcAt(m, 0, 3, 4)).toBe(n);
    expect(npcAt(m, 0, 4, 4)).toBeUndefined();
    expect(makeNpc(m, 'vigile', 0, 5, 5).name).not.toBe(n.name);
    expect(kindOf('inconnu').key).toBe('employe');
  });
  it('modes de ronde', () => {
    const n = makeNpc(blankMap('t', 20, 10, 1), 'employe', 0, 1, 1);
    expect(modeOf(n)).toBe('loop');
    setMode(n, 'back');
    expect([n.loop, n.back, modeOf(n)]).toEqual([true, true, 'back']);
    setMode(n, 'once');
    expect([n.loop, n.back, modeOf(n)]).toEqual([false, undefined, 'once']);
    setMode(n, 'loop');
    expect([n.loop, n.back]).toEqual([true, undefined]);
  });
});

describe('chemins', () => {
  it('contourne un mur et passe par l’ouverture', () => {
    const m = walled(),
      p = findRoute(m, 0, [5.5, 2.5], [15.5, 2.5])!;
    expect(p).not.toBeNull();
    expect(p.some(([x, y]) => Math.floor(x) === 10 && Math.floor(y) === 8)).toBe(true);
    expect(p[0]).toEqual([5.5, 2.5]);
    expect(p[p.length - 1]).toEqual([15.5, 2.5]);
  });
  it('refuse un but dans un mur ou sans accès', () => {
    const m = walled();
    expect(findRoute(m, 0, [5.5, 2.5], [10.5, 3.5])).toBeNull();
    put(m, 10, 8, '#');
    expect(findRoute(m, 0, [5.5, 2.5], [15.5, 2.5])).toBeNull();
    expect(walkable(m, 0, 10, 8)).toBe(false);
    expect(walkable(m, 0, -1, 0)).toBe(false);
  });
  it('ne coupe pas les angles de mur', () => {
    const m = blankMap('t', 10, 10, 1);
    put(m, 3, 2, '#');
    put(m, 2, 3, '#');
    expect(findRoute(m, 0, [2.5, 2.5], [3.5, 3.5])!.length).toBeGreaterThan(2);
  });
  it('les portes se franchissent, les portes verrouillées non', () => {
    const m = blankMap('t', 10, 10, 1);
    put(m, 4, 4, '1');
    put(m, 5, 4, 'e');
    expect(walkable(m, 0, 4, 4)).toBe(true);
    expect(walkable(m, 0, 5, 4)).toBe(false);
  });
});

describe('rondes', () => {
  const route = (m: MapDef) => {
    const n = makeNpc(m, 'vigile', 0, 2, 2);
    n.speed = 1;
    n.route = [
      { x: 6.5, y: 2.5, wait: 2 },
      { x: 6.5, y: 6.5, wait: 1 }
    ];
    return n;
  };
  it('circuit : durée = marche + attentes, sur un tour', () => {
    const m = blankMap('t', 20, 10, 1),
      n = route(m),
      info = analyzeRoute(m, n);
    expect(info.bad).toEqual([]);
    expect(info.legs).toHaveLength(2);
    expect(info.legs[0].len).toBeCloseTo(4, 1);
    /* tour : 6.5,2.5 vers 6.5,6.5 (4 cases, attente 1) puis retour (4 cases diagonales mêlées) */
    expect(info.back).toHaveLength(1);
    expect(info.cycle).toBeCloseTo(4 + 1 + info.back[0].len + 2, 1);
    expect(info.total).toBeCloseTo(4 + 2 + 4 + 1, 1);
  });
  it('aller-retour : les points du milieu comptent deux fois', () => {
    const m = blankMap('t', 20, 10, 1),
      n = route(m);
    setMode(n, 'back');
    const info = analyzeRoute(m, n);
    expect(info.cycle).toBeCloseTo(4 + 1 + 4 + 2, 1);
  });
  it('une seule fois : pas de tour', () => {
    const m = blankMap('t', 20, 10, 1),
      n = route(m);
    setMode(n, 'once');
    expect(analyzeRoute(m, n).cycle).toBe(0);
  });
  it('départ différé ajouté à la durée', () => {
    const m = blankMap('t', 20, 10, 1),
      n = route(m),
      t0 = analyzeRoute(m, n).total;
    n.delay = 30;
    expect(analyzeRoute(m, n).total).toBeCloseTo(t0 + 30, 5);
  });
  it('signale un point inaccessible', () => {
    const m = walled(),
      n = makeNpc(m, 'vigile', 0, 2, 2);
    n.route = [
      { x: 5.5, y: 2.5, wait: 0 },
      { x: 10.5, y: 3.5, wait: 0 }
    ];
    expect(analyzeRoute(m, n).bad).toEqual([1]);
    m.npcs.push(n);
    expect(checkNpcs(m)[0]).toContain('point 2');
    put(m, 2, 2, '#');
    expect(checkNpcs(m).some(t => t.includes('dans un mur'))).toBe(true);
  });
  it('un PNJ sans ronde n’a ni tour ni chemin', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'employe', 0, 2, 2),
      info = analyzeRoute(m, n);
    expect(info.legs).toEqual([]);
    expect(info.cycle).toBe(0);
  });
  it('retrouve un point de ronde par sa case', () => {
    const m = blankMap('t', 20, 10, 1),
      n = route(m);
    expect(pointAt(n, 6, 6)).toBe(1);
    expect(pointAt(n, 0, 0)).toBe(-1);
  });
});

describe('aperçu animé', () => {
  it('suit le chemin, attend, puis recommence', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'vigile', 0, 2, 2);
    n.speed = 1;
    n.route = [
      { x: 6.5, y: 2.5, wait: 2 },
      { x: 6.5, y: 6.5, wait: 0 }
    ];
    const tl = timeline(m, n),
      info = analyzeRoute(m, n);
    expect(posAt(tl, 0)).toEqual([2.5, 2.5]);
    expect(posAt(tl, 4)[0]).toBeCloseTo(6.5, 1);
    /* pendant l'attente, il ne bouge pas */
    expect(posAt(tl, 5)[0]).toBeCloseTo(6.5, 1);
    expect(posAt(tl, 5)[1]).toBeCloseTo(2.5, 1);
    expect(tl.cycle).toBeCloseTo(info.cycle, 1);
    const a = posAt(tl, 7),
      b = posAt(tl, 7 + tl.cycle);
    expect(b[0]).toBeCloseTo(a[0], 1);
    expect(b[1]).toBeCloseTo(a[1], 1);
  });
  it('départ différé : le PNJ reste sur place', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'vigile', 0, 2, 2);
    n.delay = 10;
    n.route = [{ x: 8.5, y: 2.5, wait: 0 }];
    const tl = timeline(m, n);
    expect(posAt(tl, 9)).toEqual([2.5, 2.5]);
    expect(posAt(tl, 12)[0]).toBeGreaterThan(2.5);
  });
  it('sans ronde : immobile', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'vigile', 0, 2, 2);
    expect(posAt(timeline(m, n), 50)).toEqual([2.5, 2.5]);
  });
});

describe('cône de vision', () => {
  it('s’arrête au mur', () => {
    const m = walled(),
      pts = conePoly(m, 0, 5.5, 4.5, 0, 60, 12);
    expect(pts[0]).toEqual([5.5, 4.5]);
    const far = Math.max(...pts.map(p => p[0]));
    expect(far).toBeLessThan(10.2);
    const free = conePoly(blankMap('t', 20, 10, 1), 0, 5.5, 4.5, 0, 60, 8);
    expect(Math.max(...free.map(p => p[0]))).toBeGreaterThan(12);
  });
});

describe('sélection : déplacement des PNJ', () => {
  it('déplace le départ et les points situés dans le rectangle', () => {
    const m = blankMap('t', 20, 10, 1),
      n = makeNpc(m, 'vigile', 0, 2, 2);
    n.route = [
      { x: 3.5, y: 2.5, wait: 0 },
      { x: 15.5, y: 2.5, wait: 0 }
    ];
    m.npcs.push(n);
    moveNpcsIn(m, 0, [0, 0, 5, 5], (x, y) => [x + 1, y + 2]);
    expect([n.x, n.y]).toEqual([3.5, 4.5]);
    expect([n.route[0].x, n.route[0].y]).toEqual([4.5, 4.5]);
    expect(n.route[1].x).toBe(15.5);
  });
});

describe('format et limites', () => {
  it('ramène un PNJ importé dans des limites sûres', () => {
    const n = cleanNpc(
      {
        id: 'a',
        name: 'x'.repeat(80),
        kind: '',
        f: 0,
        x: 500,
        y: -4,
        fov: 999,
        range: 0,
        speed: 99,
        loop: true,
        route: [
          { x: 3, y: 3, wait: 999 },
          { x: Number.NaN, y: 1, wait: 0 }
        ]
      },
      20,
      10
    );
    expect(n.name).toHaveLength(30);
    expect(n.kind).toBe('employe');
    expect(n.x).toBeLessThan(20);
    expect(n.y).toBe(0);
    expect(n.fov).toBe(180);
    expect(n.range).toBe(1);
    expect(n.speed).toBe(3);
    expect(n.route).toHaveLength(1);
    expect(n.route[0].wait).toBe(60);
  });
  it('un export puis un import redonne les mêmes PNJ', () => {
    const m = demoMap(),
      back = checkMap(JSON.parse(JSON.stringify(m)));
    expect(typeof back).not.toBe('string');
    if (typeof back === 'string') return;
    expect(back.npcs).toEqual(m.npcs);
  });
  it('redimensionner décale les PNJ et abandonne ceux qui sortent', () => {
    const m = blankMap('t', 20, 10, 1),
      a = makeNpc(m, 'vigile', 0, 2, 2),
      b = makeNpc(m, 'vigile', 0, 15, 5);
    m.npcs.push(a, b);
    const r = resizeMap(m, 10, 10, 'nw', false);
    expect(r.map.npcs).toHaveLength(1);
    expect(r.dropped).toBe(1);
  });
});

describe('démo', () => {
  it('livre ses PNJ avec leurs rondes (les caméras restent des objets)', () => {
    const d = demoMap();
    expect(d.npcs.length).toBeGreaterThanOrEqual(10);
    expect(d.npcs.some(n => n.kind === 'camera')).toBe(false);
    const roger = d.npcs.find(n => n.id === 'roger')!;
    expect(roger.route).toHaveLength(2);
    expect(roger.kind).toBe('vigile');
    expect(roger.fov).toBe(84);
    const lucie = d.npcs.find(n => n.id === 'lucie')!;
    expect(lucie.route).toHaveLength(0);
    expect(lucie.calm).toBe(true);
    expect(lucie.face).toBe(-90);
  });
  it('aucune ronde de la démo n’a de point inaccessible', () => {
    expect(checkNpcs(demoMap())).toEqual([]);
  });
  it('durées lisibles', () => {
    expect(dur(42)).toBe('42 s');
    expect(dur(65)).toBe('1 min 05 s');
  });
});
