/** Fichier : Scénario du pot de départ de Sam (étage 14) : invités, ivresse, quatre actes, mise à pied, événement bonus de Nico, rassemblement et porte de l'étage 15 */
import { ST } from '../store';
import { ACT, WHO } from '../castData';
import { MAP } from '../levelData';
import { getE } from '../state';
import { partyWin, say, toast } from '../messages';
import { snd } from '../sound';
import { findPath } from '../pathing';
import { stepEntity } from '../movement';
import { gotoPos, startBusy } from '../powers';
import { updateChar } from '../updateChars';
import { runDlg } from '../dialogues';
import { buildActs } from '../ui';
import { rnd } from '../utils';
import type { Action, Character, DlgStep, Enemy } from '../types';
import { PARTY_ZONES, SPOTS } from './layout';
import { DRUNK_SAY, HERO_SAY, HTOL, MGR_ACCEPT, MGR_REFUSE, MGR_TALK, STAFF_TALK, tolOf } from './cast';
import { openPong } from './pong';

/** Ivresse à laquelle un manager est considéré comme saoul (fin de l'acte 1) */
export const DRUNK_MGR = 60;
/** Durée d'une mise à pied, en secondes de jeu */
export const SUSPEND = 90;
/** Nombre de managers qui quittent la soirée à la fin de l'acte 1 */
export const LEAVERS = 4;
/** Manches du tournoi de beer pong */
export const ROUNDS = 3;

WHO.sam = ['Sam', '#ff7ab8'];
WHO.nico = ['Nico', '#9aa3b0'];
WHO.lea = ['Léa', '#7be0a0'];

const P = () => ST.S.party!;
/** Invités encore présents */
export const guests = () => ST.S.enemies.filter(e => e.guest && !e.guest.gone);
/** Managers qui boivent (Nico ne boit pas) */
const drinkers = () => guests().filter(e => e.guest!.mgr && e.guest!.role !== 'nico');
const heroes = () => ST.S.chars.filter(c => c.joined && !c.out);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** Enregistre un événement dans le journal (bonus compris) et l'annonce */
function logEvent(t: string, cls = 'g') {
  P().log.push(t);
  toast(t, cls);
}
/** Particules d'une action (santé, vomi, fumée) */
function burst(f: number, x: number, y: number, col: string, n = 8) {
  for (let i = 0; i < n; i++)
    ST.P.push({
      f,
      x,
      y,
      z: 30,
      vx: rnd(-1, 1),
      vy: rnd(-1, 1),
      vz: rnd(8, 22),
      life: 0.7,
      col,
      sz: 2.2
    });
}

/* ---------- actions des héros ---------- */
const BASE: Action[] = [
  {
    k: 'talk',
    n: 'Parler',
    s: "Toucher un invité : lui parler. Un manager ne trinque qu'ensuite",
    i: '💬',
    mode: 'enemy'
  },
  { k: 'cheers', n: 'Trinquer', s: 'Toucher un invité : santé ! Vous buvez aussi', i: '🍻', mode: 'enemy' },
  { k: 'wc', n: 'Toilettes', s: 'Vomir et décuver', i: '🚽', mode: 'auto' }
];
const SPECIAL: Record<number, Action | null> = {
  1: null,
  2: { k: 'pong', n: 'Beer pong', s: 'Jouer une manche du tournoi', i: '🏓', mode: 'auto' },
  3: {
    k: 'ask',
    n: 'Feuilles',
    s: 'Toucher un invité : demander des feuilles à rouler. Attention aux managers',
    i: '📄',
    mode: 'enemy'
  },
  4: null
};
/** Remplace les pouvoirs des héros par les actions de la soirée selon l'acte */
export function setActs() {
  const sp = SPECIAL[P().act] || null;
  for (const id of Object.keys(ACT)) ACT[id] = sp ? [...BASE, sp] : [...BASE];
  buildActs();
}

/** Statut lisible de l'ivresse */
export function drunkLabel(d: number) {
  return d < 15 ? 'sobre' : d < 40 ? 'gai' : d < 70 ? 'pompette' : d < 90 ? 'saoul' : 'ivre';
}

/** Étiquette sous un invité : nom, et « Manager » tant que les cravates sont en place (actes 1 et 2) */
export function guestLabel(e: Enemy) {
  const g = e.guest!;
  return e.name + (g.mgr && P().act < 3 ? ' · Manager' : '');
}

/** Action d'un héros : renvoie vrai si la soirée l'a traitée */
export function partyAction(c: Character, k: string, arg: { x: number; y: number; eid?: string }) {
  if (!['talk', 'cheers', 'wc', 'pong', 'ask'].includes(k)) return false;
  if (c.busy && c.busy.lock) {
    toast(c.name + ' est occupé', 'w');
    return true;
  }
  if (k === 'wc') {
    const [x, y] = SPOTS.wc;
    if (gotoPos(c, x + rnd(-1.2, 1.2), y + rnd(-1.2, 1.2), { k: 'p_wc' }))
      toast(c.name + ' file aux toilettes', 'g');
    return true;
  }
  if (k === 'pong') {
    if (P().act !== 2) {
      toast("Le tournoi n'a pas commencé", 'w');
      return true;
    }
    if (P().won >= ROUNDS) {
      toast('Le tournoi est gagné', 'g');
      return true;
    }
    gotoPos(c, SPOTS.pong.stand[0], SPOTS.pong.stand[1], { k: 'p_pong' });
    return true;
  }
  const e = arg && getE(arg.eid);
  if (!e || !e.guest || e.guest.gone || e.guest.leaving) {
    toast('Touchez un invité', 'w');
    return true;
  }
  if (k === 'ask' && P().act !== 3) {
    toast("Pas besoin de feuilles pour l'instant", 'w');
    return true;
  }
  const o = { k: 'p_' + k, eid: e.id };
  if (Math.hypot(e.x - c.x, e.y - c.y) < 1.7) interact(c, e, o.k);
  else gotoPos(c, e.x, e.y, o);
  return true;
}

/** Effet d'une action une fois le héros arrivé près de l'invité */
function interact(c: Character, e: Enemy, k: string) {
  const g = e.guest!;
  c.face = Math.atan2(e.y - c.y, e.x - c.x);
  e.face = Math.atan2(c.y - e.y, c.x - e.x);
  g.roamAt = ST.S.t + 4;
  e.path = [];
  if (k === 'p_talk') {
    g.rapport = Math.max(g.rapport, 1);
    say(c, pick(HERO_SAY[c.id] || ['Bonsoir.']), 2.4);
    let t = pick(g.mgr ? MGR_TALK : STAFF_TALK);
    if (g.role === 'sam') t = "Merci d'être venus ! Je pars, mais on se reverra dans les cartons.";
    if (g.role === 'nico') t = 'Nico, service qualité. Je ne bois pas, je ne ris pas. Ça va ?';
    if (P().act === 3 && !g.mgr && g.role !== 'lea')
      t = pick([
        'Des feuilles à rouler ? Demande à Léa, elle a toujours une pochette.',
        'Je ne fume pas, mais Léa roule ses cigarettes, il paraît.',
        "Attention : demande à un manager, et c'est la mise à pied."
      ]);
    say(e, t, 3.6);
    snd(520, 0.06, 'triangle', 0.03);
  } else if (k === 'p_cheers') {
    if (g.role === 'nico') {
      say(e, 'Je ne bois pas. Jamais. Même pas à Noël.', 3);
      toast('Nico ne boit pas : il reste sobre', 'w');
      return;
    }
    if (g.mgr && g.rapport < 1) {
      say(e, pick(MGR_REFUSE), 3.2);
      toast(e.name + " ne trinque pas : parlez-lui d'abord", 'w');
      return;
    }
    g.drunk = Math.min(100, g.drunk + 22 / tolOf(e.id));
    c.drunk = Math.min(100, (c.drunk || 0) + 9 * (HTOL[c.id] || 1));
    say(c, 'Santé !', 1.8);
    say(e, g.mgr ? pick(MGR_ACCEPT) : 'À Sam !', 2.8);
    snd(880, 0.08, 'triangle', 0.04);
    burst(c.f, (c.x + e.x) / 2, (c.y + e.y) / 2, '#ffe08a');
    if (g.mgr && g.drunk >= DRUNK_MGR && !ST.S.flags['tip_' + e.id]) {
      ST.S.flags['tip_' + e.id] = 1;
      toast(e.name + ' est bien parti', 'g');
    }
  } else if (k === 'p_ask') askPapers(c, e);
}

/** Demande de feuilles (acte 3) : Léa et Nico en ont, les autres managers vous mettent à pied */
function askPapers(c: Character, e: Enemy) {
  const g = e.guest!,
    p = P();
  if (p.papers) {
    toast('Vous avez déjà les feuilles', 'w');
    return;
  }
  if (g.role === 'lea') {
    say(e, 'Des feuilles ? Tiens, mon dernier paquet. Ne le dis à personne.', 3.6);
    getPapers(c, 'Léa');
  } else if (g.role === 'nico') {
    say(e, "Des feuilles. Oui. J'en ai. Je n'ai jamais osé. Tenez.", 4);
    getPapers(c, 'Nico');
    g.go = 'smoke';
    g.roam = 0;
    e.path =
      findPath(
        e.f,
        Math.floor(e.x),
        Math.floor(e.y),
        Math.floor(SPOTS.smoke[0]),
        Math.floor(SPOTS.smoke[1])
      ) || [];
    if (!p.nico) {
      p.nico = true;
      logEvent('Événement bonus : Nico se débride pour la première fois, il file fumer sur la terrasse', 'g');
    }
  } else if (g.mgr) {
    say(e, 'Du papier à rouler, pendant le service ? Mis à pied.', 3.6);
    startBusy(c, 'susp', SUSPEND);
    say(c, 'Zut, un manager.', 2.6);
    logEvent(c.name + ' est mis à pied ' + SUSPEND + ' s : ' + e.name + ' était un manager', 'r');
  } else {
    say(e, pick(['Pas sur moi, désolé.', "Des feuilles ? J'ai arrêté.", 'Demande plutôt à Léa.']), 3);
  }
}
function getPapers(c: Character, who: string) {
  const p = P();
  p.papers = true;
  p.rollT = ST.S.t + 4;
  startBusy(c, 'roll', 4);
  toast(who + ' donne des feuilles : ' + c.name + ' roule le pétard', 'g');
  snd(660, 0.1, 'triangle', 0.05);
}

/* ---------- mise à jour ---------- */
const WC_D = 2.4;
/** Cases de la salle de danse */
const dz = PARTY_ZONES.find(z => z[4] === 'dance')!;
const inDance = (x: number, y: number) => x >= dz[0] && x <= dz[2] + 1 && y >= dz[1] && y <= dz[3] + 1;

/** Cible un point de la carte : chemin jusqu'à la case voisine accessible */
function pathTo(e: Enemy | Character, x: number, y: number) {
  return findPath(e.f, Math.floor(e.x), Math.floor(e.y), Math.floor(x), Math.floor(y)) || [];
}

function passOut(c: Character) {
  if (c.id === 'kevin') {
    startBusy(c, 'sleep', 25);
    c.drunk = 55;
    say(c, 'Zzz', 4);
    toast("Kévin s'endort sur place : 25 s hors jeu", 'r');
  } else {
    startBusy(c, 'vomit', 3.5);
    c.drunk = 45;
    say(c, 'Beurk', 2.4);
    burst(c.f, c.x, c.y, '#9acd32', 10);
    toast(c.name + ' vomit sur place', 'w');
  }
}

/** Un héros : dégrisement, effets de l'ivresse, ordres de la soirée */
function heroTick(c: Character, dt: number) {
  c.drunk = Math.max(0, (c.drunk || 0) - dt * 0.3);
  if (!c.busy && c.drunk >= 98) passOut(c);
  if (c.drunk > 55 && !c.busy && Math.random() < dt * 0.05) say(c, pick(DRUNK_SAY), 2);
  const o = c.order;
  if (!o || !o.k.startsWith('p_') || c.busy) return;
  if (o.k === 'p_wc') {
    if (Math.hypot(c.x - SPOTS.wc[0], c.y - SPOTS.wc[1]) < WC_D) {
      c.order = null;
      c.path = [];
      c.drunk = Math.min(c.drunk, 20);
      startBusy(c, 'vomit', 3.5);
      burst(c.f, c.x, c.y, '#9acd32', 8);
      say(c, 'Ça va mieux.', 3);
    }
    return;
  }
  if (o.k === 'p_pong') {
    if (Math.hypot(c.x - SPOTS.pong.stand[0], c.y - SPOTS.pong.stand[1]) < 1.6) {
      c.order = null;
      c.path = [];
      startPong(c);
    }
    return;
  }
  const e = getE(o.eid);
  if (!e || !e.guest || e.guest.gone || e.guest.leaving) {
    c.order = null;
    c.path = [];
    return;
  }
  if (Math.hypot(e.x - c.x, e.y - c.y) < 1.7) {
    c.order = null;
    c.path = [];
    interact(c, e, o.k);
  } else {
    c.repath -= dt;
    if (c.repath <= 0 || !c.path.length) {
      c.repath = 0.4;
      const p = pathTo(c, e.x, e.y);
      if (p.length) c.path = p;
    }
  }
}

/** Un invité : errance autour de son coin, départ, rassemblement, coin fumeur */
function guestTick(e: Enemy, dt: number) {
  const g = e.guest!;
  if (g.gone) return;
  if (e.sayT > 0) e.sayT -= dt;
  g.drunk = Math.max(0, g.drunk - dt * 0.12);
  if (g.drunk > 45 && !e.sayT && Math.random() < dt * 0.04) say(e, pick(DRUNK_SAY), 2.6);
  if (g.leaving || g.go) {
    stepEntity(e, dt, e.sp, false);
    if (!e.path.length) {
      if (g.leaving) {
        g.gone = true;
        e.ko = true;
        e.hidden = true;
      } else if (g.go === 'smoke') {
        e.face = 0.8;
        if (!e.sayT && Math.random() < dt * 0.1) say(e, '*tire une bouffée, ferme les yeux*', 3);
      }
    }
    return;
  }
  const moving = e.path.length > 0;
  if (!moving && g.roam > 0 && ST.S.t >= g.roamAt) {
    g.roamAt = ST.S.t + 4 + Math.random() * 9;
    for (let n = 0; n < 5; n++) {
      const tx = e.hx + rnd(-g.roam, g.roam),
        ty = e.hy + rnd(-g.roam, g.roam),
        p = pathTo(e, tx, ty);
      if (p.length && p.length < 14) {
        e.path = p;
        break;
      }
    }
  }
  stepEntity(e, dt, e.sp * 0.85, false);
  e.dance = !e.moving && P().act < 4 && inDance(e.x, e.y) ? { at: 0, until: 1e9 } : null;
}

/** Fait partir un invité : il marche jusqu'à l'escalier puis disparaît */
function sendAway(e: Enemy, line: string) {
  const g = e.guest!;
  g.leaving = true;
  g.go = '';
  e.sp = 1.6;
  e.path = pathTo(e, SPOTS.stairs[0] + 1, SPOTS.stairs[1]);
  say(e, line, 4);
}

/* ---------- actes ---------- */
function actTitle(n: number) {
  return (
    ['', 'Acte 1 : les managers', 'Acte 2 : le beer pong', 'Acte 3 : les feuilles', 'Acte 4 : la terrasse'][
      n
    ] || ''
  );
}
function endAct1() {
  const p = P(),
    m = drinkers()
      .slice()
      .sort((a, b) => b.guest!.drunk - a.guest!.drunk)
      .slice(0, LEAVERS);
  for (const e of m)
    sendAway(e, pick(['Je rentre. Je crois.', "Taxi ! C'est quoi, un taxi ?", 'Dites à Sam que je pars.']));
  p.act = 2;
  setActs();
  logEvent('Les managers les plus saouls rentrent : ' + m.map(e => e.name).join(', '), 'g');
  toast(actTitle(2) + ' : gagnez les ' + ROUNDS + ' manches du tournoi', 'g');
  talk([
    {
      w: 'sam',
      t: 'Les managers sont partis en taxi ? La hiérarchie est horizontale, enfin la fête commence. Place au beer pong : trois manches, et le vainqueur a ma bénédiction.'
    },
    { w: 'nadege', t: 'Choisissez bien qui joue : plus on a bu, moins on vise. Kévin, ne te propose pas.' }
  ]);
}
function endAct2() {
  const p = P();
  p.act = 3;
  setActs();
  for (const e of guests()) if (e.guest!.mgr) e.type = 'employe';
  logEvent('Les cravates tombent : impossible de reconnaître les managers', 'g');
  toast(actTitle(3) + ' : trouvez des feuilles pour rouler un pétard', 'g');
  talk([
    {
      w: 'sam',
      t: "Dernier rituel : un petit pétard pour mon départ. C'est la tradition de la maison depuis 2009, la direction n'a jamais rien vu, elle ne monte pas. Quelqu'un a des feuilles ?"
    },
    {
      w: 'marc',
      t: "Attention : sans cravate, impossible de reconnaître un manager. Demander à l'un d'eux, c'est la mise à pied assurée."
    }
  ]);
}
function endAct3() {
  const p = P();
  p.act = 4;
  p.actT = ST.S.t;
  setActs();
  const list = guests().filter(e => !e.guest!.leaving && e.guest!.go !== 'smoke');
  list.forEach((e, i) => {
    const g = e.guest!,
      a = (i / list.length) * Math.PI * 2,
      r = 2 + (i % 3) * 1.6;
    g.go = 'gather';
    g.roam = 0;
    e.sp = 1.7;
    e.path = pathTo(e, SPOTS.gather[0] + Math.cos(a) * r, SPOTS.gather[1] + Math.sin(a) * r * 0.8);
  });
  logEvent('Le pétard est roulé : tout le monde monte sur la terrasse', 'g');
  toast(actTitle(4) + ' : rejoignez la terrasse', 'g');
}
/** Dialogue de la terrasse (provisoire : le texte définitif sera écrit plus tard) */
function gatherDialog() {
  const p = P();
  p.gathered = true;
  talk(
    [
      {
        w: 'sam',
        t: "Quinze ans dans cette maison. Je pars avec un carton, une plante verte et le souvenir ému d'une imprimante qui marchait."
      },
      {
        w: 'jordan',
        t: "Moi, c'était le meilleur poste : personne ne vous cherche quand vous passez la serpillère."
      },
      {
        w: 'nadege',
        t: 'Sam, la porte du dernier étage est verrouillée par une chaîne de validation, et on vient de la valider en buvant. Qui a conçu ça ?'
      },
      {
        w: 'sam',
        t: "Moi. Mon dernier projet : un circuit que personne ne peut contourner, sauf en faisant la fête. La direction a signé sans lire, comme d'habitude."
      },
      { w: 'marc', t: 'Donc Vasseur est juste au-dessus ?' },
      {
        w: 'sam',
        t: "Il répète son annonce devant le miroir de son bureau d'angle. Il lit ses fiches à voix haute et il se trouve convaincant. Montez, et ne lui dites pas que c'était un pot de départ : pour lui, c'est un séminaire de cohésion."
      },
      { w: 'kevin', t: 'Et vous, Sam, vous ne venez pas ?' },
      { w: 'sam', t: "Moi, j'ai un baby-foot qui m'attend. Allez, hop : dernier étage, tous ensemble." }
    ],
    () => {
      p.open = true;
      MAP[0][SPOTS.exit.y][SPOTS.exit.x] = 'E';
      logEvent("La porte de l'étage 15 est déverrouillée", 'g');
    }
  );
}
function talk(steps: DlgStep[], done?: () => void) {
  runDlg(steps, done || (() => undefined), 'kevin');
}

/** Table de beer pong : une manche contre l'équipe suivante */
function startPong(c: Character) {
  const p = P();
  if (p.act !== 2 || p.won >= ROUNDS) return;
  const pool = guests().filter(e => !e.guest!.leaving && !e.guest!.mgr);
  const names = [pick(pool)?.name || 'Hugo', pick(pool)?.name || 'Lucie'];
  ST.paused = true;
  openPong(c, p.round, names.join(' et '), r => {
    ST.paused = false;
    if (r.won) {
      p.won++;
      p.round = Math.min(ROUNDS - 1, p.won);
      logEvent('Manche ' + p.won + ' sur ' + ROUNDS + ' gagnée', 'g');
    } else if (r.crushed) {
      const v = pick(
        guests().filter(
          e => !e.guest!.mgr && !e.guest!.leaving && !['sam', 'lea'].includes(e.guest!.role || '')
        )
      );
      if (v) {
        p.lost.push(v.name);
        sendAway(v, 'Vous êtes nuls. Je rentre.');
        logEvent('Raclée : ' + v.name + " quitte la soirée, c'est un invité de moins", 'r');
      }
    } else toast('Manche perdue : rejouez', 'w');
  });
}

/** Mise à jour de la soirée (remplace la logique des gardes de la démo) */
export function partyUpdate(dt: number) {
  const p = P();
  for (const c of ST.S.chars) {
    if (c.drunk === undefined) c.drunk = 0;
    if (c.joined && !c.out) heroTick(c, dt);
    updateChar(c, dt);
  }
  for (const e of ST.S.enemies) if (e.guest) guestTick(e, dt);
  if (p.act === 1) {
    const d = drinkers();
    if (d.length && d.every(e => e.guest!.drunk >= DRUNK_MGR)) endAct1();
  } else if (p.act === 2) {
    if (p.won >= ROUNDS) endAct2();
  } else if (p.act === 3) {
    if (p.papers && !p.joint && ST.S.t >= (p.rollT || 0)) {
      p.joint = true;
      endAct3();
    }
  } else if (p.act === 4 && !p.gathered) {
    const g = guests().filter(e => e.guest!.go === 'gather');
    const near = g.filter(
      e => !e.path.length && Math.hypot(e.x - SPOTS.gather[0], e.y - SPOTS.gather[1]) < 9
    );
    const hs = heroes().filter(h => Math.hypot(h.x - SPOTS.gather[0], h.y - SPOTS.gather[1]) < 8 && !h.busy);
    if (near.length >= Math.ceil(g.length * 0.7) && hs.length === heroes().length && !ST.dlg) gatherDialog();
  }
  if (p.act === 4 && p.open) {
    const d = heroes().find(h => Math.floor(h.x) === SPOTS.exit.x && Math.floor(h.y) === SPOTS.exit.y);
    if (d) {
      const far = heroes().some(
        h => Math.hypot(h.x - SPOTS.exit.approach[0], h.y - SPOTS.exit.approach[1]) > 7
      );
      if (far) {
        if (ST.S.t - Number(ST.S.flags.waitMsg ?? -99) > 6) {
          ST.S.flags.waitMsg = ST.S.t;
          toast('Attendez les autres : on passe tous ensemble', 'w');
        }
      } else {
        p.act = 5;
        partyWin();
      }
    }
  }
  if (p.act < 4 && !p.open) {
    const near = heroes().find(
      h => Math.hypot(h.x - SPOTS.exit.approach[0], h.y - SPOTS.exit.approach[1]) < 2.4
    );
    if (near && ST.S.t - Number(ST.S.flags.lockMsg ?? -99) > 12) {
      ST.S.flags.lockMsg = ST.S.t;
      say(near, 'Verrouillée : la chaîne de validation est incomplète.', 3);
    }
  }
}
/** Vrai quand la partie est gagnée (tous les héros sont passés) */
export const partyDone = () => ST.S.party?.act === 5;

/** Introduction de l'étage 14 */
export function partyIntro() {
  syncPartyMap();
  setActs();
  talk(
    [
      { w: 'kevin', t: 'Étage 14. Le pot de départ de Sam. Il y a des chips.' },
      {
        w: 'nadege',
        t: 'La porte du dernier étage est sur la terrasse. Verrouillée, évidemment. Le DG est juste au-dessus, avec son annonce.'
      },
      {
        w: 'marc',
        t: 'Il faut valider la chaîne : managers, tournoi, et un petit extra dont je ne dirai pas le nom devant témoins.'
      },
      {
        w: 'sam',
        t: "Bienvenue ! Servez-vous, c'est la direction qui régale. Enfin, c'est moi, avec ma prime de départ. Je pars, mais pas sans une dernière bêtise."
      },
      {
        w: 'jordan',
        t: 'Acte 1 : faire parler les managers, et les faire boire. Sans trop boire vous-mêmes. Je dis ça, je dis rien.'
      }
    ],
    () => toast(actTitle(1), 'g')
  );
}

/** Consigne et avancement de l'acte en cours (HTML du bandeau d'objectifs) */
export function partyObjective() {
  const p = P(),
    d = drinkers(),
    n = d.filter(e => e.guest!.drunk >= DRUNK_MGR).length;
  const chain = [1, 2, 3, 4]
    .map(
      a =>
        (p.act > a || p.act === 5 ? '✔ ' : p.act === a ? '▶ ' : '○ ') +
        ['Managers', 'Tournoi', 'Pétard', 'Terrasse'][a - 1]
    )
    .join(' · ');
  const body =
    p.act === 1
      ? '<b>Acte 1</b> : parlez aux managers puis trinquez avec eux. Saouls : ' + n + ' sur ' + d.length
      : p.act === 2
        ? '<b>Acte 2</b> : gagnez le tournoi de beer pong à la table de la salle sud-ouest. Manches : ' +
          p.won +
          ' sur ' +
          ROUNDS
        : p.act === 3
          ? "<b>Acte 3</b> : trouvez des feuilles à rouler. On ne sait plus qui est manager : un mauvais choix, et c'est la mise à pied"
          : p.act === 4
            ? p.open
              ? '<b>Dernière étape</b> : tous les quatre à la porte de la terrasse (nord-est)'
              : '<b>Acte 4</b> : rejoignez la terrasse, tout le monde y monte'
            : '<b>Étage 14 terminé</b>';
  const ev = p.log.length ? '<br><small>' + p.log.slice(-2).join(' · ') + '</small>' : '';
  return body + '<br><small>' + chain + '</small>' + ev;
}

/** Remet la carte en accord avec l'état de la partie (après un chargement) : la porte de l'étage 15 */
export function syncPartyMap() {
  MAP[0][SPOTS.exit.y][SPOTS.exit.x] = ST.S.party?.open ? 'E' : 'e';
}
/** Après le chargement d'une sauvegarde : actions de l'acte en cours et porte */
export function partyResume() {
  syncPartyMap();
  setActs();
}

/** Saute à un acte (essais et débogage) : valide les actes précédents comme si on les avait joués */
export function partyJump(act: number) {
  const p = P();
  while (p.act < act && p.act < 4) {
    if (p.act === 1) {
      for (const e of drinkers()) e.guest!.drunk = 100;
      endAct1();
    } else if (p.act === 2) {
      p.won = ROUNDS;
      endAct2();
    } else if (p.act === 3) {
      p.papers = true;
      p.joint = true;
      endAct3();
    }
  }
}
