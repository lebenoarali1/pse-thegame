/** Fichier : Création et accès à l'état de partie : nouveau jeu, personnages, ennemis, caméra, sélection */
import { ST } from './store';
import type { Character, Enemy, GameState } from './types';
import { makeChars, makeEnemies } from './castData';
import { H, NF, PARTY, W } from './utils';
import { makeGuests } from './party/cast';
import { SPOTS } from './party/layout';
import { CL, MAP, isDoor } from './levelData';
/* état */
/** Durée de la partie en secondes de jeu (15 min d'horloge), fixée par la difficulté (settings.ts). */
export let TL = 600;
/** Règle le temps limite de la partie */
export function setTL(n: number) {
  TL = n;
}
ST.showCones = true;
ST.noLimit = false;
ST.follow = false;
ST.god = false;
ST.godCond = true;
ST.dbg = false;
ST.S = null as unknown as GameState;
ST.view = 0;
ST.pend = null;
ST.assist = false;
ST.paused = true;
ST.started = false;
ST.muted = false;
ST.spd = 1;
export const cam = { x: 0, y: 0, free: false };
ST.zoom = 1;
ST.P = [];
ST.PR = [];
ST.lastSave = null;
ST.fCount = 0;

/** Crée un état de partie neuf */
export function newState(): GameState {
  const C = (id: string, name: string, x: number, y: number, sp: number, o?: Partial<Character>) =>
    Object.assign(
      {
        id,
        name,
        f: 0,
        x,
        y,
        face: 0.78,
        path: [],
        order: null,
        busy: null,
        hide: false,
        disguise: null,
        run: false,
        cd: { q: 0, e: 0 },
        sp,
        moving: false,
        say: '',
        sayT: 0,
        stall: 0,
        repath: 0,
        runN: 0,
        talking: null,
        chatT: 0,
        chatN: 0
      },
      o || {}
    );
  const E = (id: string, name: string, type: string, f: number, x: number, y: number, o?: Partial<Enemy>) => {
    const e: Enemy = Object.assign(
      {
        hx: x,
        hy: y,
        id,
        name,
        type,
        f,
        x,
        y,
        face: Math.PI / 2,
        fov: 80,
        range: 8,
        sp: 1.2,
        route: [],
        ri: 0,
        loop: true,
        wait: 0,
        idleFace: 0,
        path: [],
        state: 'patrol',
        det: 0,
        tgt: null,
        look: null,
        ko: false,
        hidden: false,
        uniformTaken: false,
        koT: 0,
        koDur: 50,
        freeze: 0,
        stall: 0,
        talk: 0,
        talkTo: null,
        scan: null,
        lose: 0,
        repath: 0,
        moving: false,
        say: '',
        sayT: 0
      },
      o || {}
    ) as Enemy;
    e.home = JSON.parse(JSON.stringify(e.route));
    return e;
  };
  const enemies = CL
    ? CL.enemies.map(n => E(n.id, n.name, n.type, n.f, n.x, n.y, n.opts as Partial<Enemy>))
    : PARTY
      ? makeGuests(E)
      : makeEnemies(E);
  const chars = makeChars(C);
  if (CL)
    /* carte de l'éditeur : les quatre héros sont réunis sur leurs départs */
    for (const c of chars) {
      const st = CL.starts.find(q => q.id === c.id);
      c.joined = true;
      c.smoke = false;
      if (st) {
        c.f = st.f;
        c.x = st.x;
        c.y = st.y;
      }
    }
  if (PARTY)
    chars.forEach((c, i) => {
      /* au pot de Sam, les quatre héros sont déjà réunis, à l'arrivée de l'escalier */
      c.joined = true;
      c.smoke = false;
      c.f = 0;
      c.drunk = 0;
      [c.x, c.y] = SPOTS.start[i];
      c.face = 0;
    });
  return {
    t: 0,
    over: null,
    sel: 'kevin',
    age: 0,
    stats: { alerts: 0, ko: 0 },
    talked: {},
    chars,
    enemies,
    team: { code: false, key: false, camsUntil: 0, fluxUntil: 0, throws: 5 },
    doorHack: {},
    dOpen: {},
    dLatch: {},
    dLing: {},
    puddles: [],
    distCd: {},
    ev: {},
    flags: {},
    alertT: 0,
    ...(PARTY
      ? {
          party: {
            act: 1,
            round: 0,
            won: 0,
            papers: false,
            joint: false,
            gathered: false,
            open: false,
            nico: false,
            log: [],
            lost: [],
            actT: 0
          }
        }
      : {})
  };
}
/** Renvoient undefined si l'id est inconnu ; le type reste non nul pour alléger les appels (les gardes `if(!c)` restent valables). */
export const getC = (id?: string | null): Character => ST.S.chars.find(c => c.id === id) as Character,
  getE = (id?: string | null): Enemy => ST.S.enemies.find(e => e.id === id) as Enemy;
export const selC = () => getC(ST.S.sel);

export const DOORS: { f: number; x: number; y: number; l: number }[] = [];
for (let f = 0; f < NF; f++)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (isDoor(MAP[f][y][x])) DOORS.push({ f, x, y, l: +MAP[f][y][x] });
export const KEYS = new Set();
/** Ordinateurs à nom connu du moteur (démo) : dans une carte de l'éditeur, tout ordinateur est un poste ordinaire */
export const TERMS: Record<string, string> = CL ? {} : { '0,12,3': 'accueil', '1,3,5': 'serveur' };
