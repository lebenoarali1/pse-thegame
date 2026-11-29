/** Génère la carte livrée « Démo bis : La Liste » (trois étages, une mission) dans src/maps. Usage : npx vite-node scripts/gen-demo-bis.ts [voir] */
import { writeFileSync } from 'node:fs';
import { mapToJson, type MapDef } from '../src/game/maps';
import { link, partnerOf, syncObjects } from '../src/game/mapObjects';
import { Builder, addNpc, report } from './maps-lib';

const b = new Builder('scenario-demo-bis', 'Démo bis : La Liste', 40, 26, 3, [
  'RDC · Accueil',
  'R+1 · Ressources humaines',
  'R+2 · Direction'
]);

/* ---------- ossature commune : trois pièces en haut, un couloir, trois pièces en bas ---------- */
for (const f of [0, 1, 2]) {
  b.at(f).fill(1, 1, 38, 24, '.').box(1, 1, 38, 24);
  b.hline(9, 1, 38, '#').hline(14, 1, 38, '#');
  for (const x of [14, 26]) b.vline(x, 1, 9, '#').vline(x, 14, 24, '#');
}
const plant = (...c: [number, number][]) => c.forEach(([x, y]) => b.set(x, y, 'p'));

/* ---------- RDC : accueil, cafétéria, quai de livraison (la sortie) ---------- */
b.at(0);
b.zone(2, 2, 13, 8, 'lino').zone(15, 2, 25, 8, 'carpet').zone(27, 2, 37, 8, 'concrete');
b.zone(2, 10, 37, 13, 'marble').zone(2, 15, 13, 23, 'marble');
b.zone(15, 15, 25, 23, 'concrete').zone(27, 15, 37, 23, 'deck');
b.set(14, 5, 'g').set(7, 9, 'g').set(19, 9, 'g').set(31, 9, '1');
b.set(7, 14, '1').set(19, 14, 'g').set(31, 14, 'g');
b.set(20, 11, 'U');
/* cafétéria */
b.set(3, 2, 'm').set(4, 2, 'm').set(12, 2, 'w');
b.block(5, 5, 6, 5, 'o').block(9, 5, 10, 5, 'o').block(5, 7, 6, 7, 'o').block(9, 7, 10, 7, 'o');
plant([2, 8], [13, 8]);
b.poi('cafe', 8, 3, 'Cafétéria');
b.item(12, 7, 'Clé USB du stagiaire', '💾', false, '', 'Oubliée à la cafétéria, avec tout le réseau dessus');
/* open space compta */
b.block(17, 3, 18, 3, 'd').block(22, 3, 23, 3, 'd').block(17, 6, 18, 6, 'd').block(22, 6, 23, 6, 'd');
b.set(17, 3, 'T').set(24, 8, 'a').set(25, 8, 'a');
plant([15, 2], [25, 2]);
/* quai de livraison */
b.block(28, 2, 30, 3, 'a').block(33, 6, 35, 7, 'a').set(36, 3, 'X').set(37, 3, 'X');
/* accueil : départ des héros */
b.block(7, 17, 11, 17, 'B').set(12, 17, 'T').block(3, 16, 5, 16, 'F');
plant([2, 15], [13, 15], [2, 23]);
b.spawns([
  [3, 21],
  [4, 21],
  [3, 22],
  [4, 22]
]);
/* local technique, gaine vers le premier étage */
b.block(16, 22, 20, 22, 'r').set(24, 18, 'T').set(24, 16, 'a').set(25, 16, 'a').set(24, 22, 'V');
b.obj('switch', 15, 16);
/* terrasse */
b.block(29, 17, 30, 17, 'o').block(34, 20, 35, 20, 'o').set(28, 22, 'F').set(29, 22, 'F');
plant([27, 15], [37, 15], [37, 23]);
b.poi('smoke', 35, 17, 'Terrasse fumeurs');
b.pc(12, 17, 'accueil', ['door', 'notif', 'lights', 'cam']);
b.pc(17, 3, 'compta', ['door', 'notif']);
b.pc(24, 18, 'technique', ['door', 'lights', 'cam']);
b.cam(2, 10, 0, 35, 10);

/* ---------- R+1 : ressources humaines, bureau de la DRH, salle serveur ---------- */
b.at(1);
b.zone(2, 2, 13, 8, 'carpet_green').zone(15, 2, 25, 8, 'carpet_teal').zone(27, 2, 37, 8, 'carpet_purple');
b.zone(2, 10, 37, 13, 'carpet_grey').zone(2, 15, 13, 23, 'lino');
b.zone(15, 15, 25, 23, 'server').zone(27, 15, 37, 23, 'tile');
b.set(7, 9, 'g').set(19, 9, '1').set(31, 9, 'g').set(7, 14, 'g').set(19, 14, '4').set(31, 14, 'g');
b.set(20, 11, 'N').set(22, 11, 'U');
/* open space RH */
for (const x of [3, 7, 11]) b.block(x, 3, x + 1, 3, 'd').block(x, 6, x + 1, 6, 'd');
b.set(3, 3, 'T');
plant([2, 2], [13, 2], [13, 8]);
/* bureau de la DRH */
b.block(18, 3, 21, 3, 'd').set(18, 3, 'T').set(15, 2, 'a').set(16, 2, 'a').set(23, 7, 'F').set(24, 7, 'F');
plant([25, 2]);
b.item(
  22,
  3,
  'Badge de Corinne',
  '🪪',
  true,
  'jordan',
  'Sur le bureau de la DRH : Max passe inaperçu à cet étage'
);
/* salle du conseil */
b.block(30, 4, 34, 5, 'M').set(29, 4, 'u').set(35, 4, 'u');
plant([27, 2], [37, 2]);
b.poi('meeting', 32, 7, 'Salle du conseil');
/* coin café */
b.set(3, 15, 'm').set(4, 15, 'm').set(12, 15, 'w');
b.block(4, 19, 5, 19, 'o').block(10, 19, 11, 19, 'o').block(3, 22, 5, 22, 'F');
plant([2, 23], [13, 23]);
b.poi('cafe', 7, 18, 'Coin café');
/* salle serveur */
b.block(16, 16, 18, 16, 'r').block(20, 16, 23, 16, 'r').block(16, 20, 18, 20, 'r').block(20, 20, 23, 20, 'r');
b.set(24, 18, 'T').set(24, 22, 'V').set(16, 22, 'V');
b.pc(24, 18, 'serveur RH', ['door', 'cam', 'dl']);
b.download(24, 18, 'liste_des_departs.xlsx', true, 'Salle serveur RH, derrière le digicode');
b.cam(25, 15, 135, 30, 9);
/* imprimante et archives */
b.block(28, 16, 32, 16, 'x')
  .block(34, 16, 36, 16, 'a')
  .block(35, 20, 36, 20, 'd')
  .set(28, 23, 'a')
  .set(29, 23, 'a');
plant([37, 15], [27, 23]);
b.poi('print', 30, 18, 'Imprimante');
b.obj('switch', 21, 10);
b.pc(3, 3, 'open space RH', ['door', 'notif', 'cafe']);
b.pc(18, 3, 'DRH', ['door', 'eval']);
b.cam(17, 10, 0, 35, 9);

/* ---------- R+2 : direction, secrétariat, bureau du DG ---------- */
b.at(2);
b.zone(2, 2, 13, 8, 'carpet_orange').zone(15, 2, 25, 8, 'wood').zone(27, 2, 37, 8, 'carpet_purple');
b.zone(2, 10, 37, 13, 'marble').zone(2, 15, 13, 23, 'carpet_grey');
b.zone(15, 15, 25, 23, 'wood').zone(27, 15, 37, 23, 'deck');
b.set(7, 9, 'g').set(19, 9, '3').set(31, 9, 'g').set(7, 14, 'g').set(19, 14, 'g').set(31, 14, 'g');
b.set(22, 11, 'N');
/* secrétariat de direction */
b.block(5, 3, 9, 3, 'd').set(7, 3, 'T').set(2, 2, 'a').set(3, 2, 'a').set(12, 2, 'a').set(13, 2, 'a');
plant([2, 8], [13, 8]);
/* bureau du DG, gaine vers le serveur RH */
b.block(18, 3, 21, 3, 'd').set(16, 3, 'V').set(24, 2, 'a').set(25, 2, 'a').set(23, 7, 'F').set(24, 7, 'F');
plant([15, 8], [25, 8]);
b.item(23, 4, 'Plan social', '📁', true, '', 'Dans le bureau du DG, porte fermée');
/* salle du comité de direction */
b.block(30, 4, 34, 5, 'M').set(29, 4, 'u').set(35, 4, 'u');
plant([27, 2], [37, 2]);
b.poi('meeting', 32, 7, 'Comité de direction');
/* bureaux, salon, terrasse */
b.block(4, 18, 5, 18, 'd').block(8, 18, 9, 18, 'd').block(4, 21, 5, 21, 'd').block(8, 21, 9, 21, 'd');
b.block(16, 17, 18, 17, 'F').block(22, 16, 25, 16, 'B').set(20, 21, 'u').set(22, 21, 'u');
b.block(29, 17, 30, 17, 'o').block(34, 20, 35, 20, 'o');
plant([27, 15], [37, 15], [37, 23], [2, 23]);
b.poi('smoke', 35, 17, 'Terrasse de la direction');
b.item(36, 22, 'Note de frais du DG', '📄', false, '', 'Sur la terrasse : un déjeuner à trois étoiles');
b.obj('switch', 21, 10);
b.pc(7, 3, 'secrétariat', ['door', 'reu', 'cam', 'lights', 'dl']);
b.download(7, 3, 'primes_direction.xlsx', false, 'Le secrétariat de direction');
b.cam(2, 10, 0, 35, 10);

/* ---------- gaines et escaliers ---------- */
b.linkStairs();
syncObjects(b.m);
const vent = (f: number, x: number, y: number) =>
  b.m.objects.find(o => o.type === 'vent' && o.f === f && o.x === x && o.y === y);
const pair = (a: ReturnType<typeof vent>, c: ReturnType<typeof vent>) => {
  if (!a || !c || partnerOf(b.m, a)) throw new Error('gaine introuvable ou déjà reliée');
  link(b.m, a, c);
};
pair(vent(0, 24, 22), vent(1, 24, 22));
pair(vent(1, 16, 22), vent(2, 16, 3));

/* ---------- personnages ---------- */
const round = (y1: number, y2: number): [number, number, number][] => [
  [3, y1, 1],
  [36, y1, 1],
  [36, y2, 1],
  [3, y2, 1]
];
b.at(0);
addNpc(b, { kind: 'vigile', name: 'Roger', x: 3, y: 12, route: round(12, 13) });
addNpc(b, {
  kind: 'vigile',
  name: 'Gilbert',
  x: 29,
  y: 5,
  route: [
    [29, 5, 2],
    [35, 5, 2]
  ],
  mode: 'back'
});
addNpc(b, { kind: 'employe', name: 'Patrick', x: 21, y: 5, face: 90, sweep: 30 });
addNpc(b, { kind: 'employe', name: 'Sophie', x: 31, y: 20, face: 0, sweep: 30, smoke: true });
addNpc(b, { kind: 'employe', name: 'Brigitte', x: 8, y: 4, face: 90, sweep: 25, cafe: true });
b.at(1);
addNpc(b, { kind: 'vigile', name: 'Michel', x: 3, y: 12, route: round(12, 13) });
addNpc(b, {
  kind: 'drh',
  name: 'Corinne',
  x: 17,
  y: 6,
  route: [
    [17, 6, 4],
    [23, 6, 4]
  ],
  mode: 'back'
});
addNpc(b, { kind: 'employe', name: 'Isabelle', x: 9, y: 4, face: 90, sweep: 30 });
addNpc(b, {
  kind: 'employe',
  name: 'Thierry',
  x: 6,
  y: 17,
  route: [
    [6, 17, 3],
    [10, 17, 3]
  ],
  mode: 'back',
  cafe: true
});
addNpc(b, { kind: 'employe', name: 'Karim', x: 31, y: 20, face: 270, sweep: 30, calm: true });
b.at(2);
addNpc(b, { kind: 'vigile', name: 'Hubert', x: 3, y: 12, route: round(12, 13) });
addNpc(b, {
  kind: 'assistante',
  name: 'Nadine',
  x: 4,
  y: 5,
  route: [
    [4, 5, 3],
    [11, 5, 3]
  ],
  mode: 'back',
  tech: true
});
addNpc(b, { kind: 'dg', name: 'Le DG', x: 20, y: 5, face: 90, sweep: 30, tech: true });
addNpc(b, {
  kind: 'manager',
  name: 'Vasseur',
  x: 29,
  y: 7,
  route: [
    [29, 7, 3],
    [35, 7, 3]
  ],
  mode: 'back'
});
addNpc(b, { kind: 'employe', name: 'Hélène', x: 6, y: 20, face: 0, sweep: 30, calm: true });

/* ---------- mission ---------- */
b.m.mission = {
  title: 'La Liste',
  briefing:
    'À 18h00, le DG envoie la liste des départs à toute l’entreprise. Vous avez douze minutes pour l’en empêcher.\n\n' +
    'Trois choses à récupérer : le badge de Corinne, la DRH, le fichier « liste_des_departs.xlsx » sur le serveur RH, et le dossier « Plan social » dans le bureau du DG. Puis tout le monde sort par le quai de livraison.\n\n' +
    'Max passe inaperçu aux deux premiers niveaux, Nadia ouvre les portes et pirate les ordinateurs, Kévin se faufile par les gaines, Djibril baratine et se déguise. À vous de choisir la route.\n\n' +
    'Trois bonus pour les ambitieux : la clé USB du stagiaire, les primes de la direction et la note de frais du DG.',
  outro:
    'La liste n’est jamais partie. À 18h01, le DG découvre un serveur vide, une DRH sans badge et un dossier évaporé. Lundi, le plan social s’appellera « réorganisation volontaire ».',
  limit: 720,
  msgs: [
    { t: 4, who: '', text: 'Le badge, la liste, le dossier, puis le quai de livraison' },
    {
      t: 60,
      who: 'nadege',
      text: 'Le serveur RH est derrière un digicode. Je peux aussi couper les caméras'
    },
    { t: 180, who: 'jordan', text: 'Au premier, personne ne me voit. Je m’occupe du badge' },
    { t: 300, who: 'kevin', text: 'Il y a des gaines du local technique jusqu’au bureau du DG' },
    { t: 420, who: '', text: 'Plus que cinq minutes avant l’envoi de la liste' },
    { t: 600, who: 'marc', text: 'Deux minutes. On ne traîne pas' }
  ]
};

/* ---------- sortie ---------- */
const m: MapDef = b.m;
syncObjects(m);
m.updated = 0;
report(m);
writeFileSync('src/maps/demo-bis.json', mapToJson(m) + '\n');
if (process.argv[2] === 'voir') console.log(m.floors.map(f => f.rows.join('\n')).join('\n\n'));
