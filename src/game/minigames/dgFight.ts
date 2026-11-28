/** Fichier : Mini jeu du DG : Max enchaîne cinq coups (flèches à presser avant la fin du temps) pour assommer M. Vasseur, qui se défend */
import { clamp } from '../utils';
import { snd } from '../sound';
import { figure, mgBox, mgHide, mgShow, q } from './box';

const DIRS = [
  { k: 'ArrowLeft', alt: 'q', a: '←', n: 'Coup de serpillière' },
  { k: 'ArrowUp', alt: 'z', a: '↑', n: 'Coup de manche' },
  { k: 'ArrowRight', alt: 'd', a: '→', n: 'Coup de seau' },
  { k: 'ArrowDown', alt: 's', a: '↓', n: 'Balayette' }
];
const HITS = 5,
  LIVES = 3;
export interface FightState {
  phase: 'intro' | 'play' | 'end';
  hp: number;
  lives: number;
  dir: number;
  left: number;
  won: boolean;
}
/** Accès de test : lire l'état, presser une direction, faire avancer le temps */
export const DGFIGHT = {
  open: false,
  start: () => undefined as void,
  press: (_d: number) => undefined as void,
  step: (_dt: number) => undefined as void,
  state: (): FightState => ({ phase: 'end', hp: 0, lives: 0, dir: 0, left: 0, won: false })
};

/** Ouvre le combat : `cb(true)` si le DG est assommé, `cb(false)` si Max est repoussé, `cb(null)` si on abandonne */
export function openDgFight(name: string, cb: (won: boolean | null) => void) {
  mgBox(
    'mgDg',
    '<h2 id="dgT" style="font-size:24px"></h2><canvas id="dgCv" width="320" height="230" style="max-width:100%;border-radius:10px"></canvas>' +
      '<p id="dgMsg" aria-live="polite" style="min-height:2.6em"></p>' +
      '<div class="mgpad" id="dgPad">' +
      DIRS.map(
        (d, i) => '<button class="btn" data-d="' + i + '" aria-label="' + d.n + '">' + d.a + '</button>'
      ).join('') +
      '</div><button class="btn" id="dgGo">Commencer</button><button class="btn s" id="dgQuit">Abandonner</button>'
  );
  const cv = q<HTMLCanvasElement>('dgCv'),
    g = cv.getContext('2d') as CanvasRenderingContext2D;
  const S = {
    phase: 'intro' as FightState['phase'],
    hp: HITS,
    lives: LIVES,
    n: 0,
    dir: 0,
    left: 0,
    max: 1.5,
    gap: 0,
    t: 0,
    won: false,
    shake: 0,
    flash: '',
    last: performance.now()
  };
  q('dgT').textContent = 'Max contre ' + name;
  const msg = (m: string) => (q('dgMsg').textContent = m);
  msg(name + ' ne se laisse pas faire : enchaînez 5 coups, le bon bouton à chaque fois. 3 vies');
  q('dgGo').textContent = 'Commencer';
  q('dgGo').style.display = '';
  mgShow('mgDg');
  DGFIGHT.open = true;
  const next = () => {
    S.dir = Math.floor(Math.random() * 4);
    S.max = clamp(1.6 - S.n * 0.14, 0.95, 1.6);
    S.left = S.max;
    S.gap = 0;
  };
  const end = (won: boolean) => {
    S.phase = 'end';
    S.won = won;
    S.left = 0;
    msg(
      won
        ? name + ' s’effondre sur la moquette. Dodo'
        : name + ' repousse Max et crie : « Qui a laissé entrer l’agent d’entretien ? »'
    );
    q('dgGo').textContent = 'Continuer';
    q('dgGo').style.display = '';
    snd(won ? 784 : 150, 0.3, won ? 'triangle' : 'sawtooth', 0.06);
  };
  const press = (d: number) => {
    if (S.phase !== 'play' || S.gap > 0) return;
    if (d === S.dir) {
      S.hp--;
      S.n++;
      S.flash = '#ffd54a';
      S.shake = 0.25;
      msg(DIRS[d].n + ' : touché ! Encore ' + S.hp);
      snd(300 + S.n * 60, 0.09, 'square', 0.05);
      if (!S.hp) return end(true);
    } else miss('Mauvais coup');
    if (S.phase !== 'play') return;
    next();
    S.gap = 0.35;
  };
  const miss = (why: string) => {
    S.lives--;
    S.flash = '#ff5d5d';
    S.shake = -0.25;
    msg(why + ' : le DG riposte (vies : ' + S.lives + ')');
    snd(140, 0.15, 'sawtooth', 0.06);
    if (!S.lives) end(false);
  };
  const start = () => {
    if (S.phase !== 'intro') return;
    S.phase = 'play';
    q('dgGo').style.display = 'none';
    msg('Vite : ' + DIRS[0].n + ' ←, ' + DIRS[1].n + ' ↑, ' + DIRS[2].n + ' →, ' + DIRS[3].n + ' ↓');
    next();
    S.gap = 0.5;
  };
  const step = (dt: number) => {
    S.t += dt;
    S.shake *= Math.pow(0.02, dt);
    if (S.phase !== 'play') return;
    if (S.gap > 0) {
      S.gap -= dt;
      return;
    }
    S.left -= dt;
    if (S.left <= 0) {
      miss('Trop lent');
      if (S.phase === 'play') {
        next();
        S.gap = 0.35;
      }
    }
  };
  const close = () => {
    cancelAnimationFrame(raf);
    mgHide('mgDg');
    DGFIGHT.open = false;
    window.removeEventListener('keydown', key, true);
    q('dgGo').onclick = null;
    q('dgQuit').onclick = null;
    cb(S.phase === 'end' ? S.won : null);
  };
  const key = (ev: KeyboardEvent) => {
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    const d = DIRS.findIndex(
      x => x.k === ev.key || x.alt === k || (k === 'a' && x.alt === 'q') || (k === 'w' && x.alt === 'z')
    );
    if (d >= 0 && S.phase === 'play') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      press(d);
    } else if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      q('dgGo').click();
    }
  };
  window.addEventListener('keydown', key, true);
  q('dgPad')
    .querySelectorAll('button')
    .forEach(b => {
      (b as HTMLButtonElement).onclick = () => press(+(b as HTMLElement).dataset.d!);
    });
  q('dgGo').onclick = () => (S.phase === 'end' ? close() : start());
  q('dgQuit').onclick = () => {
    if (S.phase !== 'end') S.phase = 'intro';
    close();
  };
  DGFIGHT.start = start;
  DGFIGHT.press = press;
  DGFIGHT.step = (dt: number) => {
    for (let i = 0; i < Math.ceil(dt / 0.05); i++) step(0.05);
  };
  DGFIGHT.state = () => ({
    phase: S.phase,
    hp: S.hp,
    lives: S.lives,
    dir: S.dir,
    left: S.left,
    won: S.won
  });
  /* dessin */
  const draw = () => {
    const sh = S.shake;
    const bg = g.createLinearGradient(0, 0, 0, 230);
    bg.addColorStop(0, '#2a3350');
    bg.addColorStop(1, '#141a2b');
    g.fillStyle = bg;
    g.fillRect(0, 0, 320, 230);
    g.fillStyle = '#3d4d69';
    g.fillRect(0, 168, 320, 62);
    g.fillStyle = 'rgba(255,255,255,.06)';
    for (let i = 0; i < 8; i++) g.fillRect(i * 44, 168, 2, 62);
    /* DG : tombe à la fin */
    const down = S.phase === 'end' && S.won ? 0.95 : 0;
    figure(
      g,
      240,
      190,
      1.15,
      { body: '#14161d', legs: '#0e0f14', skin: '#e4b595', hair: '#c9c9d1', tie: '#c0392b' },
      { dx: sh > 0 ? sh * 30 : 0, hurt: sh > 0.05 || S.won, down }
    );
    figure(
      g,
      84,
      190,
      1,
      { body: '#2bb5a6', legs: '#25405a', skin: '#e9c19c', hair: '#3a2a1a', cap: '#e2493b' },
      { dx: sh < 0 ? sh * 30 : 0, hurt: sh < -0.05 || (S.phase === 'end' && !S.won) }
    );
    /* serpillière de Max */
    g.strokeStyle = '#a07a52';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(104, 190);
    g.lineTo(146 + (S.flash === '#ffd54a' ? 22 : 0), 134);
    g.stroke();
    g.fillStyle = '#d9dde4';
    g.beginPath();
    g.ellipse(146 + (S.flash === '#ffd54a' ? 22 : 0), 130, 12, 7, 0, 0, 7);
    g.fill();
    if (S.flash && Math.abs(sh) > 0.05) {
      g.fillStyle = S.flash;
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + S.t * 9;
        g.fillRect(212 + Math.cos(a) * 26, 118 + Math.sin(a) * 20, 4, 4);
      }
    }
    /* invite */
    if (S.phase === 'play' && S.gap <= 0) {
      const cx = 160,
        cy = 52,
        r = 30;
      g.fillStyle = 'rgba(10,14,24,.85)';
      g.beginPath();
      g.arc(cx, cy, r + 6, 0, 7);
      g.fill();
      g.strokeStyle = S.left < S.max * 0.35 ? '#ff5d5d' : '#4ee3f0';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (S.left / S.max) * Math.PI * 2);
      g.stroke();
      g.fillStyle = '#fff';
      g.font = 'bold 44px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(DIRS[S.dir].a, cx, cy + 2);
      g.font = 'bold 12px sans-serif';
      g.fillStyle = '#ffd166';
      g.fillText(DIRS[S.dir].n, cx, cy + r + 20);
    }
    /* barres */
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#c9d3e6';
    g.font = '12px sans-serif';
    g.fillText('M. Vasseur', 196, 18);
    for (let i = 0; i < HITS; i++) {
      g.fillStyle = i < S.hp ? '#e2493b' : 'rgba(255,255,255,.12)';
      g.fillRect(196 + i * 24, 24, 20, 8);
    }
    g.fillStyle = '#c9d3e6';
    g.fillText('Max', 14, 18);
    for (let i = 0; i < LIVES; i++) {
      g.fillStyle = i < S.lives ? '#ff7a9c' : 'rgba(255,255,255,.12)';
      g.font = '16px sans-serif';
      g.fillText('♥', 14 + i * 20, 38);
    }
  };
  let raf = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - S.last) / 1000);
    S.last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
