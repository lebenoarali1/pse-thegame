import { describe, expect, it } from 'vitest';
import { checkAll, playable } from '../../src/game/mapCheck';
import { analyzeRoute } from '../../src/game/mapNpcs';
import { shippedMaps } from '../../src/game/mapTemplates';
import { tooBig } from '../../src/game/customLevel';
import { CARPET_COL, MATERIALS, TILES, isCarpet } from '../../src/game/maps';

const cartes = shippedMaps(true).filter(m => m.id.startsWith('file-livre-'));

describe('cartes de bureaux livrées', () => {
  it('dix cartes : cinq plans, chacun sans puis avec PNJ', () => {
    expect(cartes).toHaveLength(10);
    expect(new Set(cartes.map(m => m.id)).size).toBe(10);
    const plans = new Set(cartes.map(m => m.name.split(' · ')[0]));
    expect(plans.size).toBe(5);
    for (const p of plans) {
      const v = cartes.filter(m => m.name.startsWith(p + ' · '));
      expect(v.map(m => m.npcs.length > 0).sort()).toEqual([false, true]);
    }
  });
  for (const m of cartes)
    describe(m.name, () => {
      it('jouable sans aucune remarque', () => {
        const r = checkAll(m);
        expect(r.issues.map(i => i.text)).toEqual([]);
        expect(playable(r)).toBe(true);
        expect(r.starts).toBe(4);
        expect(r.exits).toBeGreaterThan(0);
      });
      it('assez petite pour être jouée', () => expect(tooBig(m)).toBe(''));
      it('PNJ : rondes sans point inaccessible', () => {
        for (const n of m.npcs) {
          const a = analyzeRoute(m, n);
          expect(a.badStart, n.name).toBe(false);
          expect(a.bad, n.name).toEqual([]);
        }
        if (m.npcs.length) {
          expect(m.npcs.some(n => n.kind === 'vigile')).toBe(true);
          expect(m.objects.some(o => o.type === 'camera')).toBe(true);
        } else expect(m.objects.some(o => o.type === 'camera')).toBe(false);
      });
    });
  it('aucun PNJ ni caméra ne voit un départ (portée et ligne de vue) depuis son poste ou sa ronde', () => {
    const blocks = new Set('# cr1234'.split(''));
    for (const m of cartes.filter(x => x.npcs.length)) {
      const clear = (f: number, x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.25);
        for (let i = 1; i < n; i++) {
          const x = x0 + ((x1 - x0) * i) / n,
            y = y0 + ((y1 - y0) * i) / n;
          if (blocks.has(m.floors[f].rows[Math.floor(y)]?.[Math.floor(x)] ?? ' ')) return false;
        }
        return true;
      };
      const watchers = [
        ...m.npcs.map(n => ({
          name: n.name,
          f: n.f,
          range: n.range,
          pts: [[n.x, n.y], ...n.route.map(p => [p.x, p.y])]
        })),
        ...m.objects
          .filter(o => o.type === 'camera')
          .map(o => ({
            name: 'caméra',
            f: o.f,
            range: Number(o.props?.range) || 8,
            pts: [[o.x + 0.5, o.y + 0.5]]
          }))
      ];
      const seen: string[] = [];
      for (const w of watchers)
        for (const sp of m.objects.filter(o => o.type === 'spawn' && o.f === w.f))
          for (const [x, y] of w.pts)
            if (
              Math.hypot(x - sp.x - 0.5, y - sp.y - 0.5) <= w.range + 1 &&
              clear(w.f, x, y, sp.x + 0.5, sp.y + 0.5)
            )
              seen.push(m.name + ' : ' + w.name + ' voit le départ ' + sp.x + ',' + sp.y);
      expect(seen).toEqual([]);
    }
  });
  it('le siège sur deux étages relie ses étages', () => {
    const m = cartes.find(x => x.name.startsWith('Siège sur deux étages'));
    expect(m?.floors).toHaveLength(2);
    expect(m?.objects.filter(o => o.type === 'stairs' && o.props?.to)).toHaveLength(2);
  });
});

describe('matières et décors ajoutés', () => {
  it('moquettes en neuf couleurs, chacune avec ses deux tons', () => {
    const k = MATERIALS.filter(([key]) => isCarpet(key));
    expect(k).toHaveLength(9);
    for (const [key] of k) expect(CARPET_COL[key]).toHaveLength(2);
    expect(isCarpet('carpet_red')).toBe(true);
    expect(isCarpet('carpentry')).toBe(false);
  });
  it('terrasse et pelouse existent', () => {
    const keys = MATERIALS.map(([k]) => k);
    expect(keys).toContain('deck');
    expect(keys).toContain('grass');
  });
  it('six nouveaux éléments de case, caractères uniques', () => {
    const chars = TILES.map(t => t.c);
    expect(new Set(chars).size).toBe(chars.length);
    for (const c of 'GMwaFu') expect(chars).toContain(c);
  });
});
