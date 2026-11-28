/** Fichier : Choix du niveau : liste des niveaux (démo et 20 niveaux à venir), puis écran de paramètres (difficulté, fond de carte) avant de commencer */
import { $ } from './utils';
import { STAGES, applyLevel, mapsFor, selectStage, selectedLevelId, selectedStageId } from './levels';
import { curDiff, nextDiff } from './settings';

let stage = selectedStageId();

const sel = (id: string) => $(id) as unknown as HTMLSelectElement;
/** Texte du niveau et du fond de carte retenus, affiché sur l'écran titre */
export function showChoice() {
  const s = STAGES.find(x => x.id === stage) || STAGES[0],
    m = mapsFor(stage).find(x => x.id === selectedLevelId()) || mapsFor(stage)[0];
  $('edUsed').textContent = 'Niveau : ' + s.name + (m ? ' · carte : ' + m.name : '');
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
    b.textContent = (s.playable ? '' : '🔒 ') + s.name;
    b.title = s.playable ? s.name : 'Bientôt disponible';
    b.dataset.stage = s.id;
    b.onclick = () => showSettings(s.id);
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
  if ($('lvSet').style.display === 'none') $('lvBox').classList.remove('show');
  else showList();
};
$('lvGo').onclick = () => {
  const m = mapsFor(stage).find(x => x.id === sel('lvMap').value) || mapsFor(stage)[0];
  if (m) applyLevel(m);
  showChoice();
  $('lvBox').classList.remove('show');
  $('bStart').click();
};
showChoice();
