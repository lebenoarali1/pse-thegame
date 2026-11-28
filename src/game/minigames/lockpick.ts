/** Fichier : Mini jeu de la porte sécurisée : Nadia mémorise une séquence de touches du digicode puis la rejouer avant la fin du temps (3 essais) */
import { snd } from '../sound';
import { mgBox, mgHide, mgShow, q } from './box';

const LEN = 5,
  TRIES = 3,
  INPUT_S = 9;
export interface LockState {
  phase: 'intro' | 'show' | 'input' | 'end';
  seq: number[];
  done: number;
  tries: number;
  left: number;
  won: boolean;
}
/** Accès de test : lire la séquence, appuyer, faire avancer le temps */
export const LOCKPICK = {
  open: false,
  start: () => undefined as void,
  press: (_k: number) => undefined as void,
  step: (_dt: number) => undefined as void,
  /** Rejoue la bonne séquence d'un coup (essais) */
  solve: () => undefined as void,
  state: (): LockState => ({ phase: 'end', seq: [], done: 0, tries: 0, left: 0, won: false })
};

/** Ouvre le piratage : `cb(true)` réussi, `cb(false)` essais épuisés (alarme), `cb(null)` abandon */
export function openLockpick(cb: (won: boolean | null) => void) {
  mgBox(
    'mgLock',
    '<h2 style="font-size:24px">Porte sécurisée : serveur</h2><p id="lkMsg" aria-live="polite" style="min-height:2.8em"></p>' +
      '<div id="lkBar" style="height:8px;border-radius:5px;background:rgba(255,255,255,.12);margin:4px auto 10px;max-width:260px"><i style="display:block;height:100%;width:0;border-radius:5px;background:#4ee3f0"></i></div>' +
      '<div class="mgpad lk" id="lkPad">' +
      Array.from(
        { length: 9 },
        (_, i) =>
          '<button class="btn" data-k="' +
          i +
          '" aria-label="Touche ' +
          (i + 1) +
          '">' +
          (i + 1) +
          '</button>'
      ).join('') +
      '</div><p id="lkTry" style="font-size:14px;color:#8a93b8"></p>' +
      '<button class="btn" id="lkGo">Commencer</button><button class="btn s" id="lkQuit">Abandonner</button>'
  );
  const S = {
    phase: 'intro' as LockState['phase'],
    seq: [] as number[],
    done: 0,
    tries: TRIES,
    left: 0,
    won: false,
    showI: 0,
    showT: 0,
    pk: -1,
    pt: 0,
    last: performance.now()
  };
  const pads = Array.from(q('lkPad').querySelectorAll('button')) as HTMLButtonElement[];
  const msg = (m: string) => (q('lkMsg').textContent = m);
  const lit = (k: number, on: boolean, bad = false) => {
    pads.forEach((b, i) => {
      if (k < 0 || i === k) {
        b.classList.toggle('lit', on && k >= 0);
        b.classList.toggle('bad', on && bad);
      }
    });
  };
  const hdr = () => (q('lkTry').textContent = 'Essais restants : ' + S.tries);
  const bar = () => {
    (q('lkBar').firstElementChild as HTMLElement).style.width =
      (S.phase === 'input' ? (S.left / INPUT_S) * 100 : 0) + '%';
  };
  const begin = () => {
    S.phase = 'show';
    S.showI = 0;
    S.showT = -0.5;
    S.done = 0;
    msg('Mémorisez la séquence qui s’allume');
    bar();
    hdr();
  };
  const fail = (why: string) => {
    S.tries--;
    lit(-1, false);
    if (S.tries <= 0) {
      S.phase = 'end';
      S.won = false;
      msg('Verrou bloqué : l’alarme se déclenche');
      q('lkGo').textContent = 'Continuer';
      q('lkGo').style.display = '';
      snd(150, 0.4, 'sawtooth', 0.07);
    } else {
      msg(why + ' : la séquence recommence');
      snd(160, 0.2, 'sawtooth', 0.05);
      begin();
    }
  };
  const press = (k: number) => {
    if (S.phase !== 'input') return;
    lit(k, true, k !== S.seq[S.done]);
    S.pk = k;
    S.pt = 0.16;
    if (k !== S.seq[S.done]) return fail('Mauvaise touche');
    S.done++;
    snd(400 + k * 50, 0.08, 'triangle', 0.05);
    if (S.done >= S.seq.length) {
      S.phase = 'end';
      S.won = true;
      bar();
      msg('Déverrouillé. La porte s’ouvre');
      q('lkGo').textContent = 'Continuer';
      q('lkGo').style.display = '';
      snd(880, 0.2, 'triangle', 0.06);
    } else msg('Touche ' + (S.done + 1) + ' sur ' + S.seq.length);
  };
  const start = () => {
    if (S.phase !== 'intro') return;
    S.seq = Array.from({ length: LEN }, () => Math.floor(Math.random() * 9));
    q('lkGo').style.display = 'none';
    begin();
  };
  const step = (dt: number) => {
    if (S.pt > 0 && (S.pt -= dt) <= 0) lit(S.pk, false);
    if (S.phase === 'show') {
      S.showT += dt;
      const slot = 0.75,
        i = Math.floor(S.showT / slot),
        ph = S.showT - i * slot;
      if (S.showT < 0) return;
      if (i >= S.seq.length) {
        lit(-1, false);
        S.phase = 'input';
        S.left = INPUT_S;
        msg('À vous : rejouez la séquence en ' + INPUT_S + ' s');
        return;
      }
      lit(S.seq[i], ph < 0.5);
      if (ph >= 0.5) lit(S.seq[i], false);
    } else if (S.phase === 'input') {
      S.left -= dt;
      bar();
      if (S.left <= 0) fail('Temps écoulé');
    }
  };
  const close = () => {
    cancelAnimationFrame(raf);
    mgHide('mgLock');
    LOCKPICK.open = false;
    window.removeEventListener('keydown', key, true);
    q('lkGo').onclick = null;
    q('lkQuit').onclick = null;
    lit(-1, false);
    cb(S.phase === 'end' ? S.won : null);
  };
  const key = (ev: KeyboardEvent) => {
    if (/^[1-9]$/.test(ev.key) && S.phase === 'input') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      press(+ev.key - 1);
    } else if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      q('lkGo').click();
    }
  };
  window.addEventListener('keydown', key, true);
  pads.forEach(b => (b.onclick = () => press(+b.dataset.k!)));
  q('lkGo').onclick = () => (S.phase === 'end' ? close() : start());
  q('lkQuit').onclick = () => {
    if (S.phase !== 'end') S.phase = 'intro';
    close();
  };
  msg(
    'Le digicode affiche une séquence de ' +
      LEN +
      ' touches : mémorisez-la, puis rejouez-la. ' +
      TRIES +
      ' essais'
  );
  q('lkGo').textContent = 'Commencer';
  q('lkGo').style.display = '';
  hdr();
  bar();
  mgShow('mgLock');
  LOCKPICK.open = true;
  LOCKPICK.start = start;
  LOCKPICK.press = press;
  LOCKPICK.step = (dt: number) => {
    for (let i = 0; i < Math.ceil(dt / 0.05); i++) step(0.05);
  };
  LOCKPICK.solve = () => {
    start();
    LOCKPICK.step(LEN * 0.75 + 1);
    for (const k of S.seq) press(k);
  };
  LOCKPICK.state = () => ({
    phase: S.phase,
    seq: S.seq.slice(),
    done: S.done,
    tries: S.tries,
    left: S.left,
    won: S.won
  });
  let raf = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - S.last) / 1000);
    S.last = now;
    step(dt);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
