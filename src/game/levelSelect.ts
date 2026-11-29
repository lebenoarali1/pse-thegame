/** Fichier : Choix du niveau : liste des niveaux (démo et 20 niveaux à venir), puis écran de paramètres (difficulté, fond de carte) avant de commencer */
import { $, PARTY } from './utils';
import { ADMIN_CODE, ADMIN_KEY, shippedMaps } from './mapTemplates';
import { PLAY_ID, savePlayCopy } from './maps';
import { tooBig } from './customLevel';
import { STAGES, applyLevel, mapsFor, selectStage, selectedLevelId, selectedStageId } from './levels';
import { curDiff, nextDiff } from './settings';

let stage = PARTY ? 'e14' : selectedStageId();

const sel = (id: string) => $(id) as unknown as HTMLSelectElement;
/** Texte du niveau et du fond de carte retenus, affiché sur l'écran titre */
export function showChoice() {
  const s = STAGES.find(x => x.id === stage) || STAGES[0],
    m = mapsFor(stage).find(x => x.id === selectedLevelId()) || mapsFor(stage)[0];
  $('edUsed').textContent = 'Niveau : ' + s.name + (m ? ' · carte : ' + m.name : '');
}
const UNLOCK = 'plansocial.unlock.';
/** Le code de ce niveau a-t-il déjà été saisi dans cette session ? */
function unlocked(id: string) {
  try {
    return sessionStorage.getItem(UNLOCK + id) === '1';
  } catch {
    return false;
  }
}
/** Lance un niveau à grille spéciale : la taille de la carte est fixée au chargement, la page se recharge */
function launchCoded(id: string) {
  try {
    sessionStorage.setItem(UNLOCK + id, '1');
    if (id === 'e14') sessionStorage.setItem('plansocial.party', '1');
  } catch {
    /* stockage indisponible */
  }
  location.reload();
}
/** Niveau protégé : pavé numérique, puis lancement si le code est bon */
function enterCoded(id: string, code: string, then?: () => void) {
  if (PARTY && id === 'e14') {
    $('lvBox').classList.remove('show');
    $('bStart').click();
    return;
  }
  if (unlocked(id)) {
    (then || (() => launchCoded(id)))();
    return;
  }
  let typed = '';
  const show = () => ($('cdShow').textContent = typed.padEnd(code.length, '·').split('').join(' '));
  const done = () => {
    window.removeEventListener('keydown', key);
    $('codeBox').classList.remove('show');
  };
  const push = (d: string) => {
    if (d === '<') typed = typed.slice(0, -1);
    else if (typed.length < code.length) typed += d;
    $('cdP').textContent = 'Entrez le code à ' + code.length + ' chiffres';
    show();
    if (typed.length === code.length) {
      if (typed === code) {
        done();
        (then || (() => launchCoded(id)))();
      } else {
        typed = '';
        $('cdP').textContent = 'Code incorrect';
        show();
      }
    }
  };
  const key = (ev: KeyboardEvent) => {
    if (/^[0-9]$/.test(ev.key)) push(ev.key);
    else if (ev.key === 'Backspace') push('<');
    else if (ev.key === 'Escape') done();
  };
  $('cdPad').innerHTML = '';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0'].forEach(d => {
    const b = document.createElement('button');
    b.className = 'btn s';
    b.textContent = d === '<' ? '⌫' : d;
    b.setAttribute('aria-label', d === '<' ? 'Effacer' : 'Chiffre ' + d);
    b.dataset.k = d;
    b.onclick = () => push(d);
    $('cdPad').appendChild(b);
  });
  $('cdCancel').onclick = done;
  window.addEventListener('keydown', key);
  $('cdP').textContent = 'Entrez le code à ' + code.length + ' chiffres';
  show();
  $('codeBox').classList.add('show');
}
/** Lance une carte de bureaux livrée : copie de jeu, puis la page se recharge directement sur la carte */
/** Identifiant de la carte livrée de la Démo bis */
export const BIS_ID = 'file-scenario-demo-bis';
function playShipped(id: string) {
  const m = shippedMaps(true).find(x => x.id === id);
  if (!m) return;
  const big = tooBig(m);
  if (big) {
    $('lvT').textContent = big;
    return;
  }
  if (!savePlayCopy(m)) return;
  try {
    sessionStorage.setItem('plansocial.custom', PLAY_ID);
  } catch {
    return;
  }
  location.hash = '#novid';
  location.reload();
}
/** Écran des cartes de bureaux : cinq plans, chacun sans puis avec PNJ */
function showMaps() {
  $('lvT').textContent = 'Cartes de bureaux';
  $('lvSet').style.display = 'none';
  $('lvList').style.display = '';
  $('lvList').innerHTML = '';
  for (const m of shippedMaps(true).filter(x => x.id.startsWith('file-livre-'))) {
    const b = document.createElement('button');
    b.className = 'btn s';
    b.textContent =
      m.name + ' · ' + m.w + ' × ' + m.h + (m.floors.length > 1 ? ' · ' + m.floors.length + ' étages' : '');
    b.dataset.map = m.id;
    b.onclick = () => playShipped(m.id);
    $('lvList').appendChild(b);
  }
}
/** Écran 1 : tous les niveaux, seuls les jouables sont actifs */
function showList() {
  $('lvT').textContent = 'Choix du niveau';
  $('lvSet').style.display = 'none';
  $('lvList').style.display = '';
  $('lvList').innerHTML = '';
  for (const s of STAGES) {
    const b = document.createElement('button');
    b.className = 'btn s' + (s.id === stage ? ' on' : '');
    b.disabled = !s.playable;
    b.textContent = (s.playable ? (s.code && !unlocked(s.id) ? '🔑 ' : '') : '🔒 ') + s.name;
    b.title = s.playable ? s.name : 'Bientôt disponible';
    b.dataset.stage = s.id;
    b.onclick = () =>
      s.id === 'cartes'
        ? showMaps()
        : s.id === 'bis'
          ? playShipped(BIS_ID)
          : s.code
            ? enterCoded(s.id, s.code)
            : showSettings(s.id);
    $('lvList').appendChild(b);
  }
}
/** Écran 2 : paramètres du niveau choisi (difficulté et fond de carte) */
function showSettings(id: string) {
  stage = id;
  selectStage(id);
  const s = STAGES.find(x => x.id === id) as (typeof STAGES)[number];
  $('lvT').textContent = s.name;
  $('lvList').style.display = 'none';
  $('lvSet').style.display = '';
  $('lvName').textContent = 'Réglez la partie avant de commencer.';
  $('lvDiff').textContent = 'Difficulté : ' + curDiff().n;
  const el = sel('lvMap');
  el.innerHTML = '';
  for (const m of mapsFor(id)) {
    const o = document.createElement('option');
    o.value = m.id;
    o.textContent = m.name;
    el.appendChild(o);
  }
  const cur = selectedLevelId();
  el.value = mapsFor(id).some(m => m.id === cur) ? cur : mapsFor(id)[0].id;
}
/** Menu Administration : code 1234 (retenu pour la session), puis choix du niveau et éditeur de cartes */
function openAdmin() {
  try {
    sessionStorage.setItem(ADMIN_KEY, '1');
  } catch {
    /* stockage indisponible */
  }
  $('admBox').classList.add('show');
}
$('bAdmin').onclick = () => enterCoded('admin', ADMIN_CODE, openAdmin);
$('admBack').onclick = () => $('admBox').classList.remove('show');
$('bLevels').onclick = () => {
  $('lvBox').classList.add('show');
  showList();
};
$('lvDiff').onclick = () => {
  nextDiff();
  $('lvDiff').textContent = 'Difficulté : ' + curDiff().n;
  $('bDiff').textContent = 'Difficulté : ' + curDiff().n;
};
$('lvBack').onclick = () => {
  if ($('lvT').textContent === 'Cartes de bureaux') showList();
  else if ($('lvSet').style.display === 'none') $('lvBox').classList.remove('show');
  else showList();
};
$('lvGo').onclick = () => {
  if (PARTY) {
    /* on quitte l'étage 14 : la grille de la démo se recharge avec la page */
    try {
      sessionStorage.removeItem('plansocial.party');
    } catch {
      /* stockage indisponible */
    }
    location.reload();
    return;
  }
  const m = mapsFor(stage).find(x => x.id === sel('lvMap').value) || mapsFor(stage)[0];
  if (m) applyLevel(m);
  showChoice();
  $('lvBox').classList.remove('show');
  $('admBox').classList.remove('show');
  $('bStart').click();
};
showChoice();
