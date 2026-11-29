/** Fichier : Interface : barre des personnages, boutons d'actions, course, mise à jour de l'écran, objectifs */
import { ST, condFree } from './store';
import { $, CMAP, NF, PARTY, iso } from './utils';
import { drunkLabel, partyObjective } from './party/script';
import { ACT, CCOL, COND_POWERS } from './castData';
import { TL, cam, getC, selC } from './state';
import { hintOnce, toast } from './messages';
import { snd } from './sound';
import { releaseTalk } from './updateChars';
import { doAction } from './powers';
import { clearClues, keyHtml, placeClues } from './clues';
import { currentLine, goalLines } from './missionRun';
/* interface */
/** Nom court d'un étage pour son bouton : la partie avant « · » ou « : », sinon les six premiers caractères */
export function shortFloor(n: string): string {
  const k = n.split(/\s[·:]\s/)[0].trim();
  return (k || n).slice(0, 6);
}
export function mkUI() {
  clearClues();
  const cards = $('cards');
  cards.innerHTML = '';
  ST.S.chars.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'cd4';
    d.id = 'card_' + c.id;
    d.style.setProperty('--c', CCOL[c.id]);
    d.innerHTML =
      '<div class="nm"><div><span class="dot"></span><span class="nn"></span></div><span>' +
      (i + 1) +
      '</span></div><div class="st"></div><div class="pb"></div>';
    d.onclick = () => selectChar(c.id);
    cards.appendChild(d);
  });
  const fl = $('fl');
  fl.innerHTML = '';
  (CMAP ? CMAP.floors.map(f => f.name) : ['RDC', 'R+1', 'R+2']).forEach((n, i) => {
    const b = document.createElement('button');
    b.className = 'ib';
    b.textContent = shortFloor(n);
    b.title = b.ariaLabel = n;
    b.id = 'fl' + i;
    b.onclick = () => {
      ST.view = i;
      cam.free = false;
      const c = selC();
      if (c && c.f !== i) {
        /* garde la caméra sur l'étage regardé */ cam.free = true;
        const [x, y] = iso(12, 7);
        cam.x = x;
        cam.y = y;
      }
    };
    fl.appendChild(b);
  });
}
/** Sélectionne un personnage */
export function selectChar(id: string) {
  const q = getC(id);
  if (q.out) {
    toast(q.name + ' est licencié : il ne joue plus', 'w');
    return;
  }
  if (!q.joined) {
    toast(
      q.name +
        " n'a pas encore rejoint l'équipe : allez le voir (" +
        ['RDC', 'étage 1', 'étage 2'][q.f] +
        ')',
      'w'
    );
    ST.view = q.f;
    cam.free = true;
    {
      const p = iso(q.x, q.y);
      cam.x = p[0];
      cam.y = p[1];
    }
    return;
  }
  if (ST.S.sel === id && cam.free === false && ST.view === getC(id).f) return;
  ST.S.sel = id;
  ST.pend = null;
  const c = getC(id);
  ST.view = c.f;
  cam.free = false;
  $('ban').style.display = 'none';
  snd(660, 0.05, 'triangle', 0.03);
  buildActs();
}
/** Construit les boutons d'actions du personnage sélectionné */
export function buildActs() {
  const c = selC(),
    box = $('acts');
  box.innerHTML = '';
  ACT[c.id].forEach((a, i) => {
    const b = document.createElement('button');
    b.className = 'ab';
    b.id = 'ab' + i;
    b.title = a.n + ' : ' + a.s;
    b.innerHTML =
      '<span class="ic">' +
      a.i +
      '</span><b>' +
      a.n +
      ' <small class="kh">' +
      ['Q', 'E', 'W', 'X'][i] +
      '</small></b><span class="bdg"></span>';
    b.onclick = () => pressAct(i);
    box.appendChild(b);
  });
  const r = document.createElement('button');
  r.className = 'ab run';
  r.id = 'abRun';
  r.title = 'Courir : rapide mais bruyant';
  r.innerHTML = '<span class="ic">🏃</span><b>Courir <small class="kh">R</small></b>';
  r.onclick = toggleRun;
  box.appendChild(r);
}
/** Active ou coupe la course */
export function toggleRun() {
  const c = selC();
  c.run = !c.run;
  snd(c.run ? 500 : 380, 0.05, 'triangle', 0.03);
}
/** Appui sur un bouton d'action */
export function pressAct(i: number) {
  if (ST.S.over || !ST.started) return;
  const c = selC(),
    a = ACT[c.id][i];
  hintOnce(a.k);
  if (a.k === 'talk' && c.talking) {
    releaseTalk(c);
    return;
  }
  if (ST.pend && ST.pend.k === a.k) {
    ST.pend = null;
    $('ban').style.display = 'none';
    return;
  }
  if (a.mode === 'auto' || a.mode === 'none' || (a.k === 'uniform' && c.disguise)) {
    ST.pend = null;
    $('ban').style.display = 'none';
    doAction(c, a.k);
  } else {
    ST.pend = { k: a.k };
    $('ban').textContent =
      a.mode === 'body'
        ? 'Touchez un corps assommé'
        : a.mode === 'enemy'
          ? PARTY
            ? 'Touchez un invité'
            : 'Touchez un garde (ou la cible)'
          : a.mode === 'hack'
            ? 'Touchez un terminal ou une porte bleue'
            : 'Touchez le point à viser';
    $('ban').style.display = 'block';
  }
}
ST.lastUI = 0;
/** Bouton du mode god au dessus des pouvoirs : lève ou rétablit les conditions des pouvoirs */
export function updateGodUI() {
  const b = $('godCond'),
    show = ST.god;
  b.style.display = show ? 'flex' : 'none';
  if (!show) return;
  b.classList.toggle('on', ST.godCond);
  b.setAttribute('aria-pressed', String(ST.godCond));
  const t = ST.godCond ? '👼 Pouvoirs à condition : libres' : '👼 Pouvoirs à condition : normaux';
  if (b.textContent !== t) b.textContent = t;
}
let tlMeasured = 0;
/** Place les messages sous le panneau d'objectif, quelle que soit sa hauteur (texte long sur mobile) */
function placeToasts() {
  const now = performance.now();
  if (now - tlMeasured < 400) return;
  tlMeasured = now;
  const b = Math.ceil($('tl').getBoundingClientRect().bottom) + 8;
  if (b > 20) document.documentElement.style.setProperty('--toast-top', b + 'px');
}
/** Met à jour l'interface (chrono, jauges, objectifs) */
export function updateUI() {
  placeToasts();
  const t = ST.S.t,
    cl = Math.min(15, t / (TL / 15)),
    m = 45 + Math.floor(cl),
    s = Math.floor((cl % 1) * 60);
  $('ck').firstChild!.nodeValue =
    m >= 60 ? '18:' + String(m - 60).padStart(2, '0') : '17:' + String(m).padStart(2, '0');
  $('ck2').textContent = String(s).padStart(2, '0') + 's';
  $('barf').style.width = Math.min(100, (t / TL) * 100) + '%';
  $('obj').innerHTML = objective();
  if (PARTY) {
    const a = Math.min(4, ST.S.party!.act);
    $('ck').firstChild!.nodeValue = 'Acte ' + a + ' ';
    $('ck2').textContent = '';
    $('barf').style.width = (ST.S.party!.act >= 5 ? 100 : (a - 1) * 25) + '%';
  }
  {
    const T = ST.S.team,
      h = CMAP ? '' : PARTY ? '🎉 ' + ST.S.party!.log.length : keyHtml(T),
      el = $('clues');
    if (el.dataset.h !== h) {
      el.dataset.h = h;
      el.innerHTML = h;
    }
    placeClues();
  }
  if (ST.dbg) {
    const f = (n: number) => Math.max(0, n).toFixed(1),
      L = [];
    L.push('T ' + ST.S.t.toFixed(1) + ' s  reste ' + f(TL - ST.S.t) + ' s');
    L.push(
      'caméras coupées : ' + (ST.S.team.camsUntil > ST.S.t ? f(ST.S.team.camsUntil - ST.S.t) + ' s' : 'non')
    );
    const dd = Object.entries(ST.S.doorHack as Record<string, number>)
      .filter(q => q[1] > ST.S.t)
      .map(q => q[0] + ' ' + f(q[1] - ST.S.t) + 's');
    if (dd.length) L.push('portes ouvertes : ' + dd.join(' | '));
    const sc = getC(ST.S.sel);
    L.push(sc.name + ' : q ' + f(sc.cd.q) + ' s, e ' + f(sc.cd.e) + ' s');
    for (const e of ST.S.enemies) {
      if (e.f !== ST.view || e.type === 'camera' || e.ko) continue;
      let t = e.state;
      if (e.state === 'break' && e.brk)
        t += e.brk.arrived
          ? ' ' + f(e.brk.dur - e.brk.t) + ' s (vue ' + e.range.toFixed(1) + ')'
          : ' en route';
      else if (e.state === 'clean' && e.cln)
        t += e.cln.arrived ? ' nettoie ' + f(e.cln.dur - e.cln.t) + ' s' : ' en route';
      else if (e.state === 'coffee' && e.cof)
        t += e.cof.arrived ? ' café ' + f(e.cof.dur - e.cof.t) + ' s' : ' en route';
      else if (e.state === 'look' && e.look) t += ' ' + f((e.lookDur || 4.5) - e.look.t) + ' s';
      else if (e.talk > 0) t = 'baratin ' + f(e.talk) + ' s';
      L.push(e.name + ' : ' + t + '  alerte ' + Math.round(e.det * 100) + '%');
    }
    $('dbg').textContent = L.join('\n');
  }
  ST.S.chars.forEach(c => {
    const d = $('card_' + c.id);
    d.classList.toggle('sel', c.id === ST.S.sel);
    d.style.opacity = String(c.out ? 0.3 : c.joined ? 1 : 0.4);
    d.querySelector<HTMLElement>('.nn')!.textContent = c.joined ? c.name : '???';
    if (c.out) {
      d.querySelector<HTMLElement>('.st')!.textContent = 'Licencié';
      d.querySelector<HTMLElement>('.pb')!.style.width = '0';
      return;
    }
    if (!c.joined) {
      d.querySelector<HTMLElement>('.st')!.textContent = 'à retrouver';
      d.querySelector<HTMLElement>('.pb')!.style.width = '0';
      return;
    }
    if (PARTY) {
      const dr = c.drunk || 0,
        bz = c.busy
          ? (
              { sleep: 'dort', susp: 'mis à pied', vomit: 'vomit', roll: 'roule le pétard' } as Record<
                string,
                string
              >
            )[c.busy.k] || 'occupé'
          : drunkLabel(dr);
      d.querySelector<HTMLElement>('.st')!.textContent = bz + ' · ' + Math.round(dr);
      d.querySelector<HTMLElement>('.pb')!.style.width = dr + '%';
      return;
    }
    const st = c.talking
      ? 'baratine'
      : c.hide
        ? 'dans la gaine'
        : c.busy
          ? {
              ko: 'assomme',
              hide: 'planque',
              uniform: 'se change',
              talk: 'baratine',
              hack: c.busy.slow ? 'distrait' : 'pirate',
              vent: 'dans la gaine',
              safe: 'ouvre le coffre',
              dist: 'distrait'
            }[c.busy.k] || 'occupé'
          : c.moving
            ? c.run
              ? 'court'
              : 'marche'
            : c.disguise
              ? 'déguisé'
              : 'attend';
    d.querySelector<HTMLElement>('.st')!.textContent = ['RDC', 'Ét.1', 'Ét.2'][c.f] + ' · ' + st;
    d.querySelector<HTMLElement>('.pb')!.style.width =
      c.busy && c.busy.max ? (c.busy.t / c.busy.max) * 100 + '%' : '0';
  });
  const c = selC();
  ACT[c.id].forEach((a, i) => {
    const b = $('ab' + i);
    if (!b) return;
    const cd = [c.cd.q, c.cd.e, c.cd.w || 0, 0][i];
    b.classList.toggle('act', !!(ST.pend && ST.pend.k === a.k));
    b.classList.toggle('cd', cd > 0);
    b.classList.toggle('free', condFree() && COND_POWERS.includes(a.k));
    if (a.k === 'throw') {
      const g = b.querySelector<HTMLElement>('.bdg')!;
      g.textContent = String(ST.S.team.throws);
      g.classList.add('show');
      b.title = a.n + ' : ' + a.s + ' (il en reste ' + ST.S.team.throws + ')';
    }
  });
  $('abRun') && $('abRun').classList.toggle('on', c.run);
  for (let i = 0; i < NF; i++) {
    $('fl' + i).classList.toggle('sel', ST.view === i);
    $('fl' + i).classList.toggle(
      'has',
      ST.S.chars.some(q => q.joined && q.f === i)
    );
  }
  $('alertfx').classList.toggle(
    'on',
    ST.S.alertT > 0 || ST.S.enemies.some(e => e.state === 'chase' && !e.ko)
  );
  $('bPause').textContent = ST.paused ? '▶' : '⏸';
  $('bPause').classList.toggle('on', ST.paused);
  $('bSpeed').classList.toggle('on', ST.spd === 2);
  $('bAssist').classList.toggle('on', ST.assist);
  $('bSnd').firstElementChild!.textContent = ST.muted ? '🔇' : '🔊';
  updateGodUI();
}
/** Liste complète des étapes indispensables, avec ce qui est fait et qui doit agir (E2-6). */
/** Liste des objectifs en HTML : fait, en cours, à faire */
function goalsHtml(L: [boolean, string][]) {
  const first = L.findIndex(q => !q[0]);
  return L.map(
    (q, i) =>
      '<div class="gl' +
      (q[0] ? ' ok' : i === first ? ' now' : '') +
      '">' +
      (q[0] ? '✔' : i === first ? '▶' : '○') +
      ' ' +
      q[1] +
      '</div>'
  ).join('');
}
export function objectiveList() {
  if (CMAP) return goalsHtml(goalLines());
  if (PARTY) {
    const a = ST.S.party!.act;
    return goalsHtml([
      [a > 1, '<b>Acte 1</b> : parler aux managers et les rendre saouls, la moitié rentre'],
      [a > 2, '<b>Acte 2</b> : gagner le tournoi de beer pong (3 manches)'],
      [a > 3, '<b>Acte 3</b> : trouver des feuilles et rouler un pétard (attention aux managers)'],
      [a > 4, '<b>Acte 4</b> : tout le monde sur la terrasse, dialogue, porte du dernier étage']
    ]);
  }
  const T = ST.S.team,
    F = ST.S.flags,
    tm = ST.S.chars.filter(c => c.joined),
    dj = getC('marc'),
    mx = getC('jordan');
  const L: [boolean, string][] = [
    [tm.some(c => c.f >= 1), "<b>Kévin et Nadia</b> : passer le rez-de-chaussée et monter à l'étage 1"],
    [
      !!(dj.joined && mx.joined),
      '<b>Étage 1</b> : retrouver Djibril (salle de réunion, est) et Max (toilettes, ouest)'
    ],
    [
      !!F.manager || tm.some(c => c.f === 2),
      '<b>Porte rouge</b> : Nadia la pirate, ou Max assomme le manager et Djibril prend sa tenue'
    ],
    [
      !!T.codeInfo,
      '<b>Djibril</b> (en tenue) fait parler la manageuse en chef : où est le code ? (facultatif, accélère Nadia)'
    ],
    [
      !!T.code,
      '<b>Le code du coffre</b> : Nadia pirate la salle serveur, <i>ou</i> Max affronte le DG (mini jeu)'
    ],
    [!!F.cams, "<b>Nadia</b> coupe les caméras de l'étage 2 depuis la salle serveur"],
    [!!T.key, '<b>Kévin</b> ouvre le coffre du DG (par la gaine), une fois le bureau libre'],
    [false, "<b>Tous</b> descendent au RDC et prennent l'ascenseur de service avant la fin du temps"]
  ];
  return goalsHtml(L);
}
/** Objectif courant */
export function objective() {
  if (CMAP) return currentLine();
  if (PARTY) return partyObjective();
  const T = ST.S.team,
    F = ST.S.flags,
    tm = ST.S.chars.filter(c => c.joined),
    dj = getC('marc'),
    mx = getC('jordan');
  const steps = [
    [
      tm.some(c => c.f >= 1),
      'Rez-de-chaussée : <b>Kévin</b> jette un gobelet, <b>Nadia</b> lance une clope à Dédé, puis pirate le portillon bleu'
    ],
    [
      dj.joined && mx.joined,
      'Étage 1 : <b>Djibril</b> est en salle de réunion (est), <b>Max</b> aux toilettes (ouest)'
    ],
    [
      F.manager || tm.some(c => c.f === 2),
      "Porte rouge de l'escalier : <b>Nadia</b> la pirate (8 s), ou <b>Max</b> assomme le manager et <b>Djibril</b> prend son costume"
    ],
    [
      !!T.code,
      T.codeInfo
        ? 'Le code est sur le serveur (étage 1, nord-ouest) : <b>Nadia</b> le pirate, ou <b>Max</b> affronte le DG'
        : 'Trouver le code du coffre : <b>Djibril</b> en tenue fait parler la manageuse, <b>Nadia</b> pirate le serveur, ou <b>Max</b> affronte le DG'
    ],
    [
      F.cams && tm.some(c => c.f === 2),
      "Couper les caméras et monter à l'étage 2 (Djibril ouvre, les autres collent derrière)"
    ],
    [T.key, '<b>Kévin</b> : gaine du couloir, puis coffre du DG, une fois son bureau libre'],
    [false, "Tous au <b>RDC</b>, devant l'ascenseur de service, avant 18h"]
  ];
  let i = steps.findIndex(q => !q[0]);
  if (i < 0) i = 6;
  if (T.key) i = 6;
  return '<b>' + (i + 1) + '/7</b> ' + steps[i][1];
}
