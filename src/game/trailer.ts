/** Fichier : Vidéo 3 : mise en scène du faux gameplay sur 4 niveaux imaginaires (salle serveur, garage, toit terrasse, archives) avec le vrai moteur d'affichage */
import { ST } from './store';
import { cam, getC, newState, selC } from './state';
import { mkUI, buildActs } from './ui';
import { MAP, ZN, ch, zoneOf } from './levelData';
import { LIGHTS, buildFloor, rebuildFloors } from './renderFloors';
import { mk, put, rect, room, vline } from './mapHelpers';
import { say } from './messages';
import { BAR_CAT } from './texts';
import { H, ROT, W, iso } from './utils';
import { VW } from './renderLoop';
import type { Character, Enemy } from './types';

/** Vidéo 3 : faux gameplay sur des niveaux imaginaires (salle serveur, garage, toit terrasse, archives), rejoué sur le vrai moteur d'affichage */
export const SCENE_T = 3.5; /* durée d'une scène en secondes de vidéo (la vidéo est ralentie de moitié) */
export const SCENES = [
  {
    lvl: 'NIVEAU 4',
    name: 'SALLE SERVEUR',
    acts: [
      [1.4, '💻', 'Nadia pirate le serveur en 8 s'],
      [3.9, '🥤', 'Kévin distrait le garde avec un gobelet']
    ]
  },
  {
    lvl: 'NIVEAU 7',
    name: 'GARAGE',
    acts: [
      [1.4, '🧹', 'Max assomme le garde par derrière'],
      [4.2, '🛒', 'Le corps part dans le chariot']
    ]
  },
  {
    lvl: 'NIVEAU 9',
    name: 'TOIT TERRASSE',
    acts: [
      [1.2, '🕳️', 'Kévin file par la gaine'],
      [3.6, '🗣️', 'Djibril baratine le garde']
    ]
  },
  {
    lvl: 'NIVEAU 12',
    name: 'ARCHIVES',
    acts: [
      [1.2, '💡', 'Lumière coupée : on y voit à peine'],
      [3.6, '🔒', 'Porte rouge piratée en 8 s']
    ]
  }
] as const;
const REAL = 2; /* 1 / vitesse de la vidéo */

type Ent = Character | Enemy;
type KF = [number, number, number];
interface Scene {
  map: (b: string[][]) => void;
  zone: [number, number, number, number, string][];
  dark?: boolean;
  sel: string;
  cast: (() => Ent)[];
  track: KF[][];
  events: { t: number; fn: () => void }[];
  start: (g: Enemy[]) => void;
}

const saved = {
  map: [] as string[][],
  zn: [] as [number, number, number, number, string][],
  lights: [] as [number, number, string | null][]
};
let cur = -1,
  fired = new Set<number>(),
  guards: Enemy[] = [];

const park = () => {
  for (const e of ST.S.enemies) {
    e.f = 2;
    e.ko = false;
    e.hidden = false;
    e.route = [];
    e.state = 'patrol';
    e.talk = 0;
    e.det = 0;
    e.sayT = 0;
  }
  for (const c of ST.S.chars) {
    c.joined = true;
    c.f = 2;
    c.hide = false;
    c.busy = null;
    c.path = [];
    c.order = null;
    c.disguise = null;
    c.sayT = 0;
    c.smoke = false;
  }
};
const lightsRebuild = () => {
  LIGHTS[0].length = 0;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (x % 4 !== 2 || y % 4 !== 2) continue;
      const c = ch(0, x, y);
      if (c === '#' || c === ' ') continue;
      const z = zoneOf(0, x, y);
      LIGHTS[0].push([
        x + 0.5,
        y + 0.5,
        z === 'server' ? '#4ee3f0' : z === 'wood' ? '#ffb866' : z === 'lino' ? '#ffe2b0' : null
      ]);
    }
};
const guard = (i: number, x: number, y: number) => {
  const e = guards[i];
  e.f = 0;
  e.x = x;
  e.y = y;
  e.range = 7;
  e.fov = 80;
  e.ko = false;
  e.hidden = false;
  e.det = 0;
  return e;
};
const pos = (kf: KF[], r: number): [number, number, number, boolean] => {
  if (r <= kf[0][0]) return [kf[0][1], kf[0][2], 0, false];
  for (let i = 1; i < kf.length; i++)
    if (r <= kf[i][0]) {
      const a = kf[i - 1],
        b = kf[i],
        u = (r - a[0]) / (b[0] - a[0]),
        mv = a[1] !== b[1] || a[2] !== b[2];
      return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, Math.atan2(b[2] - a[2], b[1] - a[1]), mv];
    }
  const l = kf[kf.length - 1];
  return [l[1], l[2], 0, false];
};
const k = (id: string) => () => getC(id);
const g = (i: number) => () => guards[i];
const hack = (c: Character, r: number, t0: number, t1: number, done: string) => {
  if (r >= t0 && r < t1) c.busy = { k: 'hack', t: r - t0, max: t1 - t0, lock: true };
  else {
    c.busy = null;
    if (r >= t1 && !c.sayT && !c.say?.startsWith(done)) say(c, done, 2.2);
  }
};

const SCN: Scene[] = [
  {
    /* salle serveur */
    map: b => {
      room(b, 0, 0, 23, 13);
      for (const x of [3, 4, 7, 8, 11, 12, 15, 16, 19, 20])
        for (const y of [2, 3, 4, 9, 10, 11]) b[y][x] = 'r';
      b[6][12] = 'T';
    },
    zone: [[1, 1, 22, 12, 'server']],
    sel: 'nadege',
    cast: [k('nadege'), k('kevin'), g(0)],
    track: [
      [
        [0, 2.5, 5.5],
        [2.4, 11.5, 5.5],
        [9, 11.5, 5.5]
      ],
      [
        [0, 21.5, 5.5],
        [9, 21.5, 5.5]
      ],
      [
        [0, 9.5, 7.5],
        [3.9, 9.5, 7.5],
        [5.4, 16.5, 7.5],
        [9, 16.5, 7.5]
      ]
    ],
    start: () => {
      guard(0, 9.5, 7.5);
    },
    events: [
      {
        t: 3.6,
        fn: () => {
          const c = getC('kevin');
          ST.PR.push({ f: 0, x0: c.x, y0: c.y, x1: 16, y1: 7.5, t: 0, dur: 0.9, kind: 'cup' });
          say(c, 'Tiens, un gobelet.', 2.2);
        }
      },
      { t: 4.6, fn: () => say(guards[0], 'Qui a jeté ça ?', 2) }
    ]
  },
  {
    /* garage */
    map: b => {
      room(b, 0, 0, 23, 13);
      put(
        b,
        [
          [6, 4],
          [11, 4],
          [16, 4],
          [6, 9],
          [11, 9],
          [16, 9]
        ],
        'p'
      );
      put(
        b,
        [
          [2, 2],
          [3, 2],
          [8, 2],
          [9, 2],
          [13, 2],
          [14, 2],
          [19, 2],
          [20, 2],
          [2, 11],
          [3, 11],
          [8, 11],
          [9, 11],
          [13, 11],
          [14, 11],
          [19, 11],
          [20, 11]
        ],
        'b'
      );
      put(
        b,
        [
          [21, 6],
          [21, 7]
        ],
        'c'
      );
    },
    zone: [[1, 1, 22, 12, 'concrete']],
    sel: 'jordan',
    cast: [k('jordan'), g(0)],
    track: [
      [
        [0, 2.5, 6.5],
        [2.6, 8.2, 6.5],
        [9, 8.2, 6.5]
      ],
      [
        [0, 15.5, 6.5],
        [2.6, 9.5, 6.5],
        [9, 9.5, 6.5]
      ]
    ],
    start: () => {
      guard(0, 15.5, 6.5);
    },
    events: [
      {
        t: 2.6,
        fn: () => {
          guards[0].ko = true;
          say(getC('jordan'), 'Dodo.', 1.8);
        }
      },
      {
        t: 5.0,
        fn: () => {
          guards[0].hidden = true;
          say(getC('jordan'), 'Planqué dans le chariot.', 2.2);
        }
      }
    ]
  },
  {
    /* toit terrasse */
    map: b => {
      rect(b, 0, 0, 23, 13, 'c');
      rect(b, 1, 1, 22, 12, '.');
      put(
        b,
        [
          [2, 2],
          [3, 2],
          [4, 2],
          [19, 2],
          [20, 2],
          [21, 2],
          [2, 11],
          [21, 11]
        ],
        'p'
      );
      put(
        b,
        [
          [6, 6],
          [17, 7]
        ],
        'V'
      );
      put(
        b,
        [
          [20, 4],
          [21, 4],
          [20, 5]
        ],
        'm'
      );
      put(
        b,
        [
          [10, 10],
          [11, 10],
          [12, 10]
        ],
        'b'
      );
    },
    zone: [[1, 1, 22, 12, 'wood']],
    sel: 'kevin',
    cast: [k('kevin'), k('marc'), g(0)],
    track: [
      [
        [0, 3.5, 10.5],
        [1.8, 6.5, 6.5],
        [3.1, 6.5, 6.5],
        [3.1, 17.5, 7.5],
        [5, 17.5, 7.5],
        [7, 20.5, 10.5]
      ],
      [
        [0, 9, 9.5],
        [3.2, 11.4, 5.8],
        [9, 11.4, 5.8]
      ],
      [
        [0, 12.5, 4.5],
        [9, 12.5, 4.5]
      ]
    ],
    start: () => {
      guard(0, 12.5, 4.5);
      getC('marc').disguise = 'manager';
    },
    events: [
      {
        t: 1.8,
        fn: () => {
          getC('kevin').hide = true;
        }
      },
      {
        t: 3.1,
        fn: () => {
          getC('kevin').hide = false;
          ST.S.sel = 'marc';
        }
      },
      { t: 3.7, fn: () => say(getC('marc'), BAR_CAT.vigile[0], 3) },
      { t: 5.2, fn: () => say(guards[0], 'Hum. Oui. Je note.', 2.4) }
    ]
  },
  {
    /* archives, dans le noir */
    map: b => {
      room(b, 0, 0, 23, 13);
      for (const x of [3, 6, 9, 12, 15, 18]) for (const y of [1, 2, 3, 4, 8, 9, 10, 11, 12]) b[y][x] = 'r';
      vline(b, 22, 1, 12);
      b[6][22] = '2';
    },
    zone: [
      [1, 1, 21, 12, 'corridor'],
      [22, 1, 22, 12, 'lino']
    ],
    dark: true,
    sel: 'nadege',
    cast: [k('nadege'), g(0)],
    track: [
      [
        [0, 2.5, 5.5],
        [3.4, 20.8, 5.5],
        [9, 20.8, 5.5]
      ],
      [
        [0, 5.5, 7.5],
        [4, 17.5, 7.5],
        [8, 5.5, 7.5],
        [9, 5.5, 7.5]
      ]
    ],
    start: () => {
      guard(0, 5.5, 7.5);
    },
    events: [
      {
        t: 3.6,
        fn: () => {
          const c = getC('nadege');
          c.f = 0;
        }
      },
      {
        t: 5.8,
        fn: () => {
          ST.S.dOpen['0,22,6'] = true;
          say(getC('nadege'), 'Ouvert. Poliment.', 2.2);
        }
      }
    ]
  }
];

/** Installe la carte et les personnages d'une scène imaginaire */
function applyScene(i: number) {
  const s = SCN[i];
  cur = i;
  fired = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) MAP[0][y][x] = ' ';
  const b = mk();
  s.map(b);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) MAP[0][y][x] = b[y][x];
  ZN[0].length = 0;
  for (const z of s.zone) ZN[0].push(z);
  buildFloor(0);
  lightsRebuild();
  park();
  guards = ST.S.enemies
    .filter(
      e => e.type === 'vigile' || e.type === 'beaugosse' || e.type === 'manager' || e.type === 'employe'
    )
    .slice(0, 2);
  ST.S.team.lightsOff = s.dark ? { 0: 1e9 } : {};
  ST.S.dOpen = {};
  ST.PR = [];
  ST.P = [];
  s.start(guards);
  for (const ent of s.cast) {
    const e = ent();
    if ('joined' in e) {
      (e as Character).f = 0;
    }
  }
  ST.S.sel = s.sel;
  ST.view = 0;
  cam.free = false;
  const c = getC(s.sel),
    p = iso(c.x, c.y, 0);
  cam.x = p[0];
  cam.y = p[1];
}

/** Démarre la vidéo de faux gameplay */
export function trailerStart() {
  ROT.r = 0;
  rebuildFloors();
  ST.S = newState();
  ST.P = [];
  ST.PR = [];
  ST.pend = null;
  ST.zoom = VW < 620 ? 1.05 : 1.3;
  saved.map = MAP[0].map(r => r.slice());
  saved.zn = ZN[0].map(z => z.slice() as [number, number, number, number, string]);
  saved.lights = LIGHTS[0].map(l => l.slice() as [number, number, string | null]);
  document.getElementById('vid')!.classList.add('trail');
  document.body.classList.add('trail');
  cur = -1;
  applyScene(0);
}
/** Termine la vidéo et restaure la vraie carte */
export function trailerStop() {
  document.getElementById('vid')!.classList.remove('trail');
  document.body.classList.remove('trail');
  if (saved.map.length) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) MAP[0][y][x] = saved.map[y][x];
    ZN[0].length = 0;
    for (const z of saved.zn) ZN[0].push(z);
    LIGHTS[0].length = 0;
    for (const l of saved.lights) LIGHTS[0].push(l);
    buildFloor(0);
    saved.map = [];
  }
  ST.S = newState();
  ST.P = [];
  ST.PR = [];
  ST.view = 0;
  ST.pend = null;
  ST.zoom = VW < 620 ? 0.8 : 1;
  mkUI();
  buildActs();
  cam.free = false;
  {
    const c = selC(),
      p = iso(c.x, c.y);
    cam.x = p[0];
    cam.y = p[1];
  }
}

/** Un pas de la mise en scène : tt = temps vidéo écoulé depuis le début de la vidéo 3 */
export function trailerTick(dt: number, tt: number) {
  const i = Math.max(0, Math.min(SCN.length - 1, Math.floor(tt / SCENE_T)));
  if (i !== cur) applyScene(i);
  const s = SCN[i],
    r = (tt - i * SCENE_T) * REAL;
  ST.S.t += dt;
  ST.S.over = null;
  ST.dlg = null;
  s.cast.forEach((ent, n) => {
    const e = ent(),
      [x, y, a, mv] = pos(s.track[n], r);
    e.f = 0;
    e.x = x;
    e.y = y;
    e.moving = mv;
    if (mv) e.face = a;
  });
  const gd = guards[0];
  if (gd && !gd.ko) {
    const sc = s.cast.findIndex((_, n) => s.cast[n]() === gd);
    if (sc >= 0 && !pos(s.track[sc], r)[3]) gd.face = gd.face + Math.sin(ST.S.t * 1.6) * dt * 1.1;
  }
  if (i === 0) {
    const n = getC('nadege');
    hack(n, r, 2.4, 5.2, 'Données copiées.');
    gd.det = r > 1.4 && r < 3.4 ? Math.min(0.75, (r - 1.4) * 0.5) : 0;
  }
  if (i === 3) {
    const n = getC('nadege');
    hack(n, r, 3.5, 5.7, 'Porte déverrouillée.');
  }
  for (const ev of s.events)
    if (r >= ev.t && !fired.has(ev.t)) {
      fired.add(ev.t);
      ev.fn();
    }
  for (const e of [...ST.S.enemies, ...ST.S.chars]) if (e.sayT > 0) e.sayT -= dt;
  for (const p of ST.PR) {
    p.t += dt;
  }
  ST.PR = ST.PR.filter(p => p.t < p.dur);
}
