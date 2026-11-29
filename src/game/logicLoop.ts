/** Fichier : Boucle de logique du jeu : avance le temps, déclenche les événements et appelle la mise à jour des personnages et des ennemis */
import { ST } from './store';
import { EVENTS } from './events';
import { TL, getE } from './state';
import { fail, hintOnce, say, toast, win } from './messages';
import { updateDoors } from './movement';
import { los } from './pathing';
import { recruit } from './dialogues';
import { updateChar } from './updateChars';
import { detect, updateEnemy } from './enemiesAi';
import { pcTick } from './pcMenu';
import { snd } from './sound';
import { writeSave } from './persist';
import { CL } from './levelData';
import { PARTY, rnd } from './utils';
import { partyUpdate } from './party/script';
import { goCoffee, hear, smokeBreak } from './noise';
import { gotoPos } from './powers';
import { exitReached, missionTick } from './missionRun';
/* boucle logique */
/** Sauvegarde automatique au premier passage à un nouvel étage (E5-3). */
function autoSave(f: number) {
  ST.lastSave = JSON.stringify(ST.S);
  writeSave(ST.lastSave);
  toast('Sauvegarde automatique : étage ' + f, 'g');
}
/** Réplique de transition quand l'équipe atteint un nouvel étage : elle raconte où l'on en est */
function storyBeat(f: number) {
  const c = ST.S.chars.find(q => q.joined && !q.out && q.f === f);
  if (!c) return;
  if (f === 1)
    say(c, "Premier étage : l'open space. Souriez, c'est filmé, et personne ne regarde les images.", 4);
  else if (f === 2)
    say(c, 'Deuxième étage : le tapis est plus épais, et les gens plus payés et plus méfiants.', 4);
}
let followT = 0;
/** Ordre de groupe : les personnages au repos rejoignent le personnage actif (une fois toutes les 0,8 s) */
function followLeader(dt: number) {
  followT -= dt;
  if (followT > 0) return;
  followT = 0.8;
  const lead = ST.S.chars.find(c => c.id === ST.S.sel);
  if (!lead || !lead.joined) return;
  let n = 0;
  for (const c of ST.S.chars) {
    if (c === lead || !c.joined || c.out || c.f !== lead.f || c.busy || c.hide) continue;
    n++;
    if (c.path.length || c.order) continue;
    if (Math.hypot(c.x - lead.x, c.y - lead.y) < 2 + n * 0.4) continue;
    gotoPos(c, lead.x - 0.6 * n, lead.y + 0.3 * n);
  }
}
/** Cartes de l'éditeur : les PNJ qui ont une pause café ou cigarette y vont de temps en temps (toutes les 90 à 150 s environ) */
function breaks() {
  for (const e of ST.S.enemies) {
    if ((!e.cafe && !e.smoke) || e.ko || e.state !== 'patrol') continue;
    if (e.nextBrk === undefined) e.nextBrk = ST.S.t + 40 + rnd(0, 60);
    if (ST.S.t < e.nextBrk) continue;
    e.nextBrk = ST.S.t + 90 + rnd(0, 60);
    const coffee = e.cafe && (!e.smoke || Math.random() < 0.5);
    if (coffee ? !goCoffee(e, 30) && e.smoke : e.smoke) smokeBreak(e);
  }
}
/** Avance la logique du jeu d'un pas de temps */
export function update(dt: number) {
  if (ST.S.over) return;
  ST.S.t += dt;
  if (PARTY) {
    if (ST.follow) followLeader(dt);
    partyUpdate(dt);
    return;
  }
  if (ST.S.t > 2 && !ST.dlg) hintOnce('move');
  if (ST.S.t > 6 && !ST.dlg && ST.S.t < 240) {
    const sel = ST.S.chars.find(c => c.id === ST.S.sel);
    if (sel) {
      const near = ST.S.enemies.filter(
        e => e.f === sel.f && !e.ko && e.type !== 'camera' && Math.hypot(e.x - sel.x, e.y - sel.y) < 9
      );
      if (near.length) hintOnce('cone');
      if (near.some(e => e.det > 0.03)) hintOnce('jauge');
      if (near.some(e => e.det > 0.3)) hintOnce('cacher');
    }
  }
  const top = Math.max(0, ...ST.S.chars.filter(c => c.joined && !c.out).map(c => c.f));
  if (!CL && top > (Number(ST.S.flags.maxF) || 0)) {
    ST.S.flags.maxF = top;
    autoSave(top);
    storyBeat(top);
  }
  if (!CL && !ST.S.flags.beatTeam && ST.S.chars.every(c => c.joined)) {
    ST.S.flags.beatTeam = true;
    const n = ST.S.chars.find(c => c.id === 'nadege' && !c.out);
    if (n) say(n, 'Quatre. On est quatre. Une équipe, ou un syndicat, selon le point de vue de Vasseur.', 4);
  }
  for (const ev of CL ? [] : EVENTS)
    if (!ST.S.ev[ev.t] && ST.S.t >= ev.t) {
      ST.S.ev[ev.t] = 1;
      ev.fn();
    }
  if (ST.S.t >= TL && !ST.noLimit) {
    fail(
      '18h00. Trop tard.',
      "Les portes se verrouillent, les badges sont coupés. L'équipe est officiellement licenciée, avec la reconnaissance chaleureuse de la direction et un pot de départ sans alcool."
    );
    return;
  }
  updateDoors();
  for (const n of ST.S.chars) {
    if (n.joined || ST.S.talked[n.id]) continue;
    for (const c of ST.S.chars) {
      if (!c.joined || c.f !== n.f || c.hide) continue;
      if (Math.hypot(c.x - n.x, c.y - n.y) < 2.6 && los(n.f, c.x, c.y, n.x, n.y)) {
        c.path = [];
        c.order = null;
        c.run = false;
        recruit(n, c);
        return;
      }
    }
  }
  if (ST.follow) followLeader(dt);
  for (const c of ST.S.chars) updateChar(c, dt);
  for (const e of ST.S.enemies) updateEnemy(e, dt);
  if (CL) {
    breaks();
    missionTick();
  }
  detect(dt);
  pcTick();
  for (let i = ST.S.puddles.length - 1; i >= 0; i--) {
    const p = ST.S.puddles[i];
    p.t += dt;
    if (p.t > 90) {
      ST.S.puddles.splice(i, 1);
      continue;
    }
    for (const e of ST.S.enemies) {
      if (e.f !== p.f || e.ko || e.type === 'camera' || e.calm) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) < 0.95) {
        e.ko = true;
        if (ST.S.stats) ST.S.stats.ko++;
        e.koT = 0;
        e.koDur = 35;
        e.state = 'ko';
        e.path = [];
        e.det = 0;
        e.talk = 0;
        say(e, 'Aaah !', 1.8);
        snd(150, 0.25, 'sine', 0.08);
        toast(e.name + ' glisse sur la flaque', 'g');
        for (let k = 0; k < 10; k++)
          ST.P.push({
            f: e.f,
            x: e.x,
            y: e.y,
            z: 34,
            vx: rnd(-1.2, 1.2),
            vy: rnd(-1.2, 1.2),
            vz: rnd(10, 30),
            life: 0.8,
            col: '#ffd54a',
            sz: 2.4
          });
        ST.S.puddles.splice(i, 1);
        break;
      }
    }
  }
  if (ST.S.alertT > 0) ST.S.alertT -= dt;
  for (const p of ST.PR) {
    p.t += dt;
    if (p.t >= p.dur && !p.done) {
      p.done = true;
      if (p.kind === 'clope') smokeBreak(getE(p.eid));
      else hear(p.f, p.x1, p.y1, 7);
      snd(180, 0.2, 'square', 0.06, -60);
      for (let i = 0; i < 8; i++)
        ST.P.push({
          f: p.f,
          x: p.x1,
          y: p.y1,
          z: 4,
          vx: rnd(-1.5, 1.5),
          vy: rnd(-1.5, 1.5),
          vz: rnd(8, 20),
          life: 0.6,
          col: '#ffe08a',
          sz: 2
        });
      ST.P.push({
        f: p.f,
        x: p.x1,
        y: p.y1,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0.7,
        col: '#ffe08a',
        sz: 0,
        ring: true,
        age: 0
      });
    }
  }
  ST.PR = ST.PR.filter(p => !p.done);
  /* victoire : sur une carte de l'éditeur, tous les héros restants autour d'une sortie */
  if (CL) {
    const alive = ST.S.chars.filter(c => !c.out);
    for (const [f, x, y] of CL.exits)
      if (
        alive.length &&
        alive.every(c => c.f === f && !c.hide && Math.hypot(c.x - x - 0.5, c.y - y - 0.5) <= 3.4)
      ) {
        if (exitReached()) win();
        break;
      }
  } else if (ST.S.team.key && ST.S.chars.every(c => c.out || c.joined) && ST.S.chars.some(c => !c.out)) {
    const x = getXY();
    let ok = true;
    for (const c of ST.S.chars)
      if (!c.out && (c.f !== 0 || Math.hypot(c.x - x[0], c.y - x[1]) > 3.4 || c.hide)) ok = false;
    if (ok) win();
  }
}
/** Position d'un élément à pister (personnage ou ennemi) */
export function getXY() {
  return [21.5, 12.5];
}
