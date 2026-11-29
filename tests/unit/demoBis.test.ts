import { describe, expect, it } from 'vitest';
import { checkAll, playable } from '../../src/game/mapCheck';
import { analyzeRoute } from '../../src/game/mapNpcs';
import { shippedMaps } from '../../src/game/mapTemplates';
import { tooBig } from '../../src/game/customLevel';
import { goalsOf, missionLimit } from '../../src/game/mission';
import { partnerOf } from '../../src/game/mapObjects';

const bis = shippedMaps().find(m => m.id === 'file-scenario-demo-bis');

describe('Démo bis : La Liste', () => {
  it('est livrée avec le jeu, hors des cartes de bureaux protégées', () => {
    expect(bis).toBeDefined();
    expect(bis?.floors).toHaveLength(3);
  });
  const m = bis!;
  it('est jouable sans aucune remarque et assez petite', () => {
    const r = checkAll(m);
    expect(r.issues.map(i => i.text)).toEqual([]);
    expect(playable(r)).toBe(true);
    expect(r.starts).toBe(4);
    expect(tooBig(m)).toBe('');
  });
  it('porte une mission : trois objectifs obligatoires, trois bonus, une durée', () => {
    const g = goalsOf(m);
    expect(g.filter(x => x.req)).toHaveLength(3);
    expect(g.filter(x => !x.req)).toHaveLength(3);
    expect(g.filter(x => x.kind === 'dl')).toHaveLength(2);
    expect(g.some(x => x.who === 'jordan')).toBe(true);
    expect(m.mission?.title).toBe('La Liste');
    expect(m.mission?.msgs.length).toBeGreaterThan(3);
    expect(missionLimit(m)).toBe(720);
  });
  it('tous les objectifs sont à des cases franchissables et sur trois étages', () => {
    const g = goalsOf(m);
    expect(new Set(g.map(x => x.f))).toEqual(new Set([0, 1, 2]));
    for (const x of g) expect('.dT'.includes(m.floors[x.f].rows[x.y][x.x]) || x.kind === 'dl').toBe(true);
  });
  it('les gaines relient le local technique, la salle serveur et le bureau du DG', () => {
    const vents = m.objects.filter(o => o.type === 'vent');
    expect(vents).toHaveLength(4);
    const pairs = vents.map(v => [v.f, partnerOf(m, v)?.f].join('>')).sort();
    expect(pairs).toEqual(['0>1', '1>0', '1>2', '2>1']);
  });
  it('les rondes ne sortent pas des murs', () => {
    for (const n of m.npcs) {
      const a = analyzeRoute(m, n);
      expect([n.name, a.bad, a.badStart]).toEqual([n.name, [], false]);
    }
  });
  it('un personnage par type utile : vigiles, DRH, DG, assistante, manager', () => {
    const kinds = new Set(m.npcs.map(n => n.kind));
    for (const k of ['vigile', 'drh', 'dg', 'assistante', 'manager', 'employe'])
      expect(kinds.has(k)).toBe(true);
    expect(m.objects.filter(o => o.type === 'camera').length).toBeGreaterThanOrEqual(4);
  });
});
