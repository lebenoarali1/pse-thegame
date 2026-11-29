import { describe, expect, it } from 'vitest';
import { blankMap, checkMap, mapToJson, mapFromJson } from '../../src/game/maps';
import { blankMission, cleanMission, goalsOf, missionLimit, missionTitle } from '../../src/game/mission';
import { makeObject } from '../../src/game/mapObjects';

describe('mission', () => {
  it('une mission vide est ignorée', () => {
    expect(cleanMission(null)).toBeNull();
    expect(cleanMission({})).toBeNull();
    expect(cleanMission(blankMission())).toBeNull();
  });
  it('nettoie les textes, le temps et les messages', () => {
    const m = cleanMission({
      title: 'T'.repeat(200),
      briefing: 'b',
      outro: 'o',
      limit: 5,
      msgs: [
        { t: 90, who: 'nadege', text: 'deux' },
        { t: 10, who: 'inconnu', text: 'un' },
        { t: 'x', text: 'rejeté' },
        { t: 20, who: '', text: '' }
      ]
    });
    expect(m).not.toBeNull();
    expect(m!.title.length).toBe(60);
    expect(m!.limit).toBe(60);
    expect(m!.msgs.map(q => q.text)).toEqual(['un', 'deux']);
    expect(m!.msgs[0].who).toBe('');
    expect(m!.msgs[1].who).toBe('nadege');
    expect(cleanMission({ limit: 99999 })!.limit).toBe(3600);
  });
  it('les objectifs viennent des objets et des ordinateurs à fichier', () => {
    const m = blankMap('Essai', 12, 10, 1);
    m.objects.push(
      makeObject(m, 'item', 0, 3, 3, { name: 'Badge', icon: '🪪', who: 'marc', hint: 'au fond' })
    );
    m.objects.push(makeObject(m, 'item', 0, 4, 3, { name: '', req: false }));
    m.objects.push(makeObject(m, 'pc', 0, 5, 3, { a_dl: true, file: 'Liste' }));
    m.objects.push(makeObject(m, 'pc', 0, 6, 3, {}));
    const g = goalsOf(m);
    expect(g.map(q => q.label)).toEqual([
      'Récupérer « Badge »',
      'Récupérer « Objet »',
      'Télécharger « Liste »'
    ]);
    expect(g[0]).toMatchObject({ kind: 'item', req: true, who: 'marc', icon: '🪪', hint: 'au fond' });
    expect(g[1].req).toBe(false);
    expect(g[2]).toMatchObject({ kind: 'dl', who: 'nadege' });
  });
  it('titre et durée par défaut, mission conservée à l’export et à l’import', () => {
    const m = blankMap('Essai', 12, 10, 1);
    expect(missionTitle(m)).toBe('Essai');
    expect(missionLimit(m)).toBe(0);
    m.mission = { title: 'Opération', briefing: 'Entrez.', outro: 'Sortez.', limit: 300, msgs: [] };
    expect(missionTitle(m)).toBe('Opération');
    const back = mapFromJson(mapToJson(m));
    expect(typeof back).toBe('object');
    expect((back as { mission?: { limit: number } }).mission?.limit).toBe(300);
    const bad = checkMap({ ...JSON.parse(mapToJson(m)), mission: { limit: 'beaucoup', msgs: 4 } });
    expect(typeof bad).toBe('object');
    expect((bad as { mission?: unknown }).mission).toBeUndefined();
  });
});
