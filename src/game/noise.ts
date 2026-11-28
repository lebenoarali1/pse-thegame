/** Fichier : Réactions des ennemis aux événements : bruit entendu, pauses café et cigarette, SMS d'alerte vers le serveur */
import { ST } from './store';
import { passable } from './pathing';
import { CAFE, SMK } from './levelData';
import { BRK_SAY, COF_SAY, SMS_SAY } from './texts';
import { caption, say, toast, where } from './messages';
import type { Enemy } from './types';
/* bruit, clope, gobelet, café */
/** Hiérarchie des ordres : un ordre moins prioritaire n'écrase pas un ordre en cours plus prioritaire (E3-9). */
export const PRI = { cafe: 1, gobelet: 2, print: 3, lumiere: 4, reu: 5, serveur: 6, clope: 7 };
/** Indique si l'ennemi est déjà pris par une activité plus prioritaire */
export function busyWith(e: Enemy, p: number) {
  return (e.state === 'coffee' || e.state === 'clean' || e.state === 'break') && (e.pri || 0) > p;
}
export const OFF = [
  [0, 0],
  [0.9, 0.4],
  [-0.8, 0.6],
  [0.3, -0.9],
  [-0.5, -0.5]
];
/** Trouve une case libre proche d'un point */
export function spotNear(f: number, x: number, y: number, n: number) {
  const o = OFF[n % OFF.length];
  let tx = x + o[0],
    ty = y + o[1];
  if (!passable(f, Math.floor(tx), Math.floor(ty))) {
    tx = x;
    ty = y;
  }
  return [tx, ty];
}
/* Clope : UN garde va fumer au fumoir 60 s, vue réduite (enfumée) */
export function smokeBreak(e: Enemy) {
  const k = SMK[e.f];
  if (!e || e.ko || !k) return;
  if (e.state === 'chase') {
    return;
  }
  const p = spotNear(e.f, k.x, k.y, ST.S.enemies.filter(q => q.state === 'break').length);
  e.pri = PRI.clope;
  e.state = 'break';
  e.brk = {
    x: p[0],
    y: p[1],
    t: 0,
    arrived: false,
    dur: 60,
    face: Math.random() * 6.283,
    sy: Math.floor(Math.random() * BRK_SAY.length)
  };
  e.path = [];
  e.look = null;
  e.cln = null;
  e.wait = 0;
  e.talk = 0;
  say(e, BRK_SAY[e.brk.sy], 3);
  toast(e.name + ' file au fumoir pour 1 min, vue enfumée', 'g');
}
/* Café : un PNJ va à la cafétéria de l'étage */
export function goCoffee(e: Enemy, dur: number) {
  const k = CAFE[e.f];
  if (!k || e.ko || e.state === 'chase' || busyWith(e, PRI.cafe)) return false;
  e.pri = PRI.cafe;
  const p = spotNear(e.f, k.x, k.y, ST.S.enemies.filter(q => q.state === 'coffee').length);
  e.state = 'coffee';
  e.cof = { x: p[0], y: p[1], t: 0, arrived: false, dur, sy: Math.floor(Math.random() * COF_SAY.length) };
  e.path = [];
  e.look = null;
  e.cln = null;
  e.wait = 0;
  e.talk = 0;
  say(e, 'Un petit café, ça ne se refuse pas.', 3);
  return true;
}
/* SMS de Nadia : managers et techniciens filent en salle serveur */
export const MEET_SAY = [
  'Réunion sur la réunion de demain, sans ordre du jour.',
  'Qui a convoqué ? Moi non, et pourtant je suis là.',
  "Point d'étape sur l'étape du point.",
  "On attend le DG. Le DG n'attend personne."
];
export const SRV = { x: 4.5, y: 4.5 };
/** Envoie un SMS d'alerte aux employés quand le serveur est piraté */
export function smsServeur() {
  let n = 0;
  for (const e of ST.S.enemies) {
    if (
      e.f !== 1 ||
      e.ko ||
      e.state === 'chase' ||
      !(e.type === 'manager' || e.tech) ||
      busyWith(e, PRI.serveur)
    )
      continue;
    e.pri = PRI.serveur;
    const p = spotNear(1, SRV.x, SRV.y, n);
    e.state = 'coffee';
    e.cof = { x: p[0], y: p[1], t: 0, arrived: false, dur: 45, sy: 0, lines: SMS_SAY };
    e.path = [];
    e.look = null;
    e.cln = null;
    e.wait = 0;
    e.talk = 0;
    say(e, 'Un SMS : « Salle serveur, urgent ». Ça sent la panne.', 3.4);
    n++;
  }
  toast(
    n
      ? 'SMS envoyé : ' +
          n +
          ' manager' +
          (n > 1 ? 's' : '') +
          ' et technicien' +
          (n > 1 ? 's' : '') +
          ' filent en salle serveur (45 s)'
      : 'Personne à prévenir',
    'g'
  );
}
/* Gobelet : les PNJ proches vont nettoyer 10 s, puis (si l'étage a une cafétéria) prennent un café */
export function hear(f: number, x: number, y: number, r: number) {
  caption('Bruit ' + where(f, x, y));
  ST.P.push({ f, x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.9, col: '#ffa95a', sz: r, ring: true, age: 0 });
  for (const e of ST.S.enemies) {
    if (
      e.f !== f ||
      e.ko ||
      e.calm ||
      e.type === 'camera' ||
      e.state === 'chase' ||
      e.state === 'break' ||
      e.state === 'call' ||
      e.talk > 0 ||
      busyWith(e, PRI.gobelet)
    )
      continue;
    if (Math.hypot(e.x - x, e.y - y) <= r) {
      e.pri = PRI.gobelet;
      e.state = 'clean';
      e.cln = { x, y, t: 0, arrived: false, dur: 10 };
      e.look = null;
      e.cof = null;
      e.path = [];
      e.wait = 0;
      say(e, '?', 2.2);
    }
  }
}
