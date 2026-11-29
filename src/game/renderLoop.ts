/** Fichier : Boucle de rendu : caméra, murs transparents, cônes de vision, tri en profondeur, éclairage, disco et interface visuelle */
import { ST } from './store';
import { $, PARTY, W, OFFY, clamp, iso, lerp, offx, vang, vdepth, vdim, wv } from './utils';
import { guestLabel } from './party/script';
import { SET } from './settings';
import { TERMS, cam, selC } from './state';
import { FLOORC, LIGHTS, lightSpr } from './renderFloors';
import { GOALS, isDone } from './missionRun';
import { enemyVisible } from './visibility';
import { CAFE, CL, SMK, VENTS, vch } from './levelData';
import { WH, WA, drawTile, isOuter, tallH } from './renderShapes';
import { ACT, CCOL, ROLE } from './castData';
import { conePoly } from './pathing';
import { SWITCH } from './pcMenu';
import { bubble, drawBar, drawBody, drawCamera, drawPerson } from './renderPeople';
/* boucle de rendu */
const ST_BEAT = 12;
const IDLE_ANIM: Record<string, string> = { kevin: 'cup', nadege: 'smoke', marc: 'phone', jordan: 'broom' };
export const cv: HTMLCanvasElement = $('cv'),
  ctx = cv.getContext('2d') as CanvasRenderingContext2D,
  lc = document.createElement('canvas'),
  lctx = lc.getContext('2d') as CanvasRenderingContext2D;
export let VW = 0,
  VH = 0,
  DPR = 1;
/** Ambiance de chaque étage : voile de lumière (r, g, b) et teinte des luminaires sans couleur propre */
const GRADE: [string, string][] = [
  ['18,14,36', '#ffeccc'],
  ['8,14,36', '#cfe2ff'],
  ['26,12,30', '#ffd9c2']
];
/** Fond de ville nocturne (halos flous), dessiné une fois par taille d'écran */
let bokeh: HTMLCanvasElement | null = null;
function buildBokeh() {
  const b = document.createElement('canvas');
  b.width = Math.ceil(VW + 160);
  b.height = Math.ceil(VH + 160);
  const g = b.getContext('2d') as CanvasRenderingContext2D;
  const sky = g.createLinearGradient(0, 0, 0, b.height);
  sky.addColorStop(0, '#111a3a');
  sky.addColorStop(0.55, '#0b1024');
  sky.addColorStop(1, '#060810');
  g.fillStyle = sky;
  g.fillRect(0, 0, b.width, b.height);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const cols = ['255,170,90', '110,150,255', '255,110,190', '200,220,255', '90,230,240'];
  for (let i = 0; i < 46; i++) {
    const x = r() * b.width,
      y = r() * b.height,
      rad = 8 + r() * 34,
      gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(' + cols[Math.floor(r() * cols.length)] + ',' + (0.1 + r() * 0.12) + ')');
    gr.addColorStop(1, 'rgba(' + cols[0] + ',0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 70; i++) g.fillRect(r() * b.width, r() * b.height * 0.6, 1.4, 1.4);
  bokeh = b;
}
/** Poussière en suspension dans la lumière (coordonnées écran) */
const MOTES = Array.from({ length: 18 }, (_, i) => ({
  x: ((i * 97) % 100) / 100,
  y: ((i * 61) % 100) / 100,
  s: 0.4 + ((i * 13) % 7) / 10,
  p: i
}));
/** Adapte le canevas à la taille de l'écran */
export function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth;
  VH = window.innerHeight;
  cv.width = VW * DPR;
  cv.height = VH * DPR;
  lc.width = cv.width;
  lc.height = cv.height;
  buildBokeh();
}
window.addEventListener('resize', resize);

/** Vrai si un point de la scène (coordonnées isométriques) est hors de l'écran, avec une marge */
function offScreen(sx: number, sy: number, m: number) {
  const x = (sx - cam.x) * ST.zoom + VW / 2,
    y = (sy - cam.y) * ST.zoom + VH / 2,
    k = m * ST.zoom;
  return x < -k || x > VW + k || y < -k || y > VH + k;
}
/** Enseignes des lieux du pot de départ : bar, buffet, beer pong, toilettes, cuisine, terrasse, escalier */
const SIGNS: [string, number, number, number][] = [
  ['BAR', 8.5, 3.4, 52],
  ['BUFFET', 30.5, 3.4, 52],
  ['PISTE', 20.5, 8.4, 6],
  ['BEER PONG', 9.5, 28.6, 40],
  ['TOILETTES', 24.5, 22.4, 44],
  ['CUISINE', 34.5, 22.4, 44],
  ['TERRASSE', 40.5, 10.5, 50],
  ['ESCALIER ↓', 1.2, 11.5, 46],
  ['COIN FUMEUR', 55.5, 36.4, 40]
];
function drawSigns() {
  ctx.font = '700 12px "Barlow Condensed",sans-serif';
  ctx.textAlign = 'center';
  for (const [t, x, y, z] of SIGNS) {
    const [sx, sy] = iso(x, y, z);
    if (offScreen(sx, sy, 90)) continue;
    const w = ctx.measureText(t).width + 12;
    ctx.fillStyle = 'rgba(15,20,35,.72)';
    ctx.beginPath();
    ctx.roundRect(sx - w / 2, sy - 11, w, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(t, sx, sy + 1);
  }
}

/** Dessine une image du jeu : sol, murs transparents, personnages, cônes, lumière */
export function render(dt: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (bokeh)
    ctx.drawImage(
      bokeh,
      clamp(-80 - cam.x * 0.06, -160, 0) * DPR,
      clamp(-80 - cam.y * 0.04, -160, 0) * DPR,
      bokeh.width * DPR,
      bokeh.height * DPR
    );
  else {
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(0, 0, cv.width, cv.height);
  }
  const sc = selC();
  if (!cam.free && sc) {
    const [tx, ty] = iso(sc.x, sc.y, 0);
    const k = 1 - Math.pow(0.0006, dt);
    cam.x = lerp(cam.x, tx, k);
    cam.y = lerp(cam.y, ty + (VH < VW * 1.15 ? -10 : 40), k);
  }
  const T = DPR * ST.zoom;
  ctx.setTransform(T, 0, 0, T, (VW / 2 - cam.x * ST.zoom) * DPR, (VH / 2 - cam.y * ST.zoom) * DPR);
  /* sol : seule la partie visible du grand canevas est recopiée */
  {
    const fc = FLOORC[ST.view],
      ox = offx(),
      vw = VW / ST.zoom,
      vh = VH / ST.zoom,
      sx = clamp(Math.floor(cam.x - vw / 2 + ox) - 2, 0, fc.width),
      sy = clamp(Math.floor(cam.y - vh / 2 + OFFY) - 2, 0, fc.height),
      ex = clamp(Math.ceil(cam.x + vw / 2 + ox) + 2, 0, fc.width),
      ey = clamp(Math.ceil(cam.y + vh / 2 + OFFY) + 2, 0, fc.height);
    if (ex > sx && ey > sy) ctx.drawImage(fc, sx, sy, ex - sx, ey - sy, sx - ox, sy - OFFY, ex - sx, ey - sy);
  }
  /* mur : hauteur animée (cutaway) */
  const ents = [];
  for (const c of ST.S.chars) if (c.f === ST.view && !c.hide) ents.push(c);
  for (const e of ST.S.enemies)
    if (e.f === ST.view && !e.ko && e.type !== 'camera' && enemyVisible(e)) ents.push(e);
  const [VWd, VHd] = vdim();
  for (let j = 0; j < VHd; j++)
    for (let i = 0; i < VWd; i++) {
      const c = vch(ST.view, i, j),
        base = tallH(c, i, j);
      if (!base) {
        WH[ST.view][j * W + i] = 0;
        continue;
      }
      let occl = false;
      if (!isOuter(i, j))
        for (const e of ents) {
          const [ex, ey] = wv(e.x, e.y),
            di = i - Math.floor(ex),
            dj = j - Math.floor(ey);
          if (di >= 0 && dj >= 0 && di + dj > 0 && di + dj <= 4 && Math.abs(di - dj) <= 1) {
            occl = true;
            break;
          }
        }
      const k = j * W + i;
      WH[ST.view][k] = base;
      WA[ST.view][k] = lerp(WA[ST.view][k], occl ? 0.4 : 1, clamp(dt * 5, 0, 1));
    }
  /* chemin prévisualisé */
  if (sc && sc.f === ST.view && sc.path.length) {
    ctx.strokeStyle = CCOL[sc.id];
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    let p = iso(sc.x, sc.y);
    ctx.moveTo(p[0], p[1]);
    for (const q of sc.path) {
      p = iso(q[0], q[1]);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CCOL[sc.id];
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], 8, 4, 0, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  /* cônes */
  if (ST.showCones)
    for (const e of ST.S.enemies) {
      if (e.ko || e.guest || e.f !== ST.view || (e.type === 'camera' && e.off) || !enemyVisible(e)) continue;
      const o = iso(e.x, e.y, 12),
        reach = e.range * 32 + 40;
      if (
        Math.abs(o[0] - cam.x) * ST.zoom > VW / 2 + reach * ST.zoom ||
        Math.abs(o[1] - cam.y) * ST.zoom > VH / 2 + reach * ST.zoom
      )
        continue;
      const pts = conePoly(e);
      const dg = e.calm
        ? e.det > 0.1
          ? [255, 150, 60]
          : [90, 220, 120]
        : e.state === 'chase'
          ? [255, 60, 60]
          : e.det > 0.1 || e.state === 'look'
            ? [255, 150, 60]
            : e.talk > 0
              ? [90, 160, 255]
              : [255, 225, 90];
      const gr = ctx.createRadialGradient(o[0], o[1], 4, o[0], o[1], e.range * 32);
      gr.addColorStop(0, 'rgba(' + dg + ',' + (0.42 + e.det * 0.2) + ')');
      gr.addColorStop(1, 'rgba(' + dg + ',.05)');
      ctx.beginPath();
      pts.forEach((q, n) => {
        const p = iso(q[0], q[1], 0);
        n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.fillStyle = gr;
      ctx.fill();
      /* le danger se lit aussi par le motif du contour : plein et épais (poursuite), tirets (soupçon), pointillés (calme) */
      const chase = e.state === 'chase',
        alert = !chase && (e.det > 0.1 || e.state === 'look');
      ctx.strokeStyle = 'rgba(' + dg + ',' + (chase || alert ? 0.9 : 0.35) + ')';
      ctx.lineWidth = chase ? 3.5 : alert ? 2.5 : 1;
      ctx.setLineDash(chase ? [] : alert ? [9, 5] : [2, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  /* objets triés */
  const D = [];
  for (const p of ST.S.puddles)
    if (p.f === ST.view)
      D.push({
        d: vdepth(p.x, p.y) - 5,
        fn: () => {
          const [fx, fy] = iso(p.x, p.y);
          ctx.fillStyle = 'rgba(120,200,255,.45)';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 22, 10, 0, 0, 7);
          ctx.fill();
          ctx.strokeStyle = 'rgba(220,245,255,.8)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const r = (ST.S.t * 8 + p.x * 3) % 10;
          ctx.ellipse(fx, fy, 8 + r, 3.5 + r * 0.4, 0, 0, 7);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.7)';
          ctx.fillRect(fx - 8, fy - 2, 5, 1.5);
        }
      });
  if (CAFE[ST.view]) {
    const k = CAFE[ST.view]!;
    D.push({
      d: vdepth(k.x, k.y),
      fn: () => {
        const [fx, fy] = iso(k.x, k.y);
        ctx.strokeStyle = 'rgba(205,150,90,.6)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 56, 28, 0, 0, 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#4b525e';
        ctx.fillRect(fx - 2, fy - 30, 4, 30);
        ctx.fillStyle = '#f6e7d0';
        ctx.fillRect(fx - 22, fy - 44, 44, 13);
        ctx.fillStyle = '#8a5b35';
        ctx.fillRect(fx - 22, fy - 44, 44, 3);
        ctx.fillStyle = '#3a2a1f';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CAFÉTÉRIA', fx, fy - 34);
        ctx.fillStyle = '#fff';
        ctx.fillRect(fx + 14, fy - 10, 7, 8);
        ctx.fillStyle = '#8a5b35';
        ctx.fillRect(fx + 15, fy - 9, 5, 3);
      }
    });
  }
  if (SMK[ST.view]) {
    const k = SMK[ST.view]!;
    D.push({
      d: vdepth(k.x, k.y),
      fn: () => {
        const [fx, fy] = iso(k.x, k.y);
        ctx.strokeStyle = 'rgba(255,140,60,.55)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 50, 25, 0, 0, 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#4b525e';
        ctx.fillRect(fx - 2, fy - 30, 4, 30);
        ctx.fillStyle = '#f1f1f1';
        ctx.fillRect(fx - 17, fy - 42, 34, 12);
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(fx - 17, fy - 42, 34, 3);
        ctx.fillStyle = '#222';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FUMOIR', fx, fy - 32);
        ctx.fillStyle = '#777';
        ctx.beginPath();
        ctx.ellipse(fx + 22, fy - 4, 7, 3.5, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#ff7a3a';
        ctx.beginPath();
        ctx.arc(fx + 22, fy - 5, 1.6, 0, 7);
        ctx.fill();
      }
    });
  }
  for (let j = 0; j < VHd; j++)
    for (let i = 0; i < VWd; i++) {
      const c = vch(ST.view, i, j);
      if (c === '.' || c === ' ' || c === 'V' || c === 'X') continue;
      if (PARTY || CL) {
        /* grande carte : on n'empile que les cases visibles à l'écran */
        const sx = ((i - j) * 32 - cam.x) * ST.zoom + VW / 2,
          sy = ((i + j) * 16 - cam.y) * ST.zoom + VH / 2;
        if (sx < -80 * ST.zoom || sx > VW + 80 * ST.zoom || sy < -70 * ST.zoom || sy > VH + 90 * ST.zoom)
          continue;
      }
      D.push({ d: i + j + 1 + (c === '#' ? -0.2 : 0), fn: () => drawTile(ctx, ST.view, i, j, c) });
    }
  for (const e of ST.S.enemies) {
    if (e.f !== ST.view) continue;
    if (e.ko) {
      if (!e.hidden) D.push({ d: vdepth(e.x, e.y), fn: () => drawBody(ctx, e) });
      continue;
    }
    if (e.type === 'camera') {
      D.push({ d: vdepth(e.x, e.y), fn: () => drawCamera(ctx, e) });
      continue;
    }
    if (!enemyVisible(e)) continue;
    D.push({
      d: vdepth(e.x, e.y),
      fn: () => {
        const [fx, fy] = iso(e.x, e.y);
        drawPerson(ctx, fx, fy, {
          look: e.type,
          kind: e.type,
          dir: vang(e.face),
          moving: e.moving && !e.calm,
          dance: !!e.dance && !e.dance.kind && ST.S.t >= e.dance.at,
          laugh: !!e.dance && e.dance.kind === 'laugh' && ST.S.t >= e.dance.at,
          sit: e.calm && e.state === 'patrol' && !e.moving,
          boxers: e.uniformTaken,
          ph: e.name.length,
          smoke: e.state === 'break' && !!e.brk && e.brk.arrived
        });
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.font = '600 10px "Barlow Condensed",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.guest ? guestLabel(e) : ROLE[e.type], fx, fy + 11);
        if (e.guest && e.guest.drunk > 2) {
          drawBar(ctx, fx, fy + 15, 22, e.guest.drunk / 100, '#c77dff');
          if (e.guest.drunk >= 70) {
            ctx.font = '14px sans-serif';
            ctx.fillText('🥴', fx + 15, fy - 48);
          }
        }
        if (e.det > 0.02)
          drawBar(ctx, fx, fy - 62, 22, Math.min(1, e.det), e.det > 0.6 ? '#ff5d5d' : '#ffb347');
        if (e.state === 'chase') {
          ctx.fillStyle = '#ff3b3b';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('!', fx, fy - 66);
        } else if (e.state === 'look') {
          ctx.fillStyle = '#ffb347';
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText('?', fx, fy - 66);
        }
        if (e.talk > 0) {
          if (e.talk > 1e8) {
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💬', fx, fy - 64);
          } else drawBar(ctx, fx, fy - 62, 22, Math.min(1, e.talk / 10), '#5aa0ff');
        }
        if (e.sayT > 0 && e.say) bubble(ctx, fx, fy - 70, e.say);
        if (e.dance && e.dance.kind && ST.S.t >= e.dance.at && !(e.sayT > 0)) {
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(e.dance.kind === 'pose' ? '✌️' : '😂', fx, fy - 66);
        }
      }
    });
  }
  for (const c of ST.S.chars) {
    if (c.f !== ST.view || c.hide) continue;
    D.push({
      d: vdepth(c.x, c.y),
      fn: () => {
        const [fx, fy] = iso(c.x, c.y);
        const l = c.disguise || c.id;
        if (c.id === ST.S.sel && c.joined) {
          ctx.strokeStyle = CCOL[c.id];
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(fx, fy, 17 + Math.sin(ST.S.t * 5) * 1.2, 8, 0, 0, 7);
          ctx.stroke();
        }
        drawPerson(ctx, fx, fy, {
          look: l,
          kind: c.disguise ? (c.disguise === 'manager' ? 'manager' : 'vigile') : c.id,
          dir: vang(c.face),
          moving: c.moving && !c.busy,
          idle: (c.idleT || 0) > 1.5,
          anim: (c.idleT || 0) > 1.5 ? IDLE_ANIM[c.id] : undefined,
          s: c.small ? (ST.S.age === 7 ? 0.7 : 0.82) : 1,
          smoke: c.smoke || ((c.idleT || 0) > 1.5 && c.id === 'nadege'),
          hair: c.id === 'kevin' && ST.S.age === 77 ? '#e9e9f2' : undefined,
          bodies: ST.S.enemies.some(e => e.hidden) && c.id === 'jordan'
        });
        ctx.fillStyle = CCOL[c.id];
        ctx.font = '700 12px "Barlow Condensed",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.joined ? c.name : '', fx, fy + 14);
        if (!c.joined) {
          const bb = Math.sin(ST.S.t * 4) * 2;
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(fx, fy - 60 + bb, 9, 0, 7);
          ctx.fill();
          ctx.fillStyle = '#1a1020';
          ctx.font = '700 13px sans-serif';
          ctx.fillText('!', fx, fy - 55.5 + bb);
        }
        if (PARTY) drawBar(ctx, fx, fy + 19, 26, (c.drunk || 0) / 100, '#c77dff');
        const ic = c.busy
          ? ({ sleep: '💤', susp: '🚫', vomit: '🤢', roll: '🌿', stun: '💫' } as Record<string, string>)[
              c.busy.k
            ]
          : '';
        if (ic) {
          ctx.font = '16px sans-serif';
          ctx.fillText(ic, fx + 14, fy - 50);
        }
        if (c.busy && c.busy.max) {
          const col = c.busy.k === 'hack' ? (c.busy.slow ? '#ff8ad8' : '#4ee3f0') : '#ffd166';
          drawBar(ctx, fx, fy - 62, 28, c.busy.t / c.busy.max, col);
        }
        if (c.run && c.moving) {
          ctx.fillStyle = '#ff8a4c';
          ctx.font = '700 11px sans-serif';
          ctx.fillText('»', fx + 16, fy - 20);
        }
        if (c.sayT > 0 && c.say) bubble(ctx, fx, fy - (c.busy && c.busy.max ? 68 : 62), c.say, CCOL[c.id]);
      }
    });
  }
  /* interrupteur de l'étage (E3-10) */
  {
    const sw = SWITCH[ST.view];
    if (sw)
      D.push({
        d: vdepth(sw.x, sw.y) + 3,
        fn: () => {
          const [fx, fy] = iso(sw.x, sw.y, 0);
          const off = ((ST.S.team.lightsOff || {})[ST.view] || 0) > ST.S.t;
          ctx.fillStyle = 'rgba(0,0,0,.35)';
          ctx.beginPath();
          ctx.ellipse(fx, fy + 2, 12, 6, 0, 0, 7);
          ctx.fill();
          ctx.fillStyle = off ? '#ffd166' : '#3a4560';
          ctx.strokeStyle = '#9fb0d0';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(fx - 9, fy - 30, 18, 26, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = off ? '#1a1020' : '#ffd166';
          ctx.font = '700 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚡', fx, fy - 12);
          if (off || ST.S.t % 6 < 3) {
            ctx.fillStyle = '#e8eefc';
            ctx.font = '700 11px "Barlow Condensed",sans-serif';
            ctx.fillText('Interrupteur', fx, fy - 35);
          }
        }
      });
  }
  /* particules et projectiles */
  for (const p of ST.P) {
    if (p.f !== ST.view) continue;
    D.push({
      d: vdepth(p.x, p.y) + 0.1,
      fn: () => {
        const [fx, fy] = iso(p.x, p.y, p.z);
        if (p.ring && p.sz > 0) {
          const k = p.age! / (p.age! + p.life);
          ctx.strokeStyle = 'rgba(255,170,90,' + 0.85 * (1 - k) + ')';
          ctx.lineWidth = 3 - 2 * k;
          ctx.beginPath();
          ctx.ellipse(fx, fy, p.sz * 45 * k, p.sz * 22.6 * k, 0, 0, 7);
          ctx.stroke();
        } else if (p.ring) {
          ctx.strokeStyle = 'rgba(255,224,138,' + (1 - p.age! / 0.7) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(fx, fy, 10 + p.age! * 90, 5 + p.age! * 45, 0, 0, 7);
          ctx.stroke();
        } else {
          ctx.globalAlpha = clamp(p.life * 2, 0, 1);
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(fx, fy, p.sz, 0, 7);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    });
  }
  for (const p of ST.PR) {
    if (p.f !== ST.view) continue;
    const t = clamp(p.t / p.dur, 0, 1),
      x = lerp(p.x0, p.x1, t),
      y = lerp(p.y0, p.y1, t);
    D.push({
      d: vdepth(x, y) + 0.2,
      fn: () => {
        const [fx, fy] = iso(x, y, 10 + Math.sin(t * Math.PI) * 46);
        if (p.kind === 'clope') {
          ctx.fillStyle = '#f4f4f4';
          ctx.fillRect(fx - 4, fy - 1, 8, 2.4);
          ctx.fillStyle = '#ff7a3a';
          ctx.fillRect(fx + 3, fy - 1, 2, 2.4);
        } else {
          ctx.fillStyle = '#ffe08a';
          ctx.beginPath();
          ctx.arc(fx, fy, 4, 0, 7);
          ctx.fill();
          ctx.strokeStyle = '#8a6a1c';
          ctx.stroke();
        }
      }
    });
  }
  /* objectifs de la mission : objets à ramasser et ordinateurs à pirater */
  for (const g of GOALS) {
    if (g.f !== ST.view || isDone(g)) continue;
    D.push({
      d: vdepth(g.x + 0.5, g.y + 0.5) + 0.2,
      fn: () => {
        const [fx, fy] = iso(g.x + 0.5, g.y + 0.5),
          item = g.kind === 'item',
          bob = Math.sin(ST.S.t * 3 + g.x) * 3;
        if (item) {
          ctx.fillStyle = 'rgba(255,209,102,' + (0.2 + 0.12 * Math.sin(ST.S.t * 4)) + ')';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 22, 11, 0, 0, 7);
          ctx.fill();
        }
        ctx.globalAlpha = g.req ? 1 : 0.8;
        ctx.font = (item ? 26 : 20) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(g.icon, fx, fy - (item ? 12 : 34) - bob);
        ctx.globalAlpha = 1;
        if (sc && sc.f === ST.view && Math.hypot(sc.x - g.x - 0.5, sc.y - g.y - 0.5) < 6) {
          ctx.font = '700 13px "Barlow Condensed",sans-serif';
          ctx.fillStyle = 'rgba(255,225,140,.95)';
          ctx.fillText(g.label.replace(/^[^«]*« ?| ?»$/g, ''), fx, fy - (item ? 44 : 60) - bob);
        }
      }
    });
  }
  D.sort((a, b) => a.d - b.d);
  for (const o of D) o.fn();
  if (PARTY) drawSigns();
  /* vents/X animés */
  for (const v of VENTS)
    if (v.f === ST.view) {
      const [fx, fy] = iso(v.x + 0.5, v.y + 0.5);
      ctx.fillStyle = 'rgba(255,138,76,' + (0.25 + 0.15 * Math.sin(ST.S.t * 4)) + ')';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 20, 10, 0, 0, 7);
      ctx.fill();
    }
  if (CL)
    for (const [ef, ex, ey] of CL.exits)
      if (ef === ST.view) {
        const [fx, fy] = iso(ex + 0.5, ey + 0.5, 0);
        ctx.fillStyle = 'rgba(255,209,102,' + (0.22 + 0.14 * Math.sin(ST.S.t * 4)) + ')';
        ctx.beginPath();
        ctx.ellipse(fx, fy, 24, 12, 0, 0, 7);
        ctx.fill();
        if (
          !CL.exits.some(
            ([g, x, y]) => g === ef && ((x === ex - 1 && y === ey) || (x === ex && y === ey - 1))
          )
        ) {
          ctx.fillStyle = 'rgba(255,209,102,.95)';
          ctx.font = '700 13px "Barlow Condensed",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SORTIE ⬆', fx, fy - 14);
        }
      }
  if (!PARTY && !CL && ST.view === 0) {
    const [fx, fy] = iso(21.5, 12.5, 0);
    ctx.fillStyle = 'rgba(255,209,102,.9)';
    ctx.font = '700 13px "Barlow Condensed",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ST.S.team.key ? 'SORTIE · ascenseur de service' : 'ascenseur de service', fx, fy - 12);
  }
  /* cibles possibles */
  if (ST.pend && sc) {
    const a = ACT[sc.id].find(q => q.k === ST.pend!.k)!;
    if (a.mode === 'enemy')
      for (const e of ST.S.enemies) {
        if (e.f !== ST.view || e.ko || e.type === 'camera' || !enemyVisible(e)) continue;
        const [fx, fy] = iso(e.x, e.y);
        ctx.strokeStyle = '#ff8a4c';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.ellipse(fx, fy, 19, 9, 0, 0, 7);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    if (a.mode === 'hack') {
      for (const k in TERMS) {
        const [f, x, y] = k.split(',').map(Number);
        if (f !== ST.view) continue;
        const [fx, fy] = iso(x + 0.5, y + 0.5);
        ctx.strokeStyle = '#4ee3f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 20, 10, 0, 0, 7);
        ctx.stroke();
      }
    }
    if (a.mode === 'tile') {
      const [fx, fy] = iso(sc.x, sc.y);
      ctx.strokeStyle = 'rgba(255,224,138,.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(fx, fy + 16, 9.5 * 32, 9.5 * 16, 0, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  /* lumière */
  const dark = ((ST.S.team.lightsOff || {})[ST.view] || 0) > ST.S.t;
  const disco = (ST.S.team.discoUntil || 0) > ST.S.t && ST.S.team.discoF === ST.view;
  const dk = disco ? 0.66 : dark ? 0.74 : ST.view === 2 ? 0.44 : 0.48;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, lc.width, lc.height);
  lctx.fillStyle = 'rgba(' + GRADE[ST.view][0] + ',' + dk + ')';
  lctx.fillRect(0, 0, lc.width, lc.height);
  lctx.setTransform(T, 0, 0, T, (VW / 2 - cam.x * ST.zoom) * DPR, (VH / 2 - cam.y * ST.zoom) * DPR);
  lctx.globalCompositeOperation = 'destination-out';
  if (!dark)
    for (const l of LIGHTS[ST.view]) {
      const [sx, sy] = iso(l[0], l[1], 20);
      if (offScreen(sx, sy, 260)) continue;
      lctx.globalAlpha = 0.9;
      lctx.drawImage(lightSpr, sx - 240, sy - 120, 480, 240);
    }
  for (const c of ST.S.chars)
    if (c.f === ST.view && !c.hide) {
      const [sx, sy] = iso(c.x, c.y, 10);
      lctx.globalAlpha = 0.8;
      lctx.drawImage(lightSpr, sx - 70, sy - 36, 140, 72);
    }
  for (const e of ST.S.enemies)
    if (e.f === ST.view && e.state === 'chase') {
      const [sx, sy] = iso(e.x, e.y, 10);
      lctx.globalAlpha = 0.6;
      lctx.drawImage(lightSpr, sx - 90, sy - 45, 180, 90);
    }
  lctx.globalAlpha = 1;
  lctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lc, 0, 0);
  const fl = ST.S.t - (ST.S.team.flashAt ?? -9);
  if (!SET.calm && fl >= 0 && fl < 0.35 && ST.S.team.flashF === ST.view) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,' + 0.8 * (1 - fl / 0.35) + ')';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.restore();
  }
  if (disco && !SET.calm) {
    ctx.globalCompositeOperation = 'lighter';
    const tt = ST.S.t,
      pulse = 0.65 + 0.35 * Math.sin(tt * ST_BEAT);
    for (let i = 0; i < 5; i++) {
      const hue = (tt * 140 + i * 72) % 360,
        x = (0.5 + 0.42 * Math.sin(tt * 1.7 + i * 1.3)) * cv.width,
        y = (0.5 + 0.4 * Math.cos(tt * 1.3 + i * 2.1)) * cv.height,
        r = Math.min(cv.width, cv.height) * 0.5,
        gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'hsla(' + hue + ',100%,60%,' + 0.42 * pulse + ')');
      gr.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.setTransform(T, 0, 0, T, (VW / 2 - cam.x * ST.zoom) * DPR, (VH / 2 - cam.y * ST.zoom) * DPR);
  ctx.globalCompositeOperation = 'lighter';
  if (!dark)
    for (const l of LIGHTS[ST.view]) {
      const [sx, sy] = iso(l[0], l[1], 14);
      if (offScreen(sx, sy, 180)) continue;
      const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, 130);
      gl.addColorStop(0, l[2] || GRADE[ST.view][1]);
      gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = l[2] ? 0.2 : 0.1;
      ctx.fillStyle = gl;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 130, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  /* poussière dans la lumière */
  if (!SET.calm && !dark) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#fff6e0';
    for (const m of MOTES) {
      m.p += dt * m.s * 0.5;
      m.y = (m.y - dt * 0.008 * m.s + 1) % 1;
      m.x = (m.x + Math.sin(m.p) * dt * 0.01 + 1) % 1;
      ctx.globalAlpha = 0.12 + 0.1 * Math.sin(m.p * 2.3);
      ctx.fillRect(m.x * VW, m.y * VH, 1.5 + m.s, 1.5 + m.s);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
