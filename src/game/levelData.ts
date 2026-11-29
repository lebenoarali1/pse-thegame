/** Fichier : Données du niveau : cartes des 3 étages, zones, escaliers, conduits, portes, interrupteurs et fonctions de lecture de la carte */
import demo from '../levels/demo.json';
import { CMAP, H, PARTY, W, wcell } from './utils';
import { buildLevel } from './customLevel';
import { CARPET_COL } from './maps';
import { PARTY_ZONES, buildPartyMap } from './party/layout';
import type { Character } from './types';
/* Données de niveau : zones, passages, fumoirs */
/** Niveau tiré de la carte de l'éditeur que l'on joue (sinon rien) */
export const CL = CMAP ? buildLevel(CMAP) : null;
/** Cartes des étages, lues dans le niveau de démo (src/levels/demo.json) ; l'éditeur peut les remplacer */
export const MAP: string[][][] = CL
  ? CL.rows
  : PARTY
    ? [buildPartyMap(), ...[1, 2].map(() => Array.from({ length: H }, () => new Array<string>(W).fill(' ')))]
    : demo.floors.map(f => f.map(r => r.split('')));
/** Cases infranchissables (les cases B, P, o, W, k, e n'existent que dans le niveau du pot de départ) */
export const SOLID = new Set([
  '#',
  ' ',
  'c',
  'r',
  'd',
  'p',
  'm',
  'b',
  'T',
  'S',
  'x',
  'B',
  'P',
  'o',
  'W',
  'k',
  'e',
  'G',
  'M',
  'w',
  'a',
  'F',
  'u'
]);
export const TALL = new Set(['#', 'c', 'r']);
export const ch = (f: number, x: number, y: number) =>
  x < 0 || y < 0 || x >= W || y >= H ? ' ' : MAP[f][y][x];
/** Caractère de la carte pour une case de la vue (carte tournée) */
export const vch = (f: number, i: number, j: number) => {
  const [x, y] = wcell(i, j);
  return ch(f, x, y);
};
export const isPC = (f: number, x: number, y: number) => {
  const c = ch(f, x, y);
  return c === 'T' || (!CL && c === 'd' && x % 3 === 0);
};
/** Portes : 1 bleue (portillon), 2 rouge (escalier), 3 direction (gaine), 4 porte sécurisée du serveur (digicode) */
export const isDoor = (c: string) => c === '1' || c === '2' || c === '3' || c === '4';
/** Zones de sol de la démo, par étage (matière) */
export const DEMO_ZONES: [number, number, number, number, string][][] = [
  [
    [6, 1, 16, 12, 'marble'],
    [1, 1, 4, 12, 'lino'],
    [18, 1, 22, 12, 'concrete']
  ],
  [
    [1, 1, 5, 5, 'server'],
    [1, 11, 4, 12, 'lino'],
    [19, 1, 22, 5, 'lino'],
    [19, 7, 22, 8, 'marble'],
    [19, 10, 22, 12, 'wood']
  ],
  [
    [1, 7, 22, 8, 'corridor'],
    [15, 1, 22, 5, 'wood'],
    [1, 10, 8, 12, 'marble'],
    [10, 10, 13, 12, 'lino']
  ]
];
export const ZN: [number, number, number, number, string][][] = CL
  ? CL.zones
  : PARTY
    ? [PARTY_ZONES, [], []]
    : DEMO_ZONES;
export const STY: Record<string, string[]> = {
  ...CARPET_COL,
  dance: ['#3b2a5a', '#35264f'],
  pongfloor: ['#6a4a3a', '#634434'],
  tile: ['#bcd3da', '#b3cbd3'],
  grass: ['#4f8f4a', '#478843'],
  deck: ['#a07a52', '#98724a'],
  marble: ['#d5d0c4', '#c9c3b5'],
  lino: ['#a9bca8', '#a0b39f'],
  server: ['#2d4659', '#273d4e'],
  wood: ['#a56f3f', '#98653a'],
  corridor: ['#65769f', '#5e6f98'],
  concrete: ['#7e848d', '#787e87']
};
/** Renvoie le type de zone (moquette, bois, serveur) d'une case */
export function zoneOf(f: number, x: number, y: number) {
  let z: string = CL ? 'carpet' : f === 0 ? 'marble' : 'carpet';
  for (const r of ZN[f]) if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) z = r[4];
  return z;
}

/** Gaines, escaliers, fumoirs et cafétérias de la démo (les passages du pot de départ sont des cases de sa carte) */
export const DEMO_VENTS = [
  { f: 2, x: 16, y: 8, to: { f: 2, x: 16, y: 2 } },
  { f: 2, x: 16, y: 2, to: { f: 2, x: 16, y: 8 } }
];
export const DEMO_STAIRS = [
  { f: 0, x: 19, y: 1, to: { f: 1, x: 20.5, y: 8.5 } },
  { f: 1, x: 20, y: 7, to: { f: 0, x: 19.5, y: 2.5 } },
  { f: 1, x: 22, y: 7, to: { f: 2, x: 3.5, y: 11.5 } },
  { f: 2, x: 2, y: 11, to: { f: 1, x: 21.5, y: 8.5 } }
];
export const DEMO_SMK = [{ x: 8.5, y: 2.5 }, null, null];
export const DEMO_CAFE = [null, { x: 20.5, y: 2.5 }, null];
export const VENTS = CL ? CL.vents : PARTY ? [] : DEMO_VENTS;
export const STAIRS = CL ? CL.stairs : PARTY ? [] : DEMO_STAIRS;
export const SMK = CL ? CL.smk : PARTY ? [null, null, null] : DEMO_SMK;
export const CAFE = CL ? CL.cafe : PARTY ? [null, null, null] : DEMO_CAFE;
