/** Fichier : Indices révélés par les dialogues : une icône qui pulse, un clic ouvre le texte, un second clic la fait disparaître */
import { $ } from './utils';
import { snd } from './sound';

/** Indices du jeu : icône et texte court (le texte n'apparaît qu'au toucher) */
export const CLUES: Record<string, { ic: string; t: string }> = {
  dg: { ic: '🕕', t: 'Le DG sort seul vers 18h, par le couloir est : son bureau sera libre.' },
  code: { ic: '🖥️', t: 'Le code du coffre est sur le serveur, au nord-ouest. Nadia le pirate en 6 s.' }
};
/** Fait apparaître l'icône d'un indice (une seule fois par indice) */
export function revealClue(id: string) {
  const c = CLUES[id],
    box = $('clueFly');
  if (!c || box.querySelector('[data-clue="' + id + '"]')) return;
  const b = document.createElement('button');
  b.className = 'clue';
  b.dataset.clue = id;
  b.title = 'Nouvel indice : toucher pour lire';
  b.setAttribute('aria-label', 'Nouvel indice, toucher pour lire');
  b.innerHTML = '<span class="ic">' + c.ic + '</span><span class="tx">' + c.t + '</span>';
  /* premier clic : le texte s'ouvre ; second clic : l'indice disparaît */
  b.onclick = () => {
    if (b.classList.contains('open')) b.remove();
    else {
      b.classList.add('open');
      b.title = 'Toucher pour fermer';
      b.setAttribute('aria-label', c.t + ' Toucher pour fermer.');
    }
  };
  box.appendChild(b);
  snd(1175, 0.12, 'triangle', 0.05);
  setTimeout(() => snd(1568, 0.2, 'triangle', 0.05), 110);
}
/** Efface tous les indices affichés (nouvelle partie, chargement) */
export function clearClues() {
  $('clueFly').innerHTML = '';
}
/** Place la pile d'icônes sous le panneau du chrono, quel que soit le nombre de lignes de l'objectif */
export function placeClues() {
  const box = $('clueFly');
  if (!box.firstChild) return;
  const y = Math.round($('tl').getBoundingClientRect().bottom + 8);
  if (box.dataset.y !== String(y)) {
    box.dataset.y = String(y);
    box.style.top = y + 'px';
  }
}
