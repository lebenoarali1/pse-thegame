/** Fichier : Carte du niveau « pot de départ de Sam » (étage 14) : 60 x 40 cases, générée par le code (pur, sans dépendance au moteur) */
/* Légende : '#' mur, '.' sol, ' ' vide, 'B' bar ou buffet, 'P' table de beer pong, 'o' table haute, 'b' canapé, 'p' plante,
   'd' bureau, 'x' frigo, 'm' machine à café, 'W' cabine de WC, 'k' garde-corps de la terrasse, 'g' porte vitrée ouverte,
   'e' porte de l'étage 15 verrouillée, 'E' la même, déverrouillée */
export const PW = 60;
export const PH = 40;
export type Grid = string[][];

/** Style de sol d'une zone : [x0, y0, x1, y1, style]. La dernière zone qui contient la case l'emporte */
export type Zone = [number, number, number, number, string];
export const PARTY_ZONES: Zone[] = [
  [0, 0, 59, 39, 'wood'],
  [14, 8, 27, 17, 'dance'],
  [1, 22, 18, 38, 'pongfloor'],
  [20, 22, 28, 29, 'tile'],
  [30, 22, 38, 29, 'lino'],
  [20, 31, 38, 38, 'carpet'],
  [40, 1, 58, 38, 'deck'],
  [41, 3, 52, 14, 'grass'],
  [41, 26, 52, 37, 'grass']
];

/** Lieux importants (coordonnées en cases, centre = +0.5) */
export const SPOTS = {
  /** Positions de départ des quatre héros */
  start: [
    [3.5, 11.5],
    [3.5, 12.5],
    [4.5, 11.5],
    [4.5, 12.5]
  ] as [number, number][],
  /** Descente d'escalier : les invités qui partent s'y rendent */
  stairs: [0.5, 11.5] as [number, number],
  bar: [8.5, 5.5] as [number, number],
  /** Toilettes : le héros s'y rend pour vomir et décuver */
  wc: [24.5, 25.5] as [number, number],
  /** Table de beer pong : centre de la table et place du joueur */
  pong: { table: [9.5, 30] as [number, number], stand: [9.5, 27.5] as [number, number] },
  /** Point de rassemblement sur la terrasse */
  gather: [47.5, 20.5] as [number, number],
  /** Coin fumeur de Nico */
  smoke: [55.5, 34.5] as [number, number],
  /** Porte de l'étage 15 : case de la porte et point d'approche */
  exit: { x: 55, y: 5, approach: [55.5, 6.5] as [number, number] }
};

function blank(): Grid {
  return Array.from({ length: PH }, () => new Array<string>(PW).fill(' '));
}
function fill(g: Grid, x0: number, y0: number, x1: number, y1: number, c: string) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c;
}
function set(g: Grid, cells: [number, number][], c: string) {
  for (const [x, y] of cells) g[y][x] = c;
}

/** Construit la carte d'un étage : trois étages sont fournis au moteur, seul le premier sert (les autres sont vides) */
export function buildPartyMap(): Grid {
  const g = blank();
  /* sol et enceinte */
  fill(g, 0, 0, PW - 1, PH - 1, '#');
  fill(g, 1, 1, PW - 2, PH - 2, '.');
  /* terrasse : garde-corps bas au lieu du mur */
  fill(g, 40, 0, PW - 1, 0, 'k');
  fill(g, 40, PH - 1, PW - 1, PH - 1, 'k');
  fill(g, PW - 1, 0, PW - 1, PH - 1, 'k');
  /* cloison salle / terrasse (x = 39) */
  fill(g, 39, 0, 39, PH - 1, '#');
  set(
    g,
    [
      [39, 9],
      [39, 10],
      [39, 11],
      [39, 26]
    ],
    'g'
  );
  /* le mur du bas de la salle (y = 21) et les cloisons du sud */
  fill(g, 0, 21, 39, 21, '#');
  fill(g, 19, 21, 19, PH - 1, '#');
  fill(g, 29, 21, 29, PH - 1, '#');
  fill(g, 19, 30, 39, 30, '#');
  fill(g, 34, 31, 34, 38, '#');
  /* ouvertures */
  set(
    g,
    [
      [9, 21],
      [10, 21],
      [24, 21],
      [34, 21],
      [19, 26],
      [19, 35],
      [24, 30],
      [29, 26],
      [29, 35],
      [31, 30],
      [36, 30]
    ],
    '.'
  );
  /* escalier : sortie des invités qui partent */
  g[11][0] = 'g';
  /* bloc technique de la terrasse et porte de l'étage 15 */
  fill(g, 52, 0, 58, 5, '#');
  g[SPOTS.exit.y][SPOTS.exit.x] = 'e';
  /* salle : bar, buffet, tables hautes, canapés, plantes */
  fill(g, 3, 3, 13, 3, 'B');
  fill(g, 26, 3, 34, 3, 'B');
  set(
    g,
    [
      [7, 10],
      [7, 14],
      [32, 10],
      [32, 14],
      [20, 5],
      [24, 5],
      [10, 17],
      [30, 18],
      [18, 19],
      [22, 19]
    ],
    'o'
  );
  set(
    g,
    [
      [3, 19],
      [4, 19],
      [5, 19],
      [34, 19],
      [35, 19],
      [36, 19],
      [2, 6],
      [2, 7]
    ],
    'b'
  );
  set(
    g,
    [
      [1, 1],
      [38, 1],
      [1, 20],
      [38, 20],
      [14, 1],
      [25, 1],
      [12, 20],
      [27, 20]
    ],
    'p'
  );
  /* salle de beer pong : la table et quelques canapés pour le public */
  fill(g, 8, 29, 10, 30, 'P');
  set(
    g,
    [
      [2, 24],
      [3, 24],
      [2, 34],
      [3, 34],
      [15, 24],
      [16, 24],
      [15, 36],
      [16, 36]
    ],
    'b'
  );
  set(
    g,
    [
      [14, 31],
      [5, 31],
      [13, 27]
    ],
    'o'
  );
  /* toilettes : cabines contre le mur est et le mur nord */
  set(
    g,
    [
      [28, 23],
      [28, 25],
      [28, 27],
      [21, 22],
      [22, 22],
      [26, 22]
    ],
    'W'
  );
  /* cuisine */
  fill(g, 30, 22, 33, 22, 'B');
  set(
    g,
    [
      [37, 22],
      [38, 22]
    ],
    'x'
  );
  g[22][35] = 'm';
  /* salle de repos et bureaux */
  fill(g, 23, 33, 25, 35, 'd');
  set(
    g,
    [
      [31, 33],
      [32, 33],
      [31, 36],
      [36, 33],
      [37, 33],
      [37, 36]
    ],
    'd'
  );
  /* terrasse : jardinières, tables hautes, bancs du coin fumeur */
  for (let y = 16; y <= 24; y += 2) g[y][41] = 'p';
  for (let x = 41; x <= 52; x += 3) {
    g[2][x] = 'p';
    g[15][x] = 'p';
    g[25][x] = 'p';
    g[38][x] = 'p';
  }
  set(
    g,
    [
      [45, 18],
      [50, 18],
      [45, 23],
      [50, 23],
      [45, 30],
      [50, 30]
    ],
    'o'
  );
  set(
    g,
    [
      [55, 36],
      [56, 36],
      [57, 36],
      [57, 33],
      [57, 32]
    ],
    'b'
  );
  set(
    g,
    [
      [57, 8],
      [57, 12],
      [57, 16],
      [57, 20]
    ],
    'p'
  );
  return g;
}

/** Cases franchissables à pied */
const SOLIDS = new Set(['#', ' ', 'B', 'P', 'o', 'b', 'p', 'd', 'x', 'm', 'W', 'k', 'e']);
export const isWalkable = (c: string) => !SOLIDS.has(c);

/** Cases accessibles depuis un point, sans diagonales (sert à vérifier que toutes les salles sont reliées) */
export function reach(g: Grid, sx: number, sy: number): Set<number> {
  const seen = new Set<number>(),
    q: [number, number][] = [[Math.floor(sx), Math.floor(sy)]];
  seen.add(q[0][1] * PW + q[0][0]);
  while (q.length) {
    const [x, y] = q.pop() as [number, number];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const a = x + dx,
        b = y + dy;
      if (a < 0 || b < 0 || a >= PW || b >= PH) continue;
      const k = b * PW + a;
      if (seen.has(k) || !isWalkable(g[b][a])) continue;
      seen.add(k);
      q.push([a, b]);
    }
  }
  return seen;
}
