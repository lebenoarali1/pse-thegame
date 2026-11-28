/** Fichier : Mini-jeu de beer pong : une manche contre une équipe, adresse au lancer (curseur à arrêter dans la zone verte) qui dépend de l'ivresse du héros */
import { clamp } from '../utils';
import { snd } from '../sound';
import type { Character } from '../types';
import { HSKILL, HTOL } from './cast';

export interface PongResult {
  won: boolean;
  /** Défaite écrasante : il restait trois gobelets ou plus à l'adversaire */
  crushed: boolean;
}
/** Accès de test : forcer le résultat des lancers, lancer, lire l'état */
export const PONG = {
  force: null as null | { p?: boolean; o?: boolean },
  open: false,
  throwNow: () => undefined as void,
  step: (_dt: number) => undefined as void,
  state: () => ({ mine: 6, theirs: 6, turn: '', ended: false })
};
const CUPS = 6;

let ov: HTMLElement | null = null;
const el = (id: string) => document.getElementById(id) as HTMLElement & HTMLButtonElement;
/** Construit la fenêtre du jeu au premier usage */
function build() {
  if (ov) return;
  ov = document.createElement('div');
  ov.className = 'ov';
  ov.id = 'pong';
  ov.innerHTML =
    '<div class="box"><h2 id="pgT" style="font-size:22px"></h2><canvas id="pgCv" width="320" height="250" style="max-width:100%;background:#14202e;border-radius:8px"></canvas>' +
    '<p id="pgMsg" aria-live="polite" style="min-height:2.6em"></p>' +
    '<button class="btn" id="pgGo">Lancer</button><button class="btn s" id="pgQuit">Abandonner</button></div>';
  document.body.appendChild(ov);
}

/** Ouvre une manche : `cb` reçoit le résultat à la fermeture */
export function openPong(c: Character, round: number, opp: string, cb: (r: PongResult) => void) {
  build();
  const cv = el('pgCv') as unknown as HTMLCanvasElement,
    g = cv.getContext('2d') as CanvasRenderingContext2D;
  const S = {
    mine: CUPS,
    theirs: CUPS,
    turn: 'p' as 'p' | 'o' | 'end',
    phase: Math.random() * 6,
    msg: 'À vous : arrêtez le curseur dans la zone verte',
    ball: null as null | { t: number; hit: boolean; who: 'p' | 'o'; cup: number },
    oppAt: 0,
    result: null as null | PongResult,
    last: performance.now(),
    t: 0
  };
  el('pgT').textContent = 'Beer pong, manche ' + (round + 1) + ' sur 3 : ' + c.name + ' contre ' + opp;
  el('pong').classList.add('show');
  PONG.open = true;
  const drunk = () => c.drunk || 0;
  const zoneW = () => clamp((0.3 - drunk() * 0.0022 - round * 0.02) * (HSKILL[c.id] || 1), 0.06, 0.34);
  const center = () => 0.5 + Math.sin(S.t * 2.1) * drunk() * 0.003;
  const marker = () => 0.5 + 0.5 * Math.sin(S.phase);
  const setMsg = (m: string) => {
    S.msg = m;
    el('pgMsg').textContent = m;
  };
  setMsg(S.msg);
  /* un lancer du joueur : le résultat est calculé tout de suite, la balle vole 0,45 s */
  const throwBall = () => {
    if (S.turn !== 'p' || S.ball) return;
    const hit =
      PONG.force && PONG.force.p !== undefined ? PONG.force.p : Math.abs(marker() - center()) <= zoneW() / 2;
    S.ball = { t: 0, hit, who: 'p', cup: Math.floor(Math.random() * S.theirs) };
    snd(420, 0.08, 'triangle', 0.04);
  };
  const oppThrow = () => {
    const pr = 0.38 + 0.06 * round;
    const hit = PONG.force && PONG.force.o !== undefined ? PONG.force.o : Math.random() < pr;
    S.ball = { t: 0, hit, who: 'o', cup: Math.floor(Math.random() * S.mine) };
  };
  const end = (won: boolean) => {
    S.turn = 'end';
    S.result = { won, crushed: !won && S.theirs >= 3 };
    setMsg(
      won
        ? 'Manche gagnée !'
        : S.result.crushed
          ? 'Raclée : il leur restait ' + S.theirs + ' gobelets. Le public est choqué'
          : 'Manche perdue, mais de peu'
    );
    el('pgGo').textContent = 'Continuer';
    snd(won ? 784 : 180, 0.3, won ? 'triangle' : 'sawtooth', 0.06);
  };
  const land = () => {
    const b = S.ball!;
    S.ball = null;
    if (b.who === 'p') {
      if (b.hit) {
        S.theirs--;
        setMsg('Dans le gobelet ! Il en reste ' + S.theirs + " à l'adversaire");
        snd(660, 0.1, 'triangle', 0.05);
        if (!S.theirs) return end(true);
      } else setMsg('Raté');
      S.turn = 'o';
      S.oppAt = S.t + 1;
    } else {
      if (b.hit) {
        S.mine--;
        c.drunk = Math.min(100, (c.drunk || 0) + 7 * (HTOL[c.id] || 1));
        setMsg(opp + ' marque : ' + c.name + ' boit un gobelet (ivresse ' + Math.round(drunk()) + ')');
        if (!S.mine) return end(false);
      } else setMsg(opp + ' rate. À vous');
      S.turn = 'p';
    }
  };
  PONG.throwNow = throwBall;
  PONG.state = () => ({ mine: S.mine, theirs: S.theirs, turn: S.turn, ended: S.turn === 'end' });
  const close = () => {
    cancelAnimationFrame(raf);
    el('pong').classList.remove('show');
    PONG.open = false;
    window.removeEventListener('keydown', key);
    el('pgGo').onclick = null;
    el('pgQuit').onclick = null;
    el('pgGo').textContent = 'Lancer';
    cb(S.result || { won: false, crushed: false });
  };
  const key = (ev: KeyboardEvent) => {
    if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      el('pgGo').click();
    }
  };
  window.addEventListener('keydown', key);
  el('pgGo').onclick = () => (S.turn === 'end' ? close() : throwBall());
  el('pgQuit').onclick = () => {
    if (S.turn !== 'end') S.result = { won: false, crushed: false };
    close();
  };
  /* dessin d'un triangle de gobelets : n restants sur 6 (1, 2, 3 par rangée) */
  const cups = (cx: number, cy: number, left: number, col: string, up: boolean) => {
    const rows = [3, 2, 1];
    let k = 0;
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * 24,
          y = cy + (up ? -r : r) * 20;
        g.beginPath();
        g.arc(x, y, 9, 0, 7);
        k++;
        g.fillStyle = k <= left ? col : 'rgba(255,255,255,.08)';
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,.4)';
        g.stroke();
      }
    });
  };
  const draw = () => {
    g.clearRect(0, 0, 320, 250);
    g.fillStyle = '#8a5b35';
    g.beginPath();
    g.roundRect(60, 8, 200, 150, 10);
    g.fill();
    g.fillStyle = '#2f6fb0';
    g.beginPath();
    g.roundRect(66, 14, 188, 138, 8);
    g.fill();
    cups(160, 34, S.theirs, '#e2493b', false);
    cups(160, 134, S.mine, '#f3c53a', true);
    /* balle */
    if (S.ball) {
      const k = S.ball.t / 0.45,
        from = S.ball.who === 'p' ? 146 : 24,
        to = S.ball.who === 'p' ? 40 : 128;
      const x = 160 + (S.ball.cup - 1) * 10 * k,
        y = from + (to - from) * k - Math.sin(k * Math.PI) * 40;
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, y, 5, 0, 7);
      g.fill();
    }
    /* barre d'adresse */
    const bx = 20,
      bw = 280,
      by = 190;
    g.fillStyle = '#2b3445';
    g.fillRect(bx, by, bw, 18);
    const zw = zoneW() * bw,
      zx = bx + center() * bw - zw / 2;
    g.fillStyle = S.turn === 'p' ? '#3fbf6a' : '#2b5a3b';
    g.fillRect(zx, by, zw, 18);
    g.fillStyle = '#fff';
    g.fillRect(bx + marker() * bw - 2, by - 4, 4, 26);
    g.fillStyle = '#c9d3e6';
    g.font = '12px sans-serif';
    g.textAlign = 'left';
    g.fillText(
      'Ivresse : ' + Math.round(drunk()) + ' / 100 (zone verte plus étroite et mobile)',
      bx,
      by + 40
    );
    g.fillText('Gobelets : vous ' + S.mine + ', eux ' + S.theirs, bx, by + 58);
  };
  let raf = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - S.last) / 1000);
    S.last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };
  const step = (dt: number) => {
    S.t += dt;
    S.phase += dt * (0.7 + drunk() * 0.012) * Math.PI * 2;
    if (S.ball) {
      S.ball.t += dt;
      if (S.ball.t >= 0.45) land();
    } else if (S.turn === 'o' && S.t >= S.oppAt) oppThrow();
  };
  /* accès de test : fait avancer le jeu sans attendre l'écran */
  PONG.step = (dt: number) => {
    for (let i = 0; i < Math.ceil(dt / 0.05); i++) step(0.05);
  };
  raf = requestAnimationFrame(loop);
}
