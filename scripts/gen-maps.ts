/** Génère les cartes livrées (dix cartes : cinq plans, chacun sans et avec PNJ) dans src/maps. Usage : npx vite-node scripts/gen-maps.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { mapToJson, type MapDef } from '../src/game/maps';
import { syncObjects } from '../src/game/mapObjects';
import { analyzeRoute } from '../src/game/mapNpcs';
import { checkAll } from '../src/game/mapCheck';
import { Builder, addNpc } from './maps-lib';

type Plan = { slug: string; title: string; build: (npc: boolean) => Builder };
const plans: Plan[] = [];

/* ---------- 1. Plateau parquet : trapèze, grande salle de réunion, salons jaunes, terrasse ---------- */
plans.push({
  slug: 'plateau-parquet',
  title: 'Plateau parquet',
  build(npc) {
    const b = new Builder('livre-plateau-parquet' + (npc ? '-avec' : '-sans'), 'Plateau parquet', 62, 38, 1, [
      'Plateau'
    ]);
    const yb = (x: number) => 26 + Math.floor((x - 1) / 5.8);
    for (let x = 1; x <= 60; x++) for (let y = 1; y <= yb(x); y++) b.set(x, y, '.');
    b.autoWall();
    b.zone(1, 1, 60, 36, 'wood');
    /* grande salle de réunion à gauche */
    b.room(1, 1, 13, 17, { wall: '#', mat: 'carpet_grey' });
    b.vline(13, 2, 16, 'G').set(13, 11, 'g');
    b.block(6, 4, 8, 14, 'M');
    b.set(3, 3, 'p').set(11, 3, 'p').set(3, 15, 'p').set(11, 15, 'a').set(12, 15, 'a');
    /* petits bureaux et sanitaires en haut */
    b.room(13, 1, 18, 10, { mat: 'carpet_orange', doors: [[16, 10, 'g']] });
    b.block(14, 3, 15, 3, 'd').set(14, 3, 'T').block(14, 6, 15, 6, 'd');
    b.room(18, 1, 23, 10, { mat: 'tile', doors: [[21, 10, 'g']] });
    b.block(19, 3, 22, 3, 'W').set(22, 8, 'x').set(19, 8, 'x');
    b.room(23, 1, 33, 10, { mat: 'server', doors: [[28, 10, '1']] });
    b.block(24, 3, 31, 3, 'r').set(28, 8, 'T').set(31, 8, 'a').set(24, 8, 'a');
    b.room(33, 1, 43, 10, { mat: 'lino', doors: [[38, 10, 'g']] });
    b.set(34, 3, 'x').set(35, 3, 'm').set(36, 3, 'w').block(37, 3, 38, 3, 'x').set(42, 3, 'p');
    b.block(36, 6, 38, 6, 'M').set(35, 6, 'u').set(39, 6, 'u').set(36, 8, 'u').set(38, 8, 'u');
    b.room(43, 1, 49, 10, { mat: 'wood', doors: [[46, 10, '1']] });
    b.block(45, 4, 47, 4, 'M').set(44, 7, 'F').set(48, 7, 'p');
    b.room(49, 1, 55, 10, { mat: 'wood', doors: [[52, 10, '3']] });
    b.set(51, 4, 'd').set(52, 4, 'T').set(53, 2, 'S').set(54, 8, 'p').set(50, 8, 'a');
    b.room(55, 1, 60, 10, { mat: 'carpet_beige', doors: [[57, 10, 'g']] });
    b.block(56, 4, 58, 4, 'd').set(57, 3, 'T').set(59, 8, 'p');
    /* noyau technique gris au centre */
    b.room(18, 13, 29, 25, {
      mat: 'concrete',
      doors: [
        [23, 13, '1'],
        [29, 20, '1']
      ]
    });
    b.block(19, 15, 22, 15, 'r')
      .set(26, 15, 'a')
      .set(27, 15, 'a')
      .set(26, 17, 'T')
      .block(19, 23, 21, 23, 'x');
    b.set(27, 23, 'a').set(24, 20, 'w');
    /* sanitaires et salons */
    b.room(31, 13, 38, 17, { mat: 'tile', doors: [[34, 17, 'g']] });
    b.block(32, 14, 33, 14, 'W').block(35, 14, 36, 14, 'W').set(37, 16, 'x');
    b.block(40, 14, 45, 18, ' ').fill(40, 14, 45, 18, '.');
    b.room(40, 13, 45, 18, { wall: 'G', mat: 'carpet_green', doors: [[42, 13, 'g']] });
    b.block(42, 15, 43, 16, 'M').set(41, 15, 'u').set(44, 16, 'u');
    b.room(40, 18, 45, 22, { wall: 'G', mat: 'carpet_green', doors: [[45, 20, 'g']] });
    b.block(42, 20, 43, 20, 'M');
    b.zone(46, 19, 50, 23, 'carpet_yellow');
    b.block(47, 20, 49, 20, 'F').set(46, 22, 'u').set(50, 23, 'u').set(48, 22, 'u');
    b.zone(13, 19, 17, 23, 'carpet_yellow');
    b.set(14, 20, 'F').set(15, 20, 'F').set(14, 22, 'u').set(16, 22, 'u');
    b.block(33, 20, 37, 21, 'k').set(32, 19, 'p').set(38, 19, 'p').set(32, 22, 'p').set(38, 22, 'p');
    /* bureaux ouverts à droite */
    b.block(53, 15, 54, 16, 'd').set(53, 15, 'T').block(57, 15, 58, 16, 'd').block(53, 18, 58, 18, 'M');
    b.room(51, 19, 60, 26, {
      wall: 'G',
      mat: 'carpet_teal',
      doors: [
        [51, 22, 'g'],
        [55, 26, 'g']
      ]
    });
    b.set(60, 19, '#').set(60, 26, '#');
    b.block(53, 22, 54, 23, 'd').set(53, 22, 'T').block(57, 22, 58, 23, 'd').set(52, 21, 'p');
    /* bureaux ouverts à gauche */
    b.block(4, 20, 5, 21, 'd').block(9, 20, 10, 21, 'd').set(4, 20, 'T').set(3, 19, 'p').set(12, 19, 'a');
    b.block(4, 24, 5, 24, 'd').block(8, 24, 10, 24, 'd');
    /* terrasse */
    b.room(19, 25, 29, 29, { wall: 'G', mat: 'grass', doors: [[19, 27, 'g']] });
    b.set(19, 25, '#').set(29, 25, '#');
    b.set(21, 26, 'p').set(27, 26, 'p').set(23, 28, 'u').set(25, 27, 'u').set(26, 28, 'F').set(24, 26, 'w');
    for (let x = 19; x <= 29; x++) if (b.get(x, yb(x) + 0) !== '#') b.set(x, yb(x), '#');
    /* salle de réunion du bas et bureaux */
    b.room(31, 26, 44, 33, { wall: '#', mat: 'carpet_grey', doors: [[38, 26, 'g']] });
    b.hline(26, 31, 44, 'G').set(38, 26, 'g');
    b.block(34, 28, 41, 29, 'M').set(32, 32, 'p');
    b.room(45, 27, 51, 34, { mat: 'carpet_purple', doors: [[48, 27, 'g']] });
    b.block(47, 30, 49, 30, 'd').set(48, 29, 'T').set(50, 33, 'p');
    b.room(52, 26, 59, 36, { mat: 'carpet_orange', doors: [[55, 26, 'g']] });
    b.block(54, 29, 57, 29, 'd').set(55, 28, 'T').set(53, 33, 'a');
    /* pourtour : on referme les murs du bas rongés par les pièces */
    for (let x = 1; x <= 60; x++) b.set(x, yb(x), '#');
    for (let x = 1; x < 60; x++)
      if (yb(x + 1) > yb(x)) for (let y = yb(x); y <= yb(x + 1); y++) b.set(x + 1, y, '#');
    for (let y = 1; y <= 36; y++) b.set(60, y, '#');
    b.set(60, 11, 'X').set(60, 12, 'X');
    b.spawns([
      [3, 23],
      [4, 23],
      [3, 25],
      [5, 23]
    ]);
    b.poi('cafe', 36, 7, 'Cafétéria')
      .poi('smoke', 24, 28, 'Terrasse fumeur')
      .poi('print', 20, 22, 'Imprimante')
      .poi('meeting', 7, 16, 'Grande salle');
    b.obj('switch', 15, 12);
    b.pc(14, 3, 'accueil', ['door', 'notif', 'lights']).pc(28, 8, 'serveur', [
      'door',
      'cam',
      'print',
      'disco'
    ]);
    b.pc(26, 17, 'technique', ['door', 'reu', 'cafe']).pc(52, 4, 'direction', ['door', 'eval', 'copies']);
    if (npc) {
      b.cam(14, 12, 0).cam(59, 12, 180).cam(31, 25, 270);
      addNpc(b, {
        kind: 'vigile',
        name: 'Roger',
        x: 16,
        y: 12,
        route: [
          [16, 12, 1],
          [45, 12, 1],
          [46, 24, 1],
          [31, 24, 1],
          [30, 15, 1]
        ]
      });
      addNpc(b, {
        kind: 'vigile',
        name: 'Gilbert',
        x: 16,
        y: 18,
        route: [
          [16, 18, 1],
          [16, 12, 1],
          [16, 24, 1]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'manager',
        name: 'Vasseur',
        x: 55,
        y: 14,
        route: [
          [55, 14, 2],
          [47, 24, 3]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'drh', name: 'Corinne', x: 58, y: 6, face: 90, sweep: 25 });
      addNpc(b, { kind: 'assistante', name: 'Nadine', x: 16, y: 7, face: 0, sweep: 40 });
      addNpc(b, {
        kind: 'employe',
        name: 'Brigitte',
        x: 36,
        y: 7,
        route: [
          [36, 7, 6],
          [38, 9, 4]
        ],
        mode: 'back',
        cafe: true
      });
      addNpc(b, { kind: 'employe', name: 'Patrick', x: 12, y: 21, face: 90, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Sophie', x: 55, y: 17, face: 180, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Thierry', x: 55, y: 24, face: 90, sweep: 30, smoke: true });
      addNpc(b, { kind: 'employe', name: 'Karim', x: 48, y: 32, face: 270, sweep: 30 });
    }
    return b;
  }
});

/* ---------- 2. Rez-de-chaussée du siège : plan technique, noyau central, grande salle de réunion, accueil ---------- */
plans.push({
  slug: 'rez-de-chaussee',
  title: 'Rez-de-chaussée du siège',
  build(npc) {
    const b = new Builder(
      'livre-rez-de-chaussee' + (npc ? '-avec' : '-sans'),
      'Rez-de-chaussée du siège',
      66,
      40,
      1,
      ['RDC']
    );
    b.fill(1, 1, 64, 38, '.').box(1, 1, 64, 38);
    b.zone(1, 1, 64, 38, 'carpet_grey');
    /* locaux techniques à gauche */
    b.room(1, 1, 11, 11, { mat: 'server', doors: [[11, 6, 'g']] });
    b.hline(3, 3, 9, 'r').set(8, 8, 'T').set(3, 9, 'a').set(9, 9, 'a');
    b.room(1, 11, 11, 22, { mat: 'concrete', doors: [[11, 16, 'g']] });
    b.block(3, 13, 9, 13, 'a').block(3, 19, 9, 19, 'a').set(5, 16, 'M').set(6, 16, 'M');
    b.room(1, 22, 11, 31, { mat: 'concrete', doors: [[11, 27, 'g']] });
    b.block(3, 24, 9, 24, 'a').set(5, 28, 'x').set(7, 28, 'x');
    b.room(1, 31, 11, 38, { mat: 'concrete', doors: [[11, 35, 'g']] });
    b.block(3, 33, 9, 33, 'a').set(9, 36, 'p');
    /* cuisine et salle de pause */
    b.room(15, 1, 24, 11, { mat: 'lino', doors: [[19, 11, 'g']] });
    b.block(16, 2, 18, 2, 'x')
      .set(19, 2, 'm')
      .set(20, 2, 'w')
      .block(21, 3, 23, 3, 'x')
      .block(18, 6, 21, 6, 'M')
      .set(17, 6, 'u')
      .set(22, 6, 'u')
      .set(16, 9, 'p');
    b.room(24, 1, 31, 11, { mat: 'carpet_green', doors: [[27, 11, 'g']] });
    b.block(26, 5, 28, 5, 'M')
      .set(25, 5, 'u')
      .set(29, 5, 'u')
      .set(30, 9, 'p')
      .set(25, 9, 'F')
      .set(26, 9, 'F');
    /* grand plateau en haut à droite */
    b.vline(31, 2, 10, 'G').set(31, 6, 'g');
    b.zone(32, 2, 63, 13, 'carpet_teal');
    for (const x of [34, 42, 50, 58]) b.block(x, 3, x + 1, 4, 'd').block(x, 8, x + 1, 9, 'd');
    b.set(34, 3, 'T').set(50, 8, 'T').set(62, 3, 'a').set(62, 4, 'a').set(63, 10, 'p').set(32, 10, 'p');
    /* sanitaires, cabines, noyau */
    b.room(16, 14, 25, 24, { mat: 'tile', doors: [[20, 14, 'g']] });
    b.block(17, 17, 18, 17, 'W')
      .block(20, 17, 21, 17, 'W')
      .block(23, 17, 24, 17, 'W')
      .set(22, 22, 'x')
      .set(18, 22, 'x');
    b.room(26, 14, 32, 24, { wall: 'G', mat: 'carpet_orange', doors: [[29, 24, 'g']] });
    b.block(28, 16, 30, 16, 'M')
      .block(28, 20, 30, 20, 'M')
      .set(27, 16, 'u')
      .set(31, 16, 'u')
      .set(27, 20, 'u')
      .set(31, 20, 'u');
    b.room(33, 14, 43, 24, {
      mat: 'concrete',
      doors: [
        [38, 24, '1'],
        [38, 14, '1']
      ]
    });
    b.block(34, 16, 36, 16, 'r').set(41, 18, 'T').set(34, 22, 'a').set(35, 22, 'a').set(42, 22, 'x');
    /* salles de réunion et salon à droite */
    b.room(46, 14, 52, 19, { wall: 'G', mat: 'carpet_grey', doors: [[49, 14, 'g']] });
    b.block(48, 16, 50, 17, 'M');
    b.zone(46, 20, 52, 24, 'carpet_green');
    b.block(49, 22, 50, 22, 'M')
      .set(47, 22, 'u')
      .set(52, 22, 'u')
      .set(48, 21, 'u')
      .set(51, 23, 'u')
      .set(46, 20, 'p');
    b.room(53, 14, 63, 20, { mat: 'wood', doors: [[58, 14, '3']] });
    b.block(57, 17, 59, 17, 'd')
      .set(58, 16, 'T')
      .set(62, 15, 'S')
      .set(54, 15, 'p')
      .set(55, 19, 'F')
      .set(56, 19, 'F');
    b.room(53, 20, 63, 25, { mat: 'carpet_beige', doors: [[58, 25, 'g']] });
    b.block(56, 22, 60, 22, 'd').set(58, 21, 'T').set(54, 24, 'a').set(62, 24, 'p');
    /* grande salle de réunion */
    b.room(15, 28, 35, 38, { mat: 'carpet_purple' });
    b.hline(28, 16, 34, 'G').set(25, 28, 'g');
    b.block(18, 32, 32, 33, 'M').set(16, 30, 'p').set(34, 30, 'p').set(16, 36, 'a').set(17, 36, 'a');
    /* accueil, sortie, bureaux du bas */
    b.vline(35, 28, 38, '#').vline(44, 28, 38, '#');
    b.zone(36, 28, 43, 37, 'marble');
    b.block(38, 31, 41, 31, 'd')
      .set(39, 31, 'T')
      .set(36, 29, 'p')
      .set(43, 29, 'p')
      .block(37, 35, 38, 35, 'F')
      .block(41, 35, 42, 35, 'F')
      .set(40, 36, 'w');
    b.room(44, 28, 50, 38, { mat: 'server', doors: [[47, 28, '1']] });
    b.block(46, 31, 48, 31, 'r').set(46, 35, 'T').set(49, 36, 'a');
    b.room(50, 28, 57, 38, { mat: 'carpet_purple', doors: [[53, 28, 'g']] });
    b.block(52, 31, 55, 31, 'd').set(53, 30, 'T').set(52, 35, 'p').set(55, 35, 'F');
    b.room(57, 28, 64, 38, { mat: 'carpet_beige', doors: [[60, 28, 'g']] });
    b.block(59, 31, 62, 31, 'd').set(60, 30, 'T').set(62, 35, 'p');
    b.set(39, 38, 'X').set(40, 38, 'X');
    b.spawns([
      [3, 5],
      [4, 5],
      [3, 6],
      [4, 6]
    ]);
    b.poi('cafe', 19, 8, 'Cuisine')
      .poi('smoke', 63, 26, 'Coin fumeur')
      .poi('print', 45, 12, 'Imprimante')
      .poi('meeting', 25, 34, 'Grande salle');
    b.obj('switch', 13, 13);
    b.pc(8, 8, 'serveur', ['door', 'cam', 'print', 'disco']).pc(39, 31, 'accueil', [
      'door',
      'notif',
      'lights'
    ]);
    b.pc(34, 3, 'plateau', ['door', 'reu', 'cafe']).pc(58, 16, 'direction', ['door', 'eval', 'copies']);
    if (npc) {
      b.cam(13, 12, 0).cam(63, 12, 180).cam(39, 27, 90);
      addNpc(b, {
        kind: 'vigile',
        name: 'Roger',
        x: 14,
        y: 12,
        route: [
          [14, 12, 1],
          [62, 12, 1],
          [62, 26, 1],
          [14, 26, 1]
        ]
      });
      addNpc(b, {
        kind: 'vigile',
        name: 'Gilbert',
        x: 13,
        y: 4,
        route: [
          [13, 4, 2],
          [13, 36, 2]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'beaugosse',
        name: 'Kévin B.',
        x: 37,
        y: 30,
        route: [
          [37, 30, 3],
          [43, 33, 3]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'manager',
        name: 'Vasseur',
        x: 40,
        y: 7,
        route: [
          [40, 7, 2],
          [56, 7, 3]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'drh', name: 'Corinne', x: 58, y: 23, face: 270, sweep: 25 });
      addNpc(b, { kind: 'assistante', name: 'Nadine', x: 40, y: 32, face: 90, sweep: 40 });
      addNpc(b, {
        kind: 'employe',
        name: 'Brigitte',
        x: 20,
        y: 5,
        route: [
          [20, 5, 6],
          [22, 9, 4]
        ],
        mode: 'back',
        cafe: true
      });
      addNpc(b, { kind: 'employe', name: 'Patrick', x: 35, y: 5, face: 90, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Sophie', x: 51, y: 10, face: 270, sweep: 30, smoke: true });
      addNpc(b, { kind: 'employe', name: 'Karim', x: 53, y: 33, face: 270, sweep: 30 });
    }
    return b;
  }
});

/* ---------- 3. Grand plateau ouvert : îlots de bureaux colorés, atrium central, salles vitrées, ascenseurs ---------- */
plans.push({
  slug: 'grand-plateau',
  title: 'Grand plateau ouvert',
  build(npc) {
    const b = new Builder(
      'livre-grand-plateau' + (npc ? '-avec' : '-sans'),
      'Grand plateau ouvert',
      77,
      34,
      1,
      ['Plateau']
    );
    b.fill(1, 1, 75, 32, '.').box(1, 1, 75, 32);
    b.zone(1, 1, 75, 32, 'carpet_grey');
    /* îlots du haut et du bas */
    b.zone(2, 2, 29, 9, 'carpet_teal')
      .zone(30, 2, 61, 9, 'carpet_green')
      .zone(2, 24, 29, 31, 'carpet_grey')
      .zone(30, 24, 61, 31, 'carpet_teal');
    for (const x of [4, 12, 20, 34, 42, 50, 58]) {
      b.block(x, 3, x + 1, 4, 'd').block(x, 7, x + 1, 8, 'd');
      b.block(x, 25, x + 1, 26, 'd').block(x, 29, x + 1, 30, 'd');
    }
    b.set(4, 3, 'T').set(42, 7, 'T').set(20, 29, 'T').set(50, 25, 'T');
    for (const x of [3, 28, 33, 60]) b.set(x, 2, 'a').set(x, 31, 'a');
    b.set(2, 6, 'p').set(61, 6, 'p').set(2, 27, 'p').set(61, 27, 'p');
    /* atrium : vide entouré d'un garde-corps */
    b.fill(31, 12, 44, 21, 'k').fill(33, 14, 42, 19, ' ');
    /* salons et salles vitrées de part et d'autre */
    b.zone(2, 11, 15, 22, 'carpet_yellow');
    b.block(4, 13, 6, 13, 'F')
      .block(4, 20, 6, 20, 'F')
      .set(8, 16, 'u')
      .set(10, 16, 'u')
      .set(9, 18, 'u')
      .set(13, 13, 'p')
      .set(13, 21, 'p');
    b.block(12, 12, 14, 12, 'x').set(11, 12, 'm').set(10, 12, 'w');
    b.room(17, 11, 29, 22, {
      wall: 'G',
      mat: 'carpet_orange',
      doors: [
        [23, 11, 'g'],
        [29, 17, 'g']
      ]
    });
    b.block(20, 15, 26, 18, 'M').set(19, 14, 'u').set(27, 14, 'u').set(19, 19, 'u').set(27, 19, 'u');
    b.room(46, 11, 58, 22, {
      wall: 'G',
      mat: 'carpet_purple',
      doors: [
        [52, 11, 'g'],
        [46, 17, 'g']
      ]
    });
    b.block(49, 15, 55, 18, 'M').set(48, 14, 'u').set(56, 14, 'u').set(48, 19, 'u').set(56, 19, 'u');
    /* noyau de droite : local informatique, ascenseurs, sortie */
    b.vline(62, 1, 32, '#').fill(62, 12, 62, 21, '.');
    b.zone(63, 10, 74, 23, 'marble');
    b.room(64, 2, 74, 9, { mat: 'server', doors: [[69, 9, '1']] });
    b.hline(3, 66, 72, 'r').set(70, 7, 'T').set(65, 7, 'a');
    b.room(64, 24, 74, 31, { mat: 'carpet_grey', doors: [[69, 24, 'g']] });
    b.block(66, 27, 72, 27, 'd').set(69, 26, 'T').set(65, 30, 'p');
    b.block(64, 12, 64, 13, 'F')
      .block(64, 20, 64, 21, 'F')
      .set(66, 11, 'p')
      .set(66, 22, 'p')
      .set(63, 11, 'w');
    b.set(75, 16, 'X').set(75, 17, 'X');
    b.spawns([
      [3, 15],
      [3, 16],
      [4, 15],
      [4, 16]
    ]);
    b.poi('cafe', 11, 14, 'Kitchenette')
      .poi('smoke', 3, 23, 'Coin fumeur')
      .poi('print', 40, 10, 'Imprimante')
      .poi('meeting', 23, 13, 'Salle bleue');
    b.obj('switch', 16, 10);
    b.pc(4, 3, 'plateau', ['door', 'reu', 'cafe']).pc(70, 7, 'informatique', [
      'door',
      'cam',
      'print',
      'disco'
    ]);
    b.pc(69, 26, 'direction', ['door', 'eval', 'copies']).pc(42, 7, 'accueil', ['door', 'notif', 'lights']);
    if (npc) {
      b.cam(16, 10, 0).cam(60, 10, 180).cam(60, 24, 180);
      addNpc(b, {
        kind: 'vigile',
        name: 'Roger',
        x: 30,
        y: 10,
        route: [
          [30, 10, 1],
          [45, 10, 1],
          [45, 23, 1],
          [30, 23, 1]
        ]
      });
      addNpc(b, {
        kind: 'vigile',
        name: 'Gilbert',
        x: 20,
        y: 10,
        route: [
          [20, 10, 1],
          [60, 10, 1]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'beaugosse',
        name: 'Kévin B.',
        x: 61,
        y: 12,
        route: [
          [61, 12, 3],
          [61, 21, 3]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'manager',
        name: 'Vasseur',
        x: 58,
        y: 23,
        route: [
          [58, 23, 3],
          [30, 23, 2]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'drh', name: 'Corinne', x: 69, y: 29, face: 270, sweep: 25 });
      addNpc(b, { kind: 'assistante', name: 'Nadine', x: 23, y: 20, face: 270, sweep: 40 });
      addNpc(b, {
        kind: 'employe',
        name: 'Brigitte',
        x: 11,
        y: 14,
        route: [
          [11, 14, 6],
          [12, 15, 4]
        ],
        mode: 'back',
        cafe: true
      });
      addNpc(b, { kind: 'employe', name: 'Patrick', x: 5, y: 5, face: 90, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Sophie', x: 43, y: 5, face: 90, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Thierry', x: 51, y: 28, face: 270, sweep: 30, smoke: true });
      addNpc(b, { kind: 'employe', name: 'Karim', x: 13, y: 28, face: 270, sweep: 30 });
    }
    return b;
  }
});

/* ---------- 4. Petit plateau avec terrasse : bureau, salon, terrasse en triangle ---------- */
plans.push({
  slug: 'petit-plateau',
  title: 'Petit plateau avec terrasse',
  build(npc) {
    const b = new Builder(
      'livre-petit-plateau' + (npc ? '-avec' : '-sans'),
      'Petit plateau avec terrasse',
      38,
      24,
      1,
      ['Plateau']
    );
    b.fill(1, 1, 36, 22, '.').box(1, 1, 36, 22);
    b.zone(1, 1, 36, 22, 'carpet_beige');
    /* bureau de gauche avec sa grande table */
    b.room(1, 1, 20, 11, { mat: 'wood', doors: [[20, 7, 'g']] });
    b.block(6, 4, 14, 5, 'M')
      .set(5, 4, 'u')
      .set(15, 4, 'u')
      .set(5, 5, 'u')
      .set(15, 5, 'u')
      .set(3, 9, 'p')
      .set(18, 9, 'a')
      .set(18, 8, 'a');
    b.block(3, 2, 4, 2, 'd').set(3, 2, 'T').block(16, 2, 18, 2, 'd');
    /* terrasse en triangle, en haut à droite */
    for (let k = 0; k <= 9; k++) b.set(22 + k, 2 + k, 'G');
    b.fill(23, 2, 35, 2, '.');
    for (let y = 2; y <= 11; y++) b.zone(23 + (y - 2), y, 35, y, 'grass');
    b.set(26, 2, 'p').set(34, 3, 'p').set(34, 8, 'p').set(31, 5, 'u').set(33, 5, 'u').set(32, 7, 'u');
    b.set(26, 6, 'g');
    /* petit salon en bas à gauche */
    b.room(1, 11, 15, 22, { mat: 'carpet_orange', doors: [[15, 17, 'g']] });
    b.block(3, 14, 5, 14, 'F')
      .block(9, 14, 11, 14, 'F')
      .set(7, 17, 'u')
      .set(8, 17, 'u')
      .set(6, 19, 'p')
      .set(12, 19, 'w');
    /* bureaux à droite */
    b.room(22, 12, 36, 22, { mat: 'carpet_grey', doors: [[22, 16, 'g']] });
    b.block(25, 15, 26, 16, 'd')
      .block(30, 15, 31, 16, 'd')
      .block(25, 19, 26, 20, 'd')
      .set(25, 15, 'T')
      .set(34, 14, 'a')
      .set(34, 15, 'a')
      .set(34, 20, 'p');
    b.set(36, 17, 'X').set(36, 18, 'X');
    b.spawns([
      [30, 4],
      [31, 4],
      [32, 4],
      [33, 4]
    ]);
    b.poi('cafe', 12, 18, 'Coin café')
      .poi('smoke', 34, 4, 'Terrasse')
      .poi('print', 18, 9, 'Imprimante')
      .poi('meeting', 10, 6, 'Salle de réunion');
    b.obj('switch', 17, 13);
    b.pc(3, 2, 'accueil', ['door', 'notif', 'lights']).pc(25, 15, 'bureau', [
      'door',
      'reu',
      'cafe',
      'print',
      'eval'
    ]);
    if (npc) {
      b.cam(17, 13, 90, 35, 8);
      addNpc(b, {
        kind: 'vigile',
        name: 'Roger',
        x: 17,
        y: 14,
        route: [
          [17, 14, 1],
          [21, 13, 1],
          [19, 21, 1]
        ]
      });
      addNpc(b, {
        kind: 'manager',
        name: 'Vasseur',
        x: 10,
        y: 8,
        route: [
          [10, 8, 3],
          [4, 20, 3]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'drh', name: 'Corinne', x: 31, y: 19, face: 180, sweep: 25 });
      addNpc(b, {
        kind: 'employe',
        name: 'Brigitte',
        x: 12,
        y: 17,
        route: [
          [12, 17, 6],
          [13, 18, 4]
        ],
        mode: 'back',
        cafe: true
      });
      addNpc(b, { kind: 'employe', name: 'Patrick', x: 27, y: 17, face: 270, sweep: 30, smoke: true });
    }
    return b;
  }
});

/* ---------- 5. Siège sur deux étages : rez-de-chaussée avec accueil, étage direction avec terrasse, escalier central ---------- */
plans.push({
  slug: 'siege-deux-etages',
  title: 'Siège sur deux étages',
  build(npc) {
    const b = new Builder(
      'livre-siege-deux-etages' + (npc ? '-avec' : '-sans'),
      'Siège sur deux étages',
      58,
      36,
      2,
      ['RDC', 'R+1']
    );
    for (const f of [0, 1]) {
      b.at(f).fill(1, 1, 56, 34, '.').box(1, 1, 56, 34);
      b.zone(1, 1, 56, 34, 'carpet_grey');
      /* noyau d'escalier au centre */
      b.room(23, 12, 33, 22, {
        mat: 'concrete',
        doors: [
          [28, 22, 'g'],
          [23, 17, 'g']
        ]
      });
      b.set(f ? 28 : 28, 14, f ? 'N' : 'U')
        .set(25, 14, 'T')
        .set(31, 14, 'a')
        .set(32, 14, 'a')
        .set(25, 20, 'p')
        .set(31, 20, 'x');
      b.zone(22, 2, 35, 10, 'marble').zone(22, 24, 35, 33, 'marble');
    }
    /* rez-de-chaussée */
    b.at(0);
    b.zone(2, 2, 20, 23, 'carpet_teal');
    b.vline(21, 2, 23, 'G').set(21, 8, 'g').set(21, 16, 'g');
    for (const x of [4, 10, 16])
      b.block(x, 5, x + 1, 6, 'd')
        .block(x, 12, x + 1, 13, 'd')
        .block(x, 19, x + 1, 20, 'd');
    b.set(4, 5, 'T').set(2, 3, 'p').set(20, 3, 'p').set(2, 22, 'p').set(20, 22, 'a').set(19, 22, 'a');
    b.room(1, 24, 21, 34, {
      mat: 'carpet_orange',
      doors: [
        [21, 29, 'g'],
        [10, 24, 'g']
      ]
    });
    b.block(6, 28, 15, 29, 'M')
      .set(4, 28, 'u')
      .set(17, 28, 'u')
      .set(4, 30, 'u')
      .set(17, 30, 'u')
      .set(2, 32, 'p');
    b.room(36, 1, 56, 11, { mat: 'lino', doors: [[36, 6, 'g']] });
    b.hline(2, 38, 42, 'x')
      .set(43, 2, 'm')
      .set(44, 2, 'w')
      .block(40, 7, 44, 7, 'M')
      .set(39, 7, 'u')
      .set(45, 7, 'u')
      .set(50, 8, 'F')
      .set(51, 8, 'F')
      .set(55, 9, 'p');
    b.room(36, 11, 56, 22, { wall: 'G', mat: 'carpet_green', doors: [[36, 16, 'g']] });
    b.block(41, 15, 51, 17, 'M').set(40, 14, 'u').set(52, 14, 'u').set(40, 18, 'u').set(52, 18, 'u');
    b.room(36, 22, 56, 34, { mat: 'server', doors: [[36, 28, '1']] });
    b.block(39, 25, 47, 25, 'r')
      .block(39, 31, 47, 31, 'r')
      .set(52, 28, 'T')
      .set(54, 24, 'a')
      .set(54, 32, 'a');
    b.block(25, 28, 30, 28, 'd')
      .set(27, 28, 'T')
      .set(23, 26, 'p')
      .set(34, 26, 'p')
      .block(23, 31, 24, 31, 'F')
      .block(32, 31, 33, 31, 'F')
      .set(28, 31, 'w');
    b.set(28, 34, 'X').set(29, 34, 'X');
    b.poi('cafe', 46, 5, 'Cafétéria')
      .poi('smoke', 35, 9, 'Coin fumeur')
      .poi('print', 31, 19, 'Imprimante')
      .poi('meeting', 46, 19, 'Salle de réunion');
    b.obj('switch', 22, 10);
    b.pc(25, 14, 'serveur', ['door', 'cam', 'print', 'disco'])
      .pc(27, 28, 'accueil', ['door', 'notif', 'lights'])
      .pc(4, 5, 'plateau', ['door', 'reu', 'cafe'])
      .pc(52, 28, 'informatique', ['door', 'cam', 'print']);
    /* étage */
    b.at(1);
    b.room(1, 1, 21, 12, { wall: 'G', mat: 'deck', doors: [[21, 7, 'g']] });
    b.block(8, 5, 12, 6, 'M')
      .set(7, 5, 'u')
      .set(13, 5, 'u')
      .set(7, 6, 'u')
      .set(13, 6, 'u')
      .set(2, 2, 'p')
      .set(20, 2, 'p')
      .set(2, 11, 'p')
      .set(20, 11, 'p');
    b.block(3, 9, 5, 9, 'F').block(16, 9, 18, 9, 'F').set(10, 10, 'w');
    b.zone(2, 14, 20, 33, 'carpet_green');
    b.vline(21, 13, 33, 'G').set(21, 16, 'g').set(21, 30, 'g');
    for (const x of [4, 10, 16])
      b.block(x, 17, x + 1, 18, 'd')
        .block(x, 24, x + 1, 25, 'd')
        .block(x, 30, x + 1, 31, 'd');
    b.set(4, 17, 'T').set(2, 15, 'p').set(20, 15, 'a').set(19, 15, 'a').set(2, 32, 'p');
    b.room(36, 1, 56, 11, { mat: 'wood', doors: [[36, 6, '3']] });
    b.block(44, 4, 48, 4, 'd')
      .set(46, 3, 'T')
      .set(54, 3, 'S')
      .set(54, 9, 'V')
      .set(39, 9, 'F')
      .set(40, 9, 'F')
      .set(38, 2, 'p')
      .set(55, 6, 'p');
    b.room(36, 11, 56, 22, { wall: 'G', mat: 'carpet_purple', doors: [[36, 16, 'g']] });
    b.block(41, 15, 51, 17, 'M')
      .set(40, 14, 'u')
      .set(52, 14, 'u')
      .set(40, 18, 'u')
      .set(52, 18, 'u')
      .set(54, 20, 'V');
    b.room(36, 22, 56, 34, { mat: 'carpet_yellow', doors: [[36, 28, 'g']] });
    b.block(40, 26, 44, 26, 'F')
      .block(48, 26, 52, 26, 'F')
      .set(46, 29, 'u')
      .set(48, 29, 'u')
      .set(44, 29, 'u')
      .set(55, 25, 'x')
      .set(55, 26, 'm')
      .set(55, 27, 'w')
      .set(38, 32, 'p')
      .set(54, 32, 'p');
    b.block(25, 28, 30, 28, 'M').set(24, 28, 'u').set(31, 28, 'u').set(23, 26, 'p').set(34, 26, 'p');
    b.spawns([
      [4, 4],
      [5, 4],
      [4, 5],
      [5, 5]
    ]);
    b.poi('cafe', 46, 29, 'Salon')
      .poi('smoke', 18, 10, 'Terrasse')
      .poi('meeting', 46, 19, 'Salle de réunion');
    b.obj('switch', 22, 10);
    b.pc(46, 3, 'direction', ['door', 'eval', 'copies'])
      .pc(25, 14, 'étage', ['door', 'reu', 'lights'])
      .pc(4, 17, 'plateau', ['door', 'notif', 'cafe']);
    b.linkStairs();
    syncObjects(b.m);
    const vents = b.m.objects.filter(o => o.type === 'vent');
    if (vents.length === 2) {
      vents[0].props = { ...vents[0].props, to: vents[1].id };
      vents[1].props = { ...vents[1].props, to: vents[0].id };
    }
    if (npc) {
      b.at(0).cam(28, 25, 90, 40, 8).cam(3, 2, 0, 40, 9);
      addNpc(b, {
        kind: 'vigile',
        name: 'Roger',
        x: 22,
        y: 10,
        route: [
          [22, 10, 1],
          [35, 10, 1],
          [35, 24, 1],
          [22, 24, 1]
        ]
      });
      addNpc(b, {
        kind: 'vigile',
        name: 'Gilbert',
        x: 3,
        y: 9,
        route: [
          [3, 9, 1],
          [19, 9, 1]
        ],
        mode: 'back'
      });
      addNpc(b, {
        kind: 'beaugosse',
        name: 'Kévin B.',
        x: 24,
        y: 26,
        route: [
          [24, 26, 3],
          [33, 27, 3]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'assistante', name: 'Nadine', x: 28, y: 30, face: 90, sweep: 40 });
      addNpc(b, {
        kind: 'employe',
        name: 'Brigitte',
        x: 41,
        y: 5,
        route: [
          [41, 5, 6],
          [43, 9, 4]
        ],
        mode: 'back',
        cafe: true
      });
      addNpc(b, { kind: 'employe', name: 'Patrick', x: 5, y: 8, face: 270, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Sophie', x: 17, y: 21, face: 90, sweep: 30, smoke: true });
      addNpc(b, { kind: 'employe', name: 'Karim', x: 46, y: 20, face: 270, sweep: 30 });
      b.at(1).cam(22, 2, 0, 40, 9);
      addNpc(b, {
        kind: 'vigile',
        name: 'Michel',
        x: 22,
        y: 3,
        route: [
          [22, 3, 1],
          [35, 3, 1],
          [35, 23, 1],
          [22, 23, 1]
        ]
      });
      addNpc(b, {
        kind: 'manager',
        name: 'Vasseur',
        x: 5,
        y: 20,
        route: [
          [5, 20, 2],
          [19, 27, 3]
        ],
        mode: 'back'
      });
      addNpc(b, { kind: 'drh', name: 'Corinne', x: 14, y: 20, face: 90, sweep: 25 });
      addNpc(b, { kind: 'dg', name: 'Le DG', x: 46, y: 6, face: 90, sweep: 30 });
      addNpc(b, { kind: 'employe', name: 'Thierry', x: 12, y: 8, face: 90, sweep: 30, calm: true });
    }
    return b;
  }
});

/* ---------- sortie ---------- */
function finish(b: Builder): MapDef {
  const m = b.m;
  syncObjects(m);
  m.updated = 0;
  return m;
}
/** Un PNJ ou une caméra voit-il un départ depuis son poste ou un point de sa ronde ? (portée et ligne de vue, sans compter le cône) */
function seesStart(m: MapDef): string[] {
  const blocks = new Set('# cr1234 GMwaFu'.split('').filter(c => '# cr1234'.includes(c)));
  const clear = (f: number, x0: number, y0: number, x1: number, y1: number) => {
    const d = Math.hypot(x1 - x0, y1 - y0),
      n = Math.ceil(d / 0.25);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n;
      if (blocks.has(m.floors[f].rows[Math.floor(y)]?.[Math.floor(x)] ?? ' ')) return false;
    }
    return true;
  };
  const out: string[] = [];
  const spawns = m.objects.filter(o => o.type === 'spawn');
  const watchers: { name: string; f: number; pts: [number, number][]; range: number }[] = m.npcs.map(n => ({
    name: n.name,
    f: n.f,
    pts: [[n.x, n.y] as [number, number], ...n.route.map(p => [p.x, p.y] as [number, number])],
    range: n.range
  }));
  for (const c of m.objects.filter(o => o.type === 'camera'))
    watchers.push({
      name: 'caméra ' + c.x + ',' + c.y,
      f: c.f,
      pts: [[c.x + 0.5, c.y + 0.5]],
      range: Number(c.props?.range) || 8
    });
  for (const w of watchers)
    for (const sp of spawns)
      if (sp.f === w.f)
        for (const [x, y] of w.pts)
          if (
            Math.hypot(x - sp.x - 0.5, y - sp.y - 0.5) <= w.range + 1 &&
            clear(w.f, x, y, sp.x + 0.5, sp.y + 0.5)
          ) {
            out.push(
              w.name +
                ' voit le départ ' +
                sp.x +
                ',' +
                sp.y +
                ' depuis ' +
                Math.round(x) +
                ',' +
                Math.round(y)
            );
            break;
          }
  return out;
}
function report(m: MapDef) {
  const r = checkAll(m);
  const bad = m.npcs.flatMap(n => {
    const a = analyzeRoute(m, n);
    return a.bad.length || a.badStart
      ? [n.name + ' : ' + a.bad.join(',') + (a.badStart ? ' départ' : '')]
      : [];
  });
  const sees = seesStart(m);
  if (sees.length) console.log('  ATTENTION', m.name, sees.join(' ; '));
  console.log(
    m.name,
    m.id,
    r.issues
      .map(i => (i.level === 'error' ? 'ERREUR ' : 'avert. ') + i.text + ' ' + i.at?.join(','))
      .join(' | ') || 'ok',
    bad.join(' ; ')
  );
  return r;
}
const only = process.argv[2];
mkdirSync('src/maps', { recursive: true });
for (const p of plans) {
  if (only && p.slug !== only) continue;
  for (const npc of [false, true]) {
    const b = p.build(npc);
    const m = finish(b);
    m.name = p.title + (npc ? ' · avec PNJ' : ' · sans PNJ');
    report(m);
    writeFileSync('src/maps/' + p.slug + (npc ? '-avec-pnj' : '-sans-pnj') + '.json', mapToJson(m) + '\n');
    if (only) console.log(m.floors.map(f => f.rows.join('\n')).join('\n\n'));
  }
}
