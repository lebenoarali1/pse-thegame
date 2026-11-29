/** Fichier : Mission d'une carte jouée : objets à récupérer (ramassés en passant dessus, perdus si le porteur est pris), fichiers à télécharger, messages minutés, objectifs affichés, condition de victoire */
import { ST } from './store';
import { CMAP, esc } from './utils';
import { goalsOf, type Goal } from './mission';
import { say, toast } from './messages';
import { snd } from './sound';
import { getC } from './state';
import type { Character, PcAction } from './types';

/** Distance (cases) à laquelle un héros ramasse un objet */
export const PICK_DIST = 0.9;
/** Durée du téléchargement (secondes de piratage) */
export const DL_SECS = 10;
/** Les objectifs de la carte jouée (vide sur la démo) */
export const GOALS: Goal[] = CMAP ? goalsOf(CMAP) : [];
const NAMES: Record<string, string> = { kevin: 'Kévin', nadege: 'Nadia', marc: 'Djibril', jordan: 'Max' };
/** État de la mission, créé à la demande */
export function mis() {
  return (ST.S.mis = ST.S.mis || { done: {}, held: {}, msgs: {} });
}
/** Objectif fait (faux avant que la partie existe : le briefing lit la liste avant le début) */
export const isDone = (g: Goal) => !!ST.S?.mis?.done[g.id];
/** Tous les objectifs obligatoires sont faits */
export const complete = () => GOALS.every(g => !g.req || isDone(g));
/** Objectifs bonus : faits et total */
export function bonusCount(): { done: number; total: number } {
  const b = GOALS.filter(g => !g.req);
  return { done: b.filter(isDone).length, total: b.length };
}
/** Les objectifs obligatoires qui restent à faire */
export const missing = () => GOALS.filter(g => g.req && !isDone(g));
const label = (g: Goal) => g.label;

/** Un héros ramasse un objet */
function pick(g: Goal, c: Character) {
  const m = mis();
  m.held[g.id] = c.id;
  m.done[g.id] = ST.S.t;
  toast(g.icon + ' ' + g.label.replace('Récupérer ', '') + ' : ' + NAMES[c.id] + ' le porte', 'g');
  say(c, 'Je le garde sur moi.', 2);
  snd(784, 0.12, 'triangle', 0.06);
  setTimeout(() => snd(1046, 0.2, 'triangle', 0.05), 110);
}
/** Mise à jour de la mission : ramassage, objets perdus, messages minutés */
export function missionTick() {
  if (!CMAP) return;
  const m = mis(),
    t = ST.S.t;
  for (const g of GOALS) {
    if (g.kind !== 'item') continue;
    const by = m.held[g.id];
    if (by) {
      /* le porteur est pris : l'objet retourne à sa place */
      if (getC(by)?.out) {
        delete m.held[g.id];
        delete m.done[g.id];
        toast(g.icon + ' ' + NAMES[by] + ' est pris : l’objet retourne à sa place', 'w');
      }
      continue;
    }
    for (const c of ST.S.chars) {
      if (c.out || !c.joined || c.hide || c.f !== g.f) continue;
      if (Math.hypot(c.x - g.x - 0.5, c.y - g.y - 0.5) > PICK_DIST) continue;
      if (g.who && g.who !== c.id) {
        if (!m.msgs['w' + g.id]) {
          m.msgs['w' + g.id] = 1;
          toast(g.icon + ' Seul ' + NAMES[g.who] + ' peut prendre cet objet', 'w');
        }
        continue;
      }
      pick(g, c);
      break;
    }
  }
  for (const [i, q] of (CMAP.mission?.msgs || []).entries()) {
    if (t < q.t || m.msgs['m' + i]) continue;
    m.msgs['m' + i] = 1;
    const c = q.who ? getC(q.who) : undefined;
    if (c && !c.out) say(c, q.text, 4.5);
    else toast(q.text, 'h');
  }
}
/** Actions d'ordinateur ajoutées par la mission : télécharger le fichier de cet ordinateur */
export function missionPcExtras(f: number, x: number, y: number): PcAction[] {
  const g = GOALS.find(q => q.kind === 'dl' && q.f === f && q.x === x && q.y === y);
  if (!g || isDone(g)) return [];
  return [
    {
      k: 'dl',
      i: '💾',
      n: g.label,
      s: g.req ? 'Objectif de la mission' : 'Objectif bonus',
      t: DL_SECS
    }
  ];
}
/** Le téléchargement est terminé */
export function missionDownloaded(c: Character, f: number, x: number, y: number) {
  const g = GOALS.find(q => q.kind === 'dl' && q.f === f && q.x === x && q.y === y);
  if (!g || isDone(g)) return;
  mis().done[g.id] = ST.S.t;
  toast('💾 ' + g.label.replace('Télécharger ', '') + ' : transfert terminé', 'g');
  say(c, 'Copie faite. Je ne lirai pas, enfin pas tout de suite.', 3);
  snd(880, 0.15, 'triangle', 0.06);
}
/** Dernier avertissement « objectif manquant » (secondes de jeu) */
let warnAt = -99;
/** Les héros sont à la sortie : on gagne si tout est fait, sinon on dit ce qui manque */
export function exitReached(): boolean {
  if (complete()) return true;
  if (ST.S.t - warnAt > 6) {
    warnAt = ST.S.t;
    const g = missing()[0];
    toast('Pas encore : ' + label(g), 'w');
  }
  return false;
}
const heldBy = (g: Goal) => {
  const by = ST.S?.mis?.held[g.id];
  return by ? ' (porté par ' + NAMES[by] + ')' : '';
};
/** Liste des objectifs pour le panneau : [fait, html] */
export function goalLines(): [boolean, string][] {
  const L: [boolean, string][] = [];
  for (const g of GOALS.filter(q => q.req)) L.push([isDone(g), goalHtml(g)]);
  for (const g of GOALS.filter(q => !q.req)) L.push([isDone(g), 'Bonus : ' + goalHtml(g)]);
  const lim = CMAP?.mission?.limit;
  L.push([
    false,
    '<b>Tous</b> rejoignent la sortie ⬆' + (lim ? '' : ' avant la fin du temps') + ', sans se faire repérer'
  ]);
  return L;
}
function goalHtml(g: Goal): string {
  return (
    g.icon +
    ' ' +
    esc(g.label) +
    esc(heldBy(g)) +
    (g.hint && !isDone(g) ? ' <small>' + esc(g.hint) + '</small>' : '')
  );
}
/** Objectif courant en une ligne */
export function currentLine(): string {
  const g = missing()[0];
  if (!g) return 'Rejoindre la sortie ⬆ avec les héros encore en jeu';
  return '<b>' + g.icon + ' ' + esc(g.label) + '</b>' + (g.hint ? ' : ' + esc(g.hint) : '');
}
