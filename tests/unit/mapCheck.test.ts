import { beforeEach, describe, expect, it } from 'vitest';
import { blankMap, type MapDef } from '../../src/game/maps';
import { link, makeObject, syncObjects } from '../../src/game/mapObjects';
import { makeNpc } from '../../src/game/mapNpcs';
import { checkAll, playable, reach, summary } from '../../src/game/mapCheck';
import {
  AUTO_EVERY,
  HIST_MAX,
  addVersion,
  clearVersions,
  deleteVersion,
  getVersion,
  listVersions
} from '../../src/game/mapHistory';
import { demoMap } from '../../src/game/mapTemplates';

const put = (m: MapDef, f: number, x: number, y: number, c: string) => {
  const r = m.floors[f].rows[y];
  m.floors[f].rows[y] = r.slice(0, x) + c + r.slice(x + 1);
};
const spawn = (m: MapDef, f: number, x: number, y: number) => m.objects.push(makeObject(m, 'spawn', f, x, y));
/** Carte 20 x 10 avec un départ à gauche et une sortie à droite */
const ok = () => {
  const m = blankMap('t', 20, 10, 1);
  spawn(m, 0, 2, 2);
  put(m, 0, 17, 5, 'X');
  syncObjects(m);
  return m;
};

describe('contrôle de la carte', () => {
  it('une carte en ordre est jouable et donne le chemin', () => {
    const r = checkAll(ok());
    expect(r.issues).toEqual([]);
    expect(playable(r)).toBe(true);
    expect(summary(r)).toContain('jouable');
    expect(r.starts).toBe(1);
    expect(r.exits).toBe(1);
    expect(r.path[0]).toEqual([0, 2, 2]);
    expect(r.path[r.path.length - 1]).toEqual([0, 17, 5]);
  });
  it('sans départ ni sortie : deux erreurs', () => {
    const r = checkAll(blankMap('t', 20, 10, 1));
    expect(r.issues.filter(i => i.level === 'error')).toHaveLength(2);
    expect(playable(r)).toBe(false);
    expect(summary(r)).toBe('2 erreurs');
  });
  it('départ dans un mur', () => {
    const m = ok();
    put(m, 0, 2, 2, '#');
    const r = checkAll(m);
    expect(r.issues.some(i => i.text.includes('dans un mur') && i.at?.join() === '0,2,2')).toBe(true);
    expect(playable(r)).toBe(false);
  });
  it('sortie murée : inaccessible', () => {
    const m = ok();
    for (let y = 1; y < 9; y++) put(m, 0, 10, y, '#');
    const r = checkAll(m);
    expect(r.issues.some(i => i.level === 'error' && i.text.includes('inaccessible'))).toBe(true);
    expect(r.path).toEqual([]);
  });
  it('porte verrouillée : avertissement, pas d’erreur', () => {
    const m = ok();
    for (let y = 1; y < 9; y++) put(m, 0, 10, y, '#');
    put(m, 0, 10, 5, 'e');
    const r = checkAll(m);
    expect(playable(r)).toBe(true);
    expect(r.issues.some(i => i.level === 'warn' && i.text.includes('verrouillée'))).toBe(true);
  });
  it('porte ordinaire : le chemin passe', () => {
    const m = ok();
    for (let y = 1; y < 9; y++) put(m, 0, 10, y, '#');
    put(m, 0, 10, 5, '1');
    const r = checkAll(m);
    expect(r.issues).toEqual([]);
    expect(r.path.some(c => c[1] === 10 && c[2] === 5)).toBe(true);
  });
  it('escaliers : la sortie d’un autre étage se rejoint par les escaliers reliés', () => {
    const m = blankMap('t', 20, 10, 2);
    spawn(m, 0, 2, 2);
    put(m, 0, 5, 5, 'U');
    put(m, 1, 5, 5, 'N');
    put(m, 1, 17, 5, 'X');
    syncObjects(m);
    expect(checkAll(m).issues.some(i => i.level === 'error')).toBe(true);
    const a = m.objects.find(o => o.type === 'stairs' && o.f === 0)!,
      b = m.objects.find(o => o.type === 'stairs' && o.f === 1)!;
    link(m, a, b);
    const r = checkAll(m);
    expect(r.issues).toEqual([]);
    expect(r.path.some(c => c[0] === 1)).toBe(true);
    expect(r.path.some(c => c[0] === 0)).toBe(true);
  });
  it('escalier sans lien : avertissement avec l’endroit', () => {
    const m = ok();
    put(m, 0, 8, 8, 'U');
    syncObjects(m);
    const i = checkAll(m).issues.find(q => q.text.includes('relié à rien'));
    expect(i?.level).toBe('warn');
    expect(i?.at).toEqual([0, 8, 8]);
  });
  it('ordinateur et coffre enfermés : avertissement', () => {
    const m = ok();
    for (const [x, y] of [
      [8, 3],
      [9, 3],
      [10, 3],
      [8, 4],
      [10, 4],
      [8, 5],
      [9, 5],
      [10, 5]
    ])
      put(m, 0, x, y, '#');
    put(m, 0, 9, 4, 'T');
    syncObjects(m);
    const i = checkAll(m).issues.filter(q => q.text.includes('inaccessible'));
    expect(i).toHaveLength(1);
    expect(i[0].text).toContain('ordinateur');
  });
  it('PNJ dans un mur ou point inaccessible', () => {
    const m = ok(),
      n = makeNpc(m, 'vigile', 0, 6, 6);
    n.route = [{ x: 10.5, y: 3.5, wait: 0 }];
    m.npcs.push(n);
    put(m, 0, 10, 3, '#');
    const r = checkAll(m);
    expect(r.issues.some(i => i.text.includes('inaccessible') && i.text.includes(n.name))).toBe(true);
    put(m, 0, 6, 6, '#');
    expect(checkAll(m).issues.some(i => i.text.includes('est dans un mur'))).toBe(true);
  });
  it('la démo livrée est jouable', () => {
    const r = checkAll(demoMap());
    expect(r.issues.filter(i => i.level === 'error')).toEqual([]);
  });
  it('atteignabilité : diagonales sans couper les angles', () => {
    const m = blankMap('t', 10, 10, 1);
    put(m, 0, 3, 2, '#');
    put(m, 0, 2, 3, '#');
    const { seen } = reach(m, [[0, 2, 2]], false);
    expect(seen.has((0 * 10 + 3) * 10 + 3)).toBe(true);
  });
});

/** Mémoire de navigateur simulée */
const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    length: 0
  };
});

describe('contrôle de la mission', () => {
  it('un objet obligatoire muré est une erreur, un objet bonus muré un avertissement', () => {
    const m = ok();
    for (let y = 1; y < 9; y++) put(m, 0, 10, y, '#');
    put(m, 0, 17, 5, '.');
    put(m, 0, 19 - 1, 2, 'X');
    m.objects.push(makeObject(m, 'item', 0, 4, 4, { name: 'Badge' }));
    m.objects.push(makeObject(m, 'item', 0, 14, 4, { name: 'Photo', req: false }));
    m.objects.push(makeObject(m, 'item', 0, 5, 5, { name: 'Clé' }));
    m.objects.push(makeObject(m, 'item', 0, 15, 5, { name: 'Dossier' }));
    const r = checkAll(m);
    const dossier = r.issues.find(i => i.text.includes('Dossier')),
      photo = r.issues.find(i => i.text.includes('Photo'));
    expect(dossier?.level).toBe('error');
    expect(dossier?.text).toContain('mission est impossible');
    expect(photo?.level).toBe('warn');
    expect(r.issues.some(i => i.text.includes('Badge') || i.text.includes('Clé'))).toBe(false);
  });
  it('un objet atteignable ne pose aucun problème', () => {
    const m = ok();
    m.objects.push(makeObject(m, 'item', 0, 8, 5, { name: 'Badge' }));
    const pc = makeObject(m, 'pc', 0, 9, 5, { a_dl: true });
    put(m, 0, 9, 5, 'T');
    m.objects.push(pc);
    syncObjects(m);
    expect(checkAll(m).issues).toEqual([]);
  });
  it('un message minuté après la fin du temps est signalé', () => {
    const m = ok();
    m.mission = {
      title: '',
      briefing: '',
      outro: '',
      limit: 120,
      msgs: [{ t: 200, who: '', text: 'trop tard' }]
    };
    const r = checkAll(m);
    expect(r.issues.some(i => i.text.includes('n’apparaîtra jamais'))).toBe(true);
  });
});

describe('historique des versions', () => {
  it('enregistre, relit et retrouve une version', () => {
    const m = ok();
    const v = addVersion(m, 'Avant les PNJ', false, 1000)!;
    expect(v.label).toBe('Avant les PNJ');
    expect(listVersions(m.id)).toHaveLength(1);
    expect(getVersion(m.id, v.id)?.map.floors[0].rows[5][17]).toBe('X');
  });
  it('ne double pas une version identique', () => {
    const m = ok();
    expect(addVersion(m, 'a', false, 1000)).not.toBeNull();
    expect(addVersion(m, 'b', false, 2000)).toBeNull();
    put(m, 0, 5, 5, '#');
    expect(addVersion(m, 'b', false, 3000)).not.toBeNull();
  });
  it('les versions automatiques sont espacées de dix minutes', () => {
    const m = ok();
    addVersion(m, '', true, 1000);
    put(m, 0, 5, 5, '#');
    expect(addVersion(m, '', true, 1000 + AUTO_EVERY - 1)).toBeNull();
    expect(addVersion(m, '', true, 1000 + AUTO_EVERY)).not.toBeNull();
  });
  it('huit versions au plus : les automatiques partent les premières', () => {
    const m = ok();
    addVersion(m, 'à garder', false, 1);
    for (let i = 0; i < 12; i++) {
      put(m, 0, 3 + (i % 10), 7, i % 2 ? '#' : 'p');
      put(m, 0, 3 + (i % 10), 8, String(i % 4));
      addVersion(m, '', true, 2 + i * AUTO_EVERY);
    }
    const l = listVersions(m.id);
    expect(l).toHaveLength(HIST_MAX);
    expect(l.some(v => v.label === 'à garder')).toBe(true);
  });
  it('supprime une version ou tout l’historique', () => {
    const m = ok(),
      v = addVersion(m, 'a', false, 1)!;
    put(m, 0, 4, 4, '#');
    addVersion(m, 'b', false, 2);
    deleteVersion(m.id, v.id);
    expect(listVersions(m.id).map(x => x.label)).toEqual(['b']);
    clearVersions(m.id);
    expect(listVersions(m.id)).toEqual([]);
  });
  it('les modèles livrés n’ont pas d’historique', () => {
    expect(addVersion(demoMap(), 'x', false)).toBeNull();
  });
  it('un contenu abîmé est ignoré', () => {
    const m = ok();
    mem.set('plansocial.hist.' + m.id, '{pas du json');
    expect(listVersions(m.id)).toEqual([]);
    mem.set(
      'plansocial.hist.' + m.id,
      JSON.stringify([{ id: 'x', t: 1, label: '', auto: true, map: { v: 1 } }])
    );
    expect(listVersions(m.id)).toEqual([]);
  });
});
