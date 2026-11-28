import { describe, expect, it } from 'vitest';
import { PH, PW, SPOTS, buildPartyMap, isWalkable, reach } from '../../src/game/party/layout';
import { GUESTS } from '../../src/game/party/cast';

describe('carte du pot de départ', () => {
  const g = buildPartyMap();
  const from = reach(g, SPOTS.start[0][0], SPOTS.start[0][1]);
  const ok = (x: number, y: number) => from.has(Math.floor(y) * PW + Math.floor(x));
  it('fait 60 x 40 cases, bords fermés', () => {
    expect(g.length).toBe(PH);
    expect(g.every(r => r.length === PW)).toBe(true);
    expect(g[0][0]).toBe('#');
    expect(g[PH - 1][PW - 1]).toBe('k');
  });
  it('relie les quatre héros, le bar, les WC, la table de beer pong, la terrasse et le coin fumeur', () => {
    for (const s of SPOTS.start) expect(ok(s[0], s[1])).toBe(true);
    for (const p of [SPOTS.bar, SPOTS.wc, SPOTS.pong.stand, SPOTS.gather, SPOTS.smoke, SPOTS.exit.approach])
      expect(ok(p[0], p[1])).toBe(true);
  });
  it("place chaque invité sur une case libre et accessible, sans doublon d'identifiant", () => {
    for (const q of GUESTS) {
      expect(isWalkable(g[Math.floor(q.y)][Math.floor(q.x)])).toBe(true);
      expect(ok(q.x, q.y)).toBe(true);
    }
    expect(new Set(GUESTS.map(q => q.id)).size).toBe(GUESTS.length);
  });
  it('compte 8 managers dont Nico, 17 collègues dont Sam et Léa', () => {
    expect(GUESTS.filter(q => q.mgr).length).toBe(8);
    expect(GUESTS.filter(q => !q.mgr).length).toBe(17);
    expect(
      GUESTS.filter(q => q.role)
        .map(q => q.role)
        .sort()
    ).toEqual(['lea', 'nico', 'sam']);
  });
  it("garde la porte de l'étage 15 fermée, adossée à un mur, accessible par le sud", () => {
    expect(g[SPOTS.exit.y][SPOTS.exit.x]).toBe('e');
    expect(isWalkable(g[SPOTS.exit.y + 1][SPOTS.exit.x])).toBe(true);
  });
});
