/** Fichier : Branchement des mini jeux dans la partie : combat contre le DG (Max) et piratage de la porte sécurisée du serveur (Nadia) */
import { ST } from '../store';
import { say, toast } from '../messages';
import { hear } from '../noise';
import { snd } from '../sound';
import { startBusy } from '../powers';
import type { Character, Enemy } from '../types';
import { DGFIGHT, openDgFight } from './dgFight';
import { LOCKPICK, openLockpick } from './lockpick';

/** Durée (s) pendant laquelle la porte reste ouverte après un piratage réussi */
export const LOCK_OPEN_S = 30;
/** Durée (s) du verrou bloqué après un échec (alarme) */
export const LOCK_JAM_S = 25;
/** Durée (s) pendant laquelle le DG reste sur ses gardes après une défaite de Max */
export const DG_GUARD_S = 30;
/** Un mini jeu est-il ouvert ? */
export const mgOpen = () => DGFIGHT.open || LOCKPICK.open;

/** Max arrive au contact du DG : combat en mini jeu au lieu d'un coup immédiat */
export function dgBattle(c: Character, e: Enemy) {
  if (DGFIGHT.open) return;
  c.path = [];
  c.order = null;
  const wait = Math.ceil((e.fightCd || 0) - ST.S.t);
  if (wait > 0) {
    toast('M. Vasseur est sur ses gardes : encore ' + wait + ' s', 'w');
    say(c, 'Il me regarde de travers. Plus tard.', 2.2);
    return;
  }
  e.freeze = 3;
  say(c, 'Excusez-moi, monsieur. Un petit coup de serpillière ?', 2.6);
  openDgFight(e.name, won => {
    e.freeze = 0;
    if (won) {
      startBusy(c, 'ko', 0.7, { eid: e.id });
    } else if (won === false) {
      e.fightCd = ST.S.t + DG_GUARD_S;
      hear(c.f, c.x, c.y, 9);
      startBusy(c, 'stun', 5);
      toast(
        'Max est sonné 5 s : le vacarme attire du monde, M. Vasseur reste sur ses gardes ' +
          DG_GUARD_S +
          ' s',
        'r'
      );
      say(c, 'Ma serpillière... et ma dignité.', 2.8);
    }
  });
}

/** Nadia est près de la porte sécurisée : mini jeu de digicode */
export function crackDoor(c: Character, d: { f: number; x: number; y: number }) {
  if (LOCKPICK.open) return;
  const k = d.f + ',' + d.x + ',' + d.y,
    wait = Math.ceil((Number(ST.S.flags['lock_' + k]) || 0) - ST.S.t);
  if (wait > 0) {
    toast('Verrou bloqué : encore ' + wait + ' s', 'w');
    say(c, 'Le verrou est grillé, patience.', 2);
    return;
  }
  say(c, 'Digicode à neuf touches. Mon dessert préféré.', 2.4);
  openLockpick(won => {
    if (won) {
      ST.S.doorHack[k] = ST.S.t + LOCK_OPEN_S;
      toast('Porte du serveur ouverte ' + LOCK_OPEN_S + ' s', 'g');
      say(c, 'Sésame, ouvre-toi. Mot de passe : 0000.', 2.8);
      snd(880, 0.15, 'triangle', 0.06);
    } else if (won === false) {
      ST.S.flags['lock_' + k] = ST.S.t + LOCK_JAM_S;
      hear(d.f, d.x + 0.5, d.y + 0.5, 10);
      toast('Alarme du verrou : porte bloquée ' + LOCK_JAM_S + ' s, le bruit attire du monde', 'r');
      say(c, 'Oups. Ça sonne dans tout le couloir.', 2.6);
    }
  });
}
