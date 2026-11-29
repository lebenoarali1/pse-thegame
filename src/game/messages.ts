/** Fichier : Messages à l'écran : bulles de parole, toasts, indices, écrans de victoire et d'échec */
import { ST } from './store';
import { $, CMAP } from './utils';
import { snd } from './sound';
import { TL } from './state';
import { HINTS } from './texts';
import { SET } from './settings';
import { computeScore, saveRecord, saveScore, scoreText } from './score';
import { bonusCount } from './missionRun';
import { missionTitle } from './mission';
import { hintSeen, markHint } from './persist';
import { BIS_ID, launchShipped, leaveMap } from './launch';
import type { Character, Enemy } from './types';
/* messages */
/** Bouton d'enchaînement de l'écran de fin : un libellé et une action, ou rien */
function nextButton(label?: string, go?: () => void) {
  const b = $('bNext');
  b.style.display = label ? '' : 'none';
  b.textContent = label || '';
  b.onclick = go || null;
}
export function toast(t: string, cls = '') {
  const d = document.createElement('div');
  d.className = 't ' + cls;
  d.textContent = t;
  $('toast').appendChild(d);
  while ($('toast').children.length > (cls === 'h' ? 4 : 3)) $('toast').firstChild?.remove();
  setTimeout(() => d.remove(), cls === 'h' ? 8000 : 4200);
}
/** Sous-titre visuel d'un son important (si l'option est active) : s'affiche 2,5 s en bas de l'écran */
export function caption(t: string) {
  if (!SET.captions) return;
  const el = $('cap');
  el.textContent = '🔊 ' + t;
  el.classList.add('on');
  clearTimeout(capT);
  capT = window.setTimeout(() => el.classList.remove('on'), 2500);
}
let capT = 0;
/** Fait dire une phrase à un personnage (bulle de parole) */
export function say(e: Character | Enemy, t: string, d = 2.4) {
  e.say = t;
  e.sayT = d;
}
/** Lieu lisible d'un incident, pour expliquer une défaite (E2-4). */
export function where(f: number, x: number, y: number) {
  return (
    (['au rez-de-chaussée', "à l'étage 1", "à l'étage 2"][f] || "dans l'immeuble") +
    ', ' +
    (x < 8 ? 'côté ouest' : x > 16 ? 'côté est' : 'au centre') +
    (y < 5 ? ', au nord' : y > 9 ? ', au sud' : '')
  );
}
/** Courte séquence et réplique de clôture selon l'issue (E7-4). */
const SCENES: Record<string, { s: string[]; q: string }> = {
  win: {
    s: ['🛗', '🏃', '🚪', '🎉'],
    q: "« Pour une fois, c'est la direction qui va devoir se justifier. »"
  },
  corps: {
    s: ['😴', '👀', '😱', '🚨'],
    q: "« Il dort au bureau depuis des années, mais là, c'est visible. »"
  },
  temps: { s: ['⏰', '🔔', '🔒', '📦'], q: '« Les cartons étaient déjà prêts. Ça aide. »' },
  equipe: {
    s: ['💼', '👋', '🚪', '📄'],
    q: '« Merci pour votre engagement. Voici votre solde de tout compte. »'
  },
  kevin: { s: ['🧒', '👀', '❗', '🚨'], q: '« Un stagiaire ? Ici ? À cette heure ? »' },
  defaut: {
    s: ['👮', '📣', '🚨', '📄'],
    q: "« Il y a un process pour être suspect, et vous ne l'avez pas suivi. »"
  }
};
/** Affiche une scène de texte */
function scene(k: string) {
  const sc = SCENES[k] || SCENES.defaut;
  $('eS').innerHTML = sc.s
    .map((e, i) => '<span style="animation-delay:' + i * 0.35 + 's">' + e + '</span>')
    .join('');
  $('eQ').textContent = sc.q;
}
/** Écran de défaite */
export function fail(title: string, text: string) {
  if (ST.S.over) return;
  ST.S.over = 'fail';
  $('eSc').textContent = '';
  scene(
    /Corps/.test(title)
      ? 'corps'
      : /18h00/.test(title)
        ? 'temps'
        : /Équipe/.test(title)
          ? 'equipe'
          : /Kévin/.test(title)
            ? 'kevin'
            : 'defaut'
  );
  snd(160, 0.7, 'sawtooth', 0.07, -90);
  $('eT').textContent = title;
  $('eP').textContent = text;
  $('bRetry').style.display = ST.lastSave ? '' : 'none';
  nextButton();
  $('end').classList.add('show');
}
/** Écran de victoire */
export function win() {
  if (ST.S.over) return;
  ST.S.over = 'win';
  scene('win');
  snd(660, 0.15, 'triangle', 0.07);
  setTimeout(() => snd(880, 0.3, 'triangle', 0.07), 150);
  const left = Math.max(0, Math.round(TL - ST.S.t));
  const bo = CMAP ? bonusCount() : undefined,
    sc = computeScore(bo);
  if (CMAP) {
    const mi = CMAP.mission,
      rec = saveRecord(CMAP.id, sc),
      gone = ST.S.chars.filter(c => c.out).length;
    $('eT').textContent = mi ? 'Mission accomplie' : 'Sortie atteinte !';
    $('eP').textContent =
      (mi?.outro ? mi.outro + ' ' : '') +
      'Sortie de « ' +
      missionTitle(CMAP) +
      ' » avec ' +
      Math.floor(left / (TL / 15)) +
      ' min ' +
      Math.round(((left % (TL / 15)) / (TL / 15)) * 60) +
      ' s à la clé' +
      (gone ? ', ' + gone + ' héros en moins' : '') +
      (bo && bo.total
        ? ', ' + bo.done + ' objectif' + (bo.done > 1 ? 's' : '') + ' bonus sur ' + bo.total
        : '') +
      '.';
    $('eSc').textContent =
      'Score ' +
      sc.total +
      ' / 1000, note ' +
      sc.grade +
      '. Temps ' +
      sc.time +
      ' + discrétion ' +
      sc.discretion +
      ' + équipe ' +
      sc.team +
      (sc.bonus ? ' + bonus ' + sc.bonus : '') +
      '. ' +
      (rec.best
        ? rec.prev
          ? 'Nouveau record (ancien : ' + rec.prev.total + ').'
          : 'Premier score enregistré pour cette carte.'
        : 'Record de la carte : ' + (rec.prev as { total: number }).total + '.');
    $('bRetry').style.display = 'none';
    nextButton('Retour à la démo', leaveMap);
    $('end').classList.add('show');
    return;
  }
  $('eT').textContent = 'Dehors, tous les quatre !';
  $('eP').textContent =
    "Ils sortent par l'ascenseur de service avec la clé du DG, " +
    Math.floor(left / (TL / 15)) +
    ' min ' +
    (left % (TL / 15) ? Math.round(((left % (TL / 15)) / (TL / 15)) * 60) : 0) +
    ' s avant la réunion de 18h. Le plan social va devoir négocier, ce qui sera une première pour la direction. Vasseur, lui, cherche encore son dossier. ' +
    (ST.S.age === 7
      ? "Kévin, 7 ans (si on l'en croit), a tenu la porte."
      : ST.S.age === 77
        ? 'Kévin, 77 ans, a tenu la porte et pris sa retraite dans la foulée.'
        : "Quant à l'âge de Kévin, le mystère reste entier.");
  $('eSc').textContent = scoreText(sc, saveScore(sc));
  $('bRetry').style.display = 'none';
  nextButton('Enchaîner : Démo bis, La Liste', () => launchShipped(BIS_ID));
  $('end').classList.add('show');
}

/** Écran de fin de l'étage 14 : tous les héros passent la porte du dernier étage */
export function partyWin() {
  if (ST.S.over) return;
  ST.S.over = 'win';
  $('eSc').textContent = '';
  $('eS').innerHTML = ['🥳', '🏓', '🌃', '🚪']
    .map((e, i) => '<span style="animation-delay:' + i * 0.35 + 's">' + e + '</span>')
    .join('');
  $('eQ').textContent = '« La chaîne de validation a validé. Le dernier étage attend. »';
  snd(660, 0.15, 'triangle', 0.07);
  setTimeout(() => snd(880, 0.3, 'triangle', 0.07), 150);
  $('eT').textContent = 'Étage 14 terminé';
  $('eP').textContent =
    'Sam est parti sous les applaudissements, les managers ont rangé leur cravate et la porte de la terrasse est ouverte. Prochaine étape : le dernier étage, la direction générale (à venir).';
  $('bRetry').style.display = 'none';
  nextButton();
  $('end').classList.add('show');
}

/** Affiche une astuce une seule fois (mémorisée dans le navigateur). */
export function hintOnce(id: string) {
  const t = HINTS[id];
  if (!t || hintSeen(id)) return;
  markHint(id);
  toast(t, 'h');
}
