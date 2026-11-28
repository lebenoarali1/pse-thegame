/** Fichier : Retour des joueurs : fenêtre « Envoyer un retour » qui prépare un message avec le contexte et l'état de la partie, à copier ou à ouvrir en issue GitHub */
import { ST } from './store';
import { $ } from './utils';
import { SET, curDiff } from './settings';
import { toast } from './messages';
import { selectedLevelId } from './levels';

const REPO = 'lebenoarali1/pse-thegame';

/** Contexte lisible du retour : version, appareil, réglages, niveau, moment de la partie */
export function feedbackContext(): string {
  const s = ST.S;
  const lines = [
    'Version : ' + __APP_VERSION__ + ' (' + __BUILD_DATE__ + ')',
    'Appareil : ' + navigator.userAgent,
    'Écran : ' + window.innerWidth + 'x' + window.innerHeight,
    'Niveau : ' + selectedLevelId() + ', difficulté : ' + curDiff().n,
    'Réglages : texte ' +
      SET.text +
      ', contraste ' +
      SET.contrast +
      ', animations réduites ' +
      SET.calm +
      ', sous-titres ' +
      SET.captions
  ];
  if (s) {
    lines.push(
      'Partie : ' +
        Math.round(s.t) +
        ' s, étage affiché ' +
        ST.view +
        ', personnage actif ' +
        s.sel +
        (s.over ? ', fin : ' + s.over : ''),
      'Équipe : ' +
        s.chars.map(c => c.id + ' (étage ' + c.f + (c.joined ? '' : ', non recruté') + ')').join(', ')
    );
  }
  return lines.join('\n');
}

/** Message complet : commentaire, contexte et, si demandé, l'état complet de la partie */
export function feedbackText(comment: string, withState: boolean): string {
  return (
    (comment.trim() || '(sans commentaire)') +
    '\n\n--- Contexte ---\n' +
    feedbackContext() +
    (withState && ST.S ? '\n\n--- État de la partie (JSON) ---\n' + JSON.stringify(ST.S) : '')
  );
}

/** Adresse GitHub d'une nouvelle issue préremplie (contexte seulement, l'état complet est trop long pour une adresse) */
export function issueUrl(comment: string): string {
  const title = (comment.trim().split('\n')[0] || 'Retour de jeu').slice(0, 70);
  return (
    'https://github.com/' +
    REPO +
    '/issues/new?title=' +
    encodeURIComponent(title) +
    '&body=' +
    encodeURIComponent(feedbackText(comment, false))
  );
}

const area = () => $('fbTxt') as unknown as HTMLTextAreaElement;
$('mFeed').onclick = () => {
  $('menuBox').classList.remove('show');
  $('fbBox').classList.add('show');
};
$('fbClose').onclick = () => $('fbBox').classList.remove('show');
$('fbCopy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(feedbackText(area().value, true));
    toast('Retour copié avec l’état de la partie : collez-le dans un message', 'g');
  } catch {
    toast('Copie impossible : autorisez le presse-papiers', 'w');
  }
};
$('fbIssue').onclick = () => {
  window.open(issueUrl(area().value), '_blank', 'noopener');
};
