/** Fichier : Point d'entrée : écran de démarrage, lancement de la vidéo puis de la partie, boucle principale (logique, rendu, vidéo) et accès de test window.__G */
import { ST } from './store';
import { VH, VW, render, resize } from './renderLoop';
import { KEYS, cam, getC, getE, newState, selC } from './state';
import { buildFloor } from './renderFloors';
import { buildActs, mkUI, selectChar, updateUI } from './ui';
import { $, CMAP, NF, PARTY, iso } from './utils';
import { PONG } from './party/pong';
import { DGFIGHT } from './minigames/dgFight';
import { LOCKPICK } from './minigames/lockpick';
import { partyIntro, partyJump, syncPartyMap } from './party/script';
import { fxTick } from './events';
import { commitMap, openEditor } from './editor';
import { E as ED } from './editorState';
import { allLevels, applyLevel, applySelectedLevel } from './levels';
import { win } from './messages';
import { update } from './logicLoop';
import { VID, playVid, startGame, vidFrame, vidLoop, skipPart } from './video';
import { MAP } from './levelData';
import { pcChoose, pcOpen, pcm } from './pcMenu';
import { advDlg, beginRun, recruit } from './dialogues';
import { doAction, gotoPos } from './powers';
import { quickLoad, quickSave, rotateView, tapAt, toWorld } from './input';
import { startMusic, currentMode } from './music';
import './feedback';
import './levelSelect';
import { goCoffee, hear, smokeBreak } from './noise';
import { findPath } from './pathing';
import { goalLines } from './missionRun';
import { missionTitle } from './mission';
/* démarrage */
resize();
if (PARTY) {
  document.body.classList.add('party');
  $('intro').querySelector('p')!.innerHTML =
    '<b>Étage 14 : le pot de départ de Sam.</b> Faites boire les managers, gagnez le tournoi de beer pong, trouvez des feuilles et montez sur la terrasse : la porte du dernier étage vous attend.';
  $('intro').querySelector('.sub')!.textContent = "L'avant-dernier étage";
  $('bResume').style.display = 'none';
}
if (CMAP) {
  /* carte de l'éditeur : pas de vidéo ni de sauvegarde de la démo, une sortie vers la démo */
  document.body.classList.add('custom');
  const p = $('intro').querySelector('p')!;
  p.textContent = '';
  const mi = CMAP.mission;
  if (mi?.briefing) {
    /* mission : le briefing, puis la liste des objectifs */
    const paras = mi.briefing.split(/\n\s*\n/).filter(Boolean);
    p.textContent = paras[0];
    let last: Element = p;
    for (const t of paras.slice(1)) {
      const q = document.createElement('p');
      q.textContent = t;
      last.after(q);
      last = q;
    }
    const box = document.createElement('div');
    box.id = 'misGoals';
    box.style.textAlign = 'left';
    box.innerHTML = goalLines()
      .map(([, h]) => '<div class="gl">▶ ' + h + '</div>')
      .join('');
    last.after(box);
    $('intro').querySelector('.sub')!.textContent = missionTitle(CMAP);
  } else {
    const b = document.createElement('b');
    b.textContent = CMAP.name;
    p.append(b, ' : votre carte. Rejoignez la sortie avec les quatre héros avant la fin du temps.');
    $('intro').querySelector('.sub')!.textContent = "Carte de l'éditeur";
  }
  $('bResume').style.display = 'none';
  $('edUsed').textContent = 'Carte : ' + CMAP.name + ' · ' + CMAP.w + ' × ' + CMAP.h;
  $('bQuit').style.display = '';
  $('bQuit').onclick = () => {
    try {
      sessionStorage.removeItem('plansocial.custom');
    } catch {
      /* stockage indisponible */
    }
    location.reload();
  };
}
for (let f = 0; f < NF; f++) {
  ST.S = ST.S || newState();
  buildFloor(f);
}
ST.S = newState();
mkUI();
buildActs();
ST.zoom = VW < 620 ? 0.8 : 1;
{
  const c = selC(),
    p = iso(c.x, c.y);
  cam.x = p[0];
  cam.y = p[1];
}
export let last = performance.now();
export const acc = 0;
/** Une image de la boucle principale : logique, rendu et vidéo selon l'écran affiché */
export function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fxTick(dt);
  if (ST.dlg && ST.dlg.cur && ST.dlg.pos < ST.dlg.cur.length) {
    ST.dlg.pos = Math.min(ST.dlg.cur.length, ST.dlg.pos + dt * 75);
    $('dTxt').textContent = ST.dlg.cur.slice(0, Math.floor(ST.dlg.pos));
  }
  if (ST.started && !ST.paused && !ST.S.over && !ST.dlg) {
    const step = dt * ST.spd;
    const n = Math.ceil(step / 0.025);
    for (let i = 0; i < n; i++) update(step / n);
  }
  render(dt);
  if (now - ST.lastUI > 100) {
    ST.lastUI = now;
    updateUI();
  }
  ST.fCount++;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (location.hash !== '#novid' && !PARTY && !CMAP) {
  /* le son démarre dès la première image : on attend un geste (obligatoire sur mobile) pour débloquer l'audio puis lancer la vidéo */
  const gate = $('gate');
  gate.classList.add('show');
  const go = () => {
    window.removeEventListener('pointerdown', go);
    window.removeEventListener('keydown', go);
    try {
      if (!ST.AC) ST.AC = new (window.AudioContext || window.webkitAudioContext)();
      void ST.AC.resume();
    } catch (e) {
      /* audio indisponible */
    }
    gate.classList.remove('show');
    playVid(() => {});
  };
  window.addEventListener('pointerdown', go);
  window.addEventListener('keydown', go);
}
startMusic();
if ('serviceWorker' in navigator && location.protocol === 'https:')
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
if (!PARTY && !CMAP) applySelectedLevel();
window.__G = {
  render,
  PONG,
  DGFIGHT,
  LOCKPICK,
  partyIntro,
  partyJump,
  syncPartyMap,
  smokeBreak,
  goCoffee,
  applyLevel,
  allLevels,
  commitMap,
  openEditor,
  ED,
  win,
  rotateView,
  toWorld,
  skipPart,
  vidLoop,
  MAP,
  pcChoose,
  pcOpen,
  get pcm() {
    return pcm;
  },
  vidFrame,
  VID,
  KEYS,
  iso,
  cam,
  get VW() {
    return VW;
  },
  get P() {
    return ST.P;
  },
  hear,
  get musicMode() {
    return currentMode();
  },
  get VH() {
    return VH;
  },
  get dlg() {
    return ST.dlg;
  },
  advDlg,
  beginRun,
  recruit,
  gotoPos,
  getC,
  getE,
  get S() {
    return ST.S;
  },
  update,
  doAction,
  tapAt,
  findPath,
  selectChar,
  startGame,
  get view() {
    return ST.view;
  },
  set view(v: number) {
    ST.view = v;
  },
  get paused() {
    return ST.paused;
  },
  set paused(v: boolean) {
    ST.paused = v;
  },
  get showCones() {
    return ST.showCones;
  },
  set started(v: boolean) {
    ST.started = v;
  },
  quickSave,
  quickLoad,
  get zoom() {
    return ST.zoom;
  }
};
