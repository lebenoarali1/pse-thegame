/** Fichier : Dessin des formes isométriques : cubes, murs, meubles, portes, escaliers et surbrillance des escaliers */
import { ST } from './store';
import { NF, W, isoV, vdim, wcell } from './utils';
import { vch, isDoor } from './levelData';
import type { Character } from './types';
/* rendu : formes */
export function poly(g: CanvasRenderingContext2D, pts: number[][], fill: string, stroke?: string) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }
}
/** Dessine un volume isométrique (dessus et deux faces) */
export function cube(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z0: number,
  z1: never | number,
  top: string,
  left: string,
  right: string
) {
  poly(g, [isoV(x0, y1, z1), isoV(x1, y1, z1), isoV(x1, y1, z0), isoV(x0, y1, z0)], left);
  poly(g, [isoV(x1, y0, z1), isoV(x1, y1, z1), isoV(x1, y1, z0), isoV(x1, y0, z0)], right);
  poly(g, [isoV(x0, y0, z1), isoV(x1, y0, z1), isoV(x1, y1, z1), isoV(x0, y1, z1)], top);
}
/** Ombre portée d'un meuble sur le sol (légèrement décalée vers l'avant) */
export function shadowBox(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  a = 0.24
) {
  const o = 0.12;
  poly(
    g,
    [
      isoV(x0 + o, y0 + o),
      isoV(x1 + o + 0.1, y0 + o),
      isoV(x1 + o + 0.1, y1 + o + 0.1),
      isoV(x0 + o, y1 + o + 0.1)
    ],
    'rgba(2,4,14,' + a + ')'
  );
}
/** Finitions d'une cloison ou d'un mur : plinthe, ombre au sol, filet de tête, arêtes éclairées */
function wallFx(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, h: number) {
  const lf = (za: number, zb: number, col: string) =>
      poly(g, [isoV(x0, y1, zb), isoV(x1, y1, zb), isoV(x1, y1, za), isoV(x0, y1, za)], col),
    rf = (za: number, zb: number, col: string) =>
      poly(g, [isoV(x1, y0, zb), isoV(x1, y1, zb), isoV(x1, y1, za), isoV(x1, y0, za)], col);
  if (h < 20) {
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = 1;
    g.beginPath();
    const a = isoV(x0, y1, h),
      b = isoV(x1, y1, h),
      c = isoV(x1, y0, h);
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(c[0], c[1]);
    g.stroke();
    return;
  }
  lf(0, 9, 'rgba(0,0,0,.13)');
  rf(0, 9, 'rgba(0,0,0,.2)');
  lf(0, 3, 'rgba(255,255,255,.2)');
  rf(0, 3, 'rgba(255,255,255,.1)');
  lf(h * 0.52, h * 0.52 + 1, 'rgba(0,0,0,.1)');
  rf(h * 0.52, h * 0.52 + 1, 'rgba(0,0,0,.16)');
  lf(h - 3, h, 'rgba(255,255,255,.16)');
  rf(h - 3, h, 'rgba(255,255,255,.08)');
  g.strokeStyle = 'rgba(255,255,255,.38)';
  g.lineWidth = 1;
  g.beginPath();
  const a = isoV(x0, y1, h),
    b = isoV(x1, y1, h),
    c = isoV(x1, y0, h);
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.lineTo(c[0], c[1]);
  g.stroke();
  const e0 = isoV(x1, y1, 0),
    e1 = isoV(x1, y1, h);
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.beginPath();
  g.moveTo(e0[0], e0[1]);
  g.lineTo(e1[0], e1[1]);
  g.stroke();
}
/** Trace un rectangle aux coins arrondis */
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
export const WH: Float32Array[] = [];
for (let f = 0; f < NF; f++) WH.push(new Float32Array(W * W));
export const WA: Float32Array[] = [];
for (let f = 0; f < NF; f++) WA.push(new Float32Array(W * W).fill(1));
/** Hauteur d'un élément haut (mur, cloison, baie) */
/** Mur extérieur proche de la caméra (donc bas) dans la vue */
export function isOuter(i: number, j: number) {
  const [vw, vh] = vdim();
  return j === vh - 1 || i === vw - 1;
}
export function tallH(c: string, i: number, j: number) {
  if (c === '#') {
    return isOuter(i, j) ? 9 : 40;
  }
  if (c === 'c') return 34;
  if (c === 'r') return 42;
  return 0;
}

/** Dessine une case en gérant la transparence des murs */
export function drawTile(
  g: CanvasRenderingContext2D,
  f: number,
  i: number,
  j: number,
  c: string,
  t?: number
) {
  const a = c === '#' || c === 'c' || c === 'r' ? WA[f][j * W + i] : 1;
  if (a < 0.99) {
    g.save();
    g.globalAlpha = a;
    drawTile0(g, f, i, j, c, t);
    g.restore();
  } else drawTile0(g, f, i, j, c, t);
}
/** Dessine le contenu d'une case (mur, meuble, porte, escalier, etc.) */
function drawTile0(g: CanvasRenderingContext2D, f: number, i: number, j: number, c: string, t?: number) {
  if (c === '#') {
    const h = WH[f][j * W + i],
      out = isOuter(i, j);
    const top = out ? '#8d98aa' : '#a9b4c4',
      L = out ? '#69758a' : '#7d8aa0',
      R = out ? '#505c72' : '#5f6c83';
    cube(g, i, j, i + 1, j + 1, 0, h, top, L, R);
    wallFx(g, i, j, i + 1, j + 1, h);
    if (!out && h > 30) {
      /* fenêtres */
      if (j === 0 && i > 0 && i < vdim()[0] - 1) {
        const a = isoV(i + 0.18, 1, h - 8),
          b = isoV(i + 0.82, 1, h - 8),
          c2 = isoV(i + 0.82, 1, h - 24),
          d = isoV(i + 0.18, 1, h - 24);
        poly(g, [a, b, c2, d], '#f2a65a');
        poly(g, [a, b, [b[0], (b[1] + c2[1]) / 2], [a[0], (a[1] + d[1]) / 2]], '#ffd29a');
        poly(g, [a, b, c2, d], '', 'rgba(60,30,10,.55)');
        const m1 = isoV(i + 0.5, 1, h - 8),
          m2 = isoV(i + 0.5, 1, h - 24);
        g.strokeStyle = 'rgba(60,30,10,.45)';
        g.beginPath();
        g.moveTo(m1[0], m1[1]);
        g.lineTo(m2[0], m2[1]);
        g.stroke();
      }
      if (i === 0 && j > 0 && j < vdim()[1] - 1) {
        const a = isoV(1, j + 0.18, h - 8),
          b = isoV(1, j + 0.82, h - 8),
          c2 = isoV(1, j + 0.82, h - 24),
          d = isoV(1, j + 0.18, h - 24);
        poly(g, [a, b, c2, d], '#6e7fd4');
        poly(g, [a, b, [b[0], (b[1] + c2[1]) / 2], [a[0], (a[1] + d[1]) / 2]], '#9fb0ff');
        poly(g, [a, b, c2, d], '', 'rgba(15,20,60,.55)');
        const m1 = isoV(1, j + 0.5, h - 8),
          m2 = isoV(1, j + 0.5, h - 24);
        g.strokeStyle = 'rgba(15,20,60,.45)';
        g.beginPath();
        g.moveTo(m1[0], m1[1]);
        g.lineTo(m2[0], m2[1]);
        g.stroke();
      }
    }
  } else if (c === 'd' || c === 'T') {
    shadowBox(g, i + 0.06, j + 0.1, i + 0.94, j + 0.9);
    cube(g, i + 0.06, j + 0.1, i + 0.94, j + 0.9, 0, 13, '#d3ae72', '#9c7a48', '#7a5c36');
    /* veinage du plateau, arête éclairée, accessoires de bureau */
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = 1;
    g.beginPath();
    const t0 = isoV(i + 0.06, j + 0.9, 13),
      t1 = isoV(i + 0.94, j + 0.9, 13),
      t2 = isoV(i + 0.94, j + 0.1, 13);
    g.moveTo(t0[0], t0[1]);
    g.lineTo(t1[0], t1[1]);
    g.lineTo(t2[0], t2[1]);
    g.stroke();
    const dh = (i * 7 + j * 13) % 5;
    if (dh === 0 || dh === 3)
      cube(g, i + 0.18, j + 0.62, i + 0.5, j + 0.78, 13, 14.2, '#e9edf3', '#c4c9d3', '#9aa1ae');
    if (dh === 1 || dh === 4)
      cube(g, i + 0.72, j + 0.6, i + 0.82, j + 0.7, 13, 18, '#f2f2f2', '#d4d4d4', '#b0b0b0');
    if (dh === 2) {
      cube(g, i + 0.66, j + 0.2, i + 0.86, j + 0.45, 13, 14.6, '#fff', '#dedede', '#bcbcbc');
      cube(g, i + 0.7, j + 0.24, i + 0.9, j + 0.49, 14.6, 15.8, '#f6f0d8', '#d8cfae', '#b3aa8a');
    }
    if (c === 'T' || (i * 5 + j * 3) % 3 === 0) {
      cube(g, i + 0.3, j + 0.3, i + 0.7, j + 0.45, 13, 24, '#2a303c', '#1b2029', '#14181f');
      poly(
        g,
        [
          isoV(i + 0.32, j + 0.45, 23),
          isoV(i + 0.68, j + 0.45, 23),
          isoV(i + 0.68, j + 0.45, 15),
          isoV(i + 0.32, j + 0.45, 15)
        ],
        c === 'T' ? '#4ee3f0' : '#7fb4ff'
      );
    }
  } else if (c === 'p') {
    g.fillStyle = 'rgba(0,0,0,.28)';
    const [a, b] = isoV(i + 0.5, j + 0.5);
    g.beginPath();
    g.ellipse(a, b, 13, 6, 0, 0, 7);
    g.fill();
    cube(g, i + 0.3, j + 0.3, i + 0.7, j + 0.7, 0, 9, '#b5654a', '#8e4a35', '#733b2a');
    const [cx, cy] = isoV(i + 0.5, j + 0.5, 14);
    g.fillStyle = '#2f9e57';
    for (let k = 0; k < 6; k++) {
      const an = k * 1.05;
      g.beginPath();
      g.ellipse(cx + Math.cos(an) * 7, cy - 6 + Math.sin(an) * 5, 6, 9, an, 0, 7);
      g.fill();
    }
    g.fillStyle = '#46c06f';
    g.beginPath();
    g.ellipse(cx, cy - 9, 6, 8, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(190,255,200,.35)';
    g.beginPath();
    g.ellipse(cx - 2.5, cy - 12, 2.2, 5, -0.4, 0, 7);
    g.ellipse(cx + 5, cy - 7, 1.8, 4, 0.5, 0, 7);
    g.fill();
    cube(g, i + 0.27, j + 0.27, i + 0.73, j + 0.73, 8, 10, '#c9775a', '#a15c43', '#82493a');
  } else if (c === 'c') {
    const h = WH[f][j * W + i];
    cube(g, i + 0.04, j + 0.04, i + 0.96, j + 0.96, 0, h, '#8a9aa9', '#5d6c7a', '#485560');
    wallFx(g, i + 0.04, j + 0.04, i + 0.96, j + 0.96, h);
    if (h > 20) {
      const a = isoV(i + 0.1, j + 0.96, h - 6),
        b = isoV(i + 0.9, j + 0.96, h - 6),
        c2 = isoV(i + 0.9, j + 0.96, h - 14),
        d = isoV(i + 0.1, j + 0.96, h - 14);
      poly(g, [a, b, c2, d], 'rgba(0,0,0,.25)');
    }
  } else if (c === 'r') {
    const h = WH[f][j * W + i];
    cube(g, i + 0.05, j + 0.05, i + 0.95, j + 0.95, 0, h, '#2d3a49', '#1b232d', '#141a22');
    g.strokeStyle = 'rgba(120,150,180,.28)';
    g.lineWidth = 1;
    for (let k = 1; k < 5; k++) {
      const a = isoV(i + 0.05, j + 0.95, (h * k) / 5),
        b = isoV(i + 0.95, j + 0.95, (h * k) / 5);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
    if (h > 20)
      for (let k = 0; k < 4; k++) {
        const p = isoV(i + 0.2 + k * 0.18, j + 0.95, h - 8 - k * 0 + ((k * 7) % 3) * 5);
        g.fillStyle = (k + Math.floor(ST.S.t * 2)) % 3 === 0 ? '#4ee3f0' : '#58d68d';
        g.fillRect(p[0] - 1.5, p[1], 3, 2);
      }
  } else if (c === 'm') {
    shadowBox(g, i + 0.15, j + 0.15, i + 0.85, j + 0.85);
    cube(g, i + 0.15, j + 0.15, i + 0.85, j + 0.85, 0, 24, '#e6e9ef', '#aab1bd', '#858d99');
    poly(
      g,
      [
        isoV(i + 0.2, j + 0.85, 19),
        isoV(i + 0.8, j + 0.85, 19),
        isoV(i + 0.8, j + 0.85, 9),
        isoV(i + 0.2, j + 0.85, 9)
      ],
      '#3a2a22'
    );
    cube(g, i + 0.4, j + 0.3, i + 0.6, j + 0.5, 24, 28, '#ff6b4a', '#c94d33', '#a33d28');
  } else if (c === 'x') {
    shadowBox(g, i + 0.12, j + 0.2, i + 0.88, j + 0.8);
    cube(g, i + 0.12, j + 0.2, i + 0.88, j + 0.8, 0, 18, '#f0f2f5', '#b9bec8', '#8f96a3');
    cube(g, i + 0.2, j + 0.25, i + 0.8, j + 0.45, 18, 21, '#2e3541', '#232832', '#1b1f27');
  } else if (c === 'b') {
    shadowBox(g, i + 0.1, j + 0.12, i + 0.9, j + 0.88);
    cube(g, i + 0.1, j + 0.12, i + 0.9, j + 0.88, 0, 9, '#c0504d', '#933b39', '#742f2d');
    cube(g, i + 0.1, j + 0.12, i + 0.9, j + 0.3, 9, 20, '#cf605c', '#a24340', '#7d3331');
  } else if (c === 'S') {
    cube(g, i + 0.1, j + 0.1, i + 0.9, j + 0.9, 0, 26, '#8e98a6', '#6c7686', '#545d6b');
    const p = isoV(i + 0.5, j + 0.9, 16);
    g.fillStyle = '#d9a441';
    g.beginPath();
    g.arc(p[0], p[1], 4, 0, 7);
    g.fill();
    g.fillStyle = '#3a3320';
    g.fillRect(p[0] - 0.7, p[1] - 3, 1.4, 3);
    if (ST.S.team.key) {
      poly(
        g,
        [
          isoV(i + 0.2, j + 0.9, 22),
          isoV(i + 0.8, j + 0.9, 22),
          isoV(i + 0.8, j + 0.9, 4),
          isoV(i + 0.2, j + 0.9, 4)
        ],
        '#12151b'
      );
    }
  } else if (c === 'U' || c === 'N') {
    for (let k = 0; k < 4; k++) {
      const z = c === 'U' ? k * 5 : (3 - k) * 5;
      cube(
        g,
        i + 0.05,
        j + 0.05 + k * 0.22,
        i + 0.95,
        j + 0.27 + k * 0.22,
        0,
        z + 4,
        '#cdd2db',
        '#9aa3b2',
        '#7d8695'
      );
    }
    const pu = 0.5 + 0.5 * Math.sin(ST.S.t * 4),
      bob = Math.sin(ST.S.t * 4) * 3;
    g.save();
    g.globalAlpha = 0.35 + 0.35 * pu;
    g.fillStyle = '#ffd166';
    poly(
      g,
      [
        isoV(i - 0.15, j - 0.15, 0),
        isoV(i + 1.15, j - 0.15, 0),
        isoV(i + 1.15, j + 1.15, 0),
        isoV(i - 0.15, j + 1.15, 0)
      ],
      'rgba(255,209,102,.35)'
    );
    g.strokeStyle = '#ffd166';
    g.lineWidth = 2.5;
    g.beginPath();
    [
      [i - 0.15, j - 0.15],
      [i + 1.15, j - 0.15],
      [i + 1.15, j + 1.15],
      [i - 0.15, j + 1.15]
    ].forEach((q, n) => {
      const w = isoV(q[0], q[1], 0);
      n ? g.lineTo(w[0], w[1]) : g.moveTo(w[0], w[1]);
    });
    g.closePath();
    g.stroke();
    g.restore();
    const p = isoV(i + 0.5, j + 0.5, 40 + bob);
    g.fillStyle = '#000';
    g.beginPath();
    g.arc(p[0], p[1] - 5, 13, 0, 7);
    g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.arc(p[0], p[1] - 5, 11, 0, 7);
    g.fill();
    g.fillStyle = '#1a1a1a';
    g.font = 'bold 15px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(c === 'U' ? '▲' : '▼', p[0], p[1] - 4);
  } else if (isDoor(c)) {
    const vert =
      (vch(f, i, j - 1) === '#' || isDoor(vch(f, i, j - 1))) &&
      (vch(f, i, j + 1) === '#' || isDoor(vch(f, i, j + 1))); /* mur le long de y */
    const open = ST.S.dOpen[f + ',' + wcell(i, j)[0] + ',' + wcell(i, j)[1]],
      col =
        c === '1'
          ? ['#3b82f6', '#2a64c4', '#1d4a94']
          : c === '2'
            ? ['#ef4444', '#b53232', '#8a2525']
            : c === '4'
              ? ['#34b8c4', '#238894', '#18646e']
              : ['#9aa3b0', '#747d8a', '#5a626e'];
    const hd = 34;
    if (vert) {
      if (!open) cube(g, i + 0.38, j, i + 0.62, j + 1, 0, hd, col[0], col[1], col[2]);
      else {
        cube(g, i + 0.38, j, i + 0.62, j + 0.12, 0, hd, col[0], col[1], col[2]);
        cube(g, i + 0.38, j + 0.88, i + 0.62, j + 1, 0, hd, col[0], col[1], col[2]);
      }
    } else {
      if (!open) cube(g, i, j + 0.38, i + 1, j + 0.62, 0, hd, col[0], col[1], col[2]);
      else {
        cube(g, i, j + 0.38, i + 0.12, j + 0.62, 0, hd, col[0], col[1], col[2]);
        cube(g, i + 0.88, j + 0.38, i + 1, j + 0.62, 0, hd, col[0], col[1], col[2]);
      }
    }
    const p = isoV(i + 0.5, j + 0.5, hd + 5);
    g.fillStyle = open ? '#58d68d' : '#ff5d5d';
    g.beginPath();
    g.arc(p[0], p[1], 3, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.font = 'bold 9px sans-serif';
    g.textAlign = 'center';
    g.fillText(c === '3' ? 'DG' : c === '4' ? 'SRV' : c, p[0], p[1] - 6);
  } else drawParty(g, f, i, j, c);
}

/** Cases du pot de départ : bar, table de beer pong, table haute, cabine de WC, garde-corps, porte vitrée, porte de l'étage 15 */
function drawParty(g: CanvasRenderingContext2D, f: number, i: number, j: number, c: string) {
  if (c === 'B') {
    cube(g, i + 0.04, j + 0.14, i + 0.96, j + 0.86, 0, 17, '#c8935f', '#8a5a34', '#6b4426');
    cube(g, i + 0.04, j + 0.14, i + 0.96, j + 0.3, 17, 19, '#e4c29a', '#b08558', '#8a6844');
    const cols = ['#4aa3df', '#e2493b', '#58c27d', '#f3c53a'];
    for (let k = 0; k < 3; k++) {
      const x = i + 0.2 + k * 0.3,
        col = cols[(i * 3 + j + k) % 4];
      cube(g, x, j + 0.45, x + 0.1, j + 0.55, 19, 28, col, col, col);
    }
  } else if (c === 'P') {
    cube(g, i, j, i + 1, j + 1, 0, 12, '#3f7fc4', '#2b5a8a', '#20446a');
    for (const [dx, dy] of [
      [0.3, 0.5],
      [0.7, 0.5]
    ]) {
      const [cx, cy] = isoV(i + dx, j + dy, 12);
      g.fillStyle = '#e2493b';
      g.beginPath();
      g.ellipse(cx, cy, 5, 2.6, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(cx - 3.5, cy - 3, 7, 1.4);
    }
  } else if (c === 'o') {
    const [cx, cy] = isoV(i + 0.5, j + 0.5);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx, cy, 12, 6, 0, 0, 7);
    g.fill();
    g.fillStyle = '#4b525e';
    g.fillRect(cx - 1.6, cy - 24, 3.2, 24);
    g.fillStyle = '#e6d9bd';
    g.strokeStyle = '#8a7a58';
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(cx, cy - 25, 14, 7, 0, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#e2493b';
    g.beginPath();
    g.ellipse(cx + 3, cy - 27, 2.6, 1.4, 0, 0, 7);
    g.fill();
  } else if (c === 'W') {
    cube(g, i + 0.06, j + 0.06, i + 0.94, j + 0.94, 0, 30, '#e8f2f6', '#b9ccd5', '#93a8b2');
    poly(
      g,
      [
        isoV(i + 0.25, j + 0.94, 24),
        isoV(i + 0.75, j + 0.94, 24),
        isoV(i + 0.75, j + 0.94, 4),
        isoV(i + 0.25, j + 0.94, 4)
      ],
      '#7d94a0'
    );
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.font = 'bold 8px sans-serif';
    g.textAlign = 'center';
    const p = isoV(i + 0.5, j + 0.94, 28);
    g.fillText('WC', p[0], p[1]);
  } else if (c === 'k') {
    cube(g, i, j, i + 1, j + 1, 0, 11, '#c9c3b5', '#a39d90', '#857f73');
  } else if (c === 'g') {
    const vert = vch(f, i, j - 1) === '#' && vch(f, i, j + 1) === '#';
    const col = ['#bfe3f5', '#8fc0da', '#6f9fb8'];
    if (vert) {
      cube(g, i + 0.4, j, i + 0.6, j + 0.1, 0, 36, col[0], col[1], col[2]);
      cube(g, i + 0.4, j + 0.9, i + 0.6, j + 1, 0, 36, col[0], col[1], col[2]);
      cube(g, i + 0.4, j, i + 0.6, j + 1, 34, 37, col[0], col[1], col[2]);
    } else {
      cube(g, i, j + 0.4, i + 0.1, j + 0.6, 0, 36, col[0], col[1], col[2]);
      cube(g, i + 0.9, j + 0.4, i + 1, j + 0.6, 0, 36, col[0], col[1], col[2]);
      cube(g, i, j + 0.4, i + 1, j + 0.6, 34, 37, col[0], col[1], col[2]);
    }
  } else if (c === 'e' || c === 'E') {
    const open = c === 'E',
      vert = vch(f, i - 1, j) === '#' && vch(f, i + 1, j) === '#',
      col = open ? ['#58d68d', '#3fa56a', '#2e7c4f'] : ['#9aa3b0', '#747d8a', '#5a626e'];
    if (vert) cube(g, i, j + 0.1, i + 1, j + 0.9, 0, 38, col[0], col[1], col[2]);
    else cube(g, i + 0.1, j, i + 0.9, j + 1, 0, 38, col[0], col[1], col[2]);
    const p = isoV(i + 0.5, j + 0.5, 46);
    g.fillStyle = open ? '#58d68d' : '#ff5d5d';
    g.beginPath();
    g.arc(p[0], p[1], 3.4, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 10px sans-serif';
    g.textAlign = 'center';
    g.fillText('ÉTAGE 15', p[0], p[1] - 8);
  } else decor(g, f, i, j, c);
}

/** Une case de la carte est-elle un mur ou une cloison (pour prolonger une cloison vitrée) ? */
const wallish = (f: number, i: number, j: number) => '#cG '.includes(vch(f, i, j));
/** Éléments de décor des cartes de l'éditeur : cloison vitrée, table de réunion, fontaine à eau, armoire, canapé, pouf */
function decor(g: CanvasRenderingContext2D, f: number, i: number, j: number, c: string) {
  if (c === 'G') {
    const h = wallish(f, i - 1, j) || wallish(f, i + 1, j),
      v = wallish(f, i, j - 1) || wallish(f, i, j + 1),
      col = ['rgba(190,230,245,.55)', 'rgba(140,195,220,.5)', 'rgba(110,165,190,.5)'],
      fr = ['#d4dde6', '#aab6c2', '#8795a3'];
    const piece = (x0: number, y0: number, x1: number, y1: number) => {
      cube(g, x0, y0, x1, y1, 0, 3, fr[0], fr[1], fr[2]);
      cube(g, x0, y0, x1, y1, 3, 38, col[0], col[1], col[2]);
      cube(g, x0, y0, x1, y1, 38, 40, fr[0], fr[1], fr[2]);
    };
    if (h || !v) piece(i, j + 0.42, i + 1, j + 0.58);
    if (v) piece(i + 0.42, j, i + 0.58, j + 1);
  } else if (c === 'M') {
    const l = vch(f, i - 1, j) === 'M',
      r = vch(f, i + 1, j) === 'M',
      u = vch(f, i, j - 1) === 'M',
      d = vch(f, i, j + 1) === 'M',
      x0 = l ? i : i + 0.06,
      x1 = r ? i + 1 : i + 0.94,
      y0 = u ? j : j + 0.06,
      y1 = d ? j + 1 : j + 0.94;
    shadowBox(g, x0, y0, x1, y1);
    cube(g, x0, y0, x1, y1, 0, 13, '#d9b27a', '#a27d4d', '#7f6038');
    g.strokeStyle = 'rgba(255,255,255,.28)';
    g.lineWidth = 1;
    const a = isoV(x0, y1, 13),
      b = isoV(x1, y1, 13),
      e = isoV(x1, y0, 13);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(e[0], e[1]);
    g.stroke();
  } else if (c === 'w') {
    shadowBox(g, i + 0.22, j + 0.22, i + 0.78, j + 0.78);
    cube(g, i + 0.22, j + 0.22, i + 0.78, j + 0.78, 0, 20, '#eef2f6', '#bcc6d1', '#98a3b0');
    cube(g, i + 0.3, j + 0.3, i + 0.7, j + 0.7, 20, 34, '#9bdcf5', '#6cb6d6', '#4f94b3');
    cube(g, i + 0.42, j + 0.74, i + 0.58, j + 0.8, 12, 15, '#3b82f6', '#2a64c4', '#1d4a94');
  } else if (c === 'a') {
    shadowBox(g, i + 0.08, j + 0.12, i + 0.92, j + 0.88);
    cube(g, i + 0.08, j + 0.12, i + 0.92, j + 0.88, 0, 36, '#a5afbc', '#7b8695', '#5f6977');
    const p = isoV(i + 0.5, j + 0.88, 0),
      q = isoV(i + 0.5, j + 0.88, 36);
    g.strokeStyle = 'rgba(20,30,40,.45)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.stroke();
    for (const x of [0.38, 0.62]) {
      const k = isoV(i + x, j + 0.88, 18);
      g.fillStyle = '#2b3440';
      g.fillRect(k[0] - 1, k[1] - 1.5, 2, 3);
    }
  } else if (c === 'F') {
    shadowBox(g, i + 0.08, j + 0.1, i + 0.92, j + 0.9);
    cube(g, i + 0.08, j + 0.1, i + 0.92, j + 0.9, 0, 9, '#5f7fa6', '#486283', '#384c68');
    cube(g, i + 0.08, j + 0.1, i + 0.92, j + 0.3, 9, 21, '#7192bb', '#566f93', '#42566f');
    cube(g, i + 0.08, j + 0.3, i + 0.2, j + 0.9, 9, 15, '#7192bb', '#566f93', '#42566f');
    cube(g, i + 0.8, j + 0.3, i + 0.92, j + 0.9, 9, 15, '#7192bb', '#566f93', '#42566f');
  } else if (c === 'u') {
    const [cx, cy] = isoV(i + 0.5, j + 0.5);
    g.fillStyle = 'rgba(0,0,0,.26)';
    g.beginPath();
    g.ellipse(cx, cy + 1, 13, 6.5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#c96a24';
    g.fillRect(cx - 11, cy - 11, 22, 11);
    g.beginPath();
    g.ellipse(cx, cy, 11, 5.5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#f08a3c';
    g.beginPath();
    g.ellipse(cx, cy - 11, 11, 5.5, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.beginPath();
    g.ellipse(cx - 3, cy - 12, 4, 1.8, 0, 0, 7);
    g.fill();
  }
}
