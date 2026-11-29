/** Fichier : Rendu du sol de chaque étage mis en cache (zones, textures) et positions des lumières */
import { H, NF, OFFY, PARTY, W, isoV, offx, vdim, wcell } from './utils';
import { STY, ch, vch, zoneOf } from './levelData';
import { poly } from './renderShapes';
import { isCarpet } from './maps';
/* rendu : floors pré-rendus */
export const FLOORC: HTMLCanvasElement[] = [];
/** Dessine une case de sol en losange */
export function diamond(g: CanvasRenderingContext2D, x: number, y: number, fill: string) {
  const [sx, sy] = isoV(x, y);
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(sx + 32, sy + 16);
  g.lineTo(sx, sy + 32);
  g.lineTo(sx - 32, sy + 16);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
/** Nombre pseudo-aléatoire stable entre 0 et 1 pour une case (et un numéro de variante) */
export function hash(x: number, y: number, k = 0) {
  let h = (x * 374761393 + y * 668265263 + k * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/** Dessine la tranche du bâtiment sous le sol (deux faces et ombre portée) */
function slab(g: CanvasRenderingContext2D, vw: number, vh: number) {
  const T = 26;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.6)';
  g.shadowBlur = 34;
  g.shadowOffsetY = 20;
  poly(g, [isoV(0, vh), isoV(vw, vh), isoV(vw, vh, -T), isoV(0, vh, -T)], '#3a425c');
  poly(g, [isoV(vw, 0), isoV(vw, vh), isoV(vw, vh, -T), isoV(vw, 0, -T)], '#272d44');
  g.restore();
  /* reflet sur l'arête haute et plancher technique */
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.lineWidth = 1.5;
  g.beginPath();
  const a = isoV(0, vh),
    b = isoV(vw, vh),
    c = isoV(vw, 0);
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.lineTo(c[0], c[1]);
  g.stroke();
  poly(
    g,
    [isoV(0, vh, -T + 5), isoV(vw, vh, -T + 5), isoV(vw, vh, -T + 7), isoV(0, vh, -T + 7)],
    'rgba(78,227,240,.16)'
  );
  poly(
    g,
    [isoV(vw, 0, -T + 5), isoV(vw, vh, -T + 5), isoV(vw, vh, -T + 7), isoV(vw, 0, -T + 7)],
    'rgba(78,227,240,.1)'
  );
}
/** Ombre douce le long d'un bord de case contre un mur (dégradé vers le centre de la case) */
function edgeShade(g: CanvasRenderingContext2D, p1: number[], p2: number[], c: number[], a: number) {
  const k = 0.55,
    q1 = [p1[0] + (c[0] - p1[0]) * k, p1[1] + (c[1] - p1[1]) * k],
    q2 = [p2[0] + (c[0] - p2[0]) * k, p2[1] + (c[1] - p2[1]) * k],
    gr = g.createLinearGradient(
      (p1[0] + p2[0]) / 2,
      (p1[1] + p2[1]) / 2,
      (q1[0] + q2[0]) / 2,
      (q1[1] + q2[1]) / 2
    );
  gr.addColorStop(0, 'rgba(4,7,20,' + a + ')');
  gr.addColorStop(1, 'rgba(4,7,20,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(p1[0], p1[1]);
  g.lineTo(p2[0], p2[1]);
  g.lineTo(q2[0], q2[1]);
  g.lineTo(q1[0], q1[1]);
  g.closePath();
  g.fill();
}
/** Détails de matière d'une case de sol selon la zone (fibres, joints, veines, mouchetures) */
function groundDetail(g: CanvasRenderingContext2D, z: string, x: number, y: number, sx: number, sy: number) {
  const r1 = hash(x, y, 1);
  if (isCarpet(z) || z === 'corridor') {
    for (let k = 0; k < 6; k++) {
      g.fillStyle = k % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.06)';
      g.fillRect(sx + (hash(x, y, k + 3) - 0.5) * 44, sy + 16 + (hash(x, y, k + 9) - 0.5) * 20, 2.5, 1);
    }
  }
  if (z === 'corridor') {
    g.strokeStyle = 'rgba(255,209,102,.14)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(sx, sy + 5);
    g.lineTo(sx + 25, sy + 17.5);
    g.lineTo(sx, sy + 28);
    g.lineTo(sx - 25, sy + 17.5);
    g.closePath();
    g.stroke();
  }
  if (z === 'marble') {
    g.globalAlpha = 0.07;
    poly(
      g,
      [
        [sx, sy],
        [sx + 32, sy + 16],
        [sx, sy + 16],
        [sx - 32, sy + 16]
      ],
      '#fff'
    );
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(40,40,60,.16)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(sx - 30 + r1 * 14, sy + 16 + (r1 - 0.5) * 8);
    g.lineTo(sx + 6, sy + 10 + r1 * 10);
    g.lineTo(sx + 24, sy + 20);
    g.stroke();
  }
  if (z === 'lino') {
    g.fillStyle = 'rgba(255,255,255,.07)';
    g.beginPath();
    g.moveTo(sx, sy + 9);
    g.lineTo(sx + 16, sy + 16);
    g.lineTo(sx, sy + 23);
    g.lineTo(sx - 16, sy + 16);
    g.fill();
  }
  if (z === 'concrete') {
    for (let k = 0; k < 7; k++) {
      g.fillStyle = k % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.09)';
      g.fillRect(sx + (hash(x, y, k + 21) - 0.5) * 46, sy + 16 + (hash(x, y, k + 33) - 0.5) * 22, 1.6, 1.6);
    }
  }
  if (z === 'server') {
    g.fillStyle = 'rgba(78,227,240,.16)';
    for (const [dx, dy] of [
      [-10, 0],
      [10, 0],
      [0, -6],
      [0, 6]
    ])
      g.fillRect(sx + dx - 1, sy + 16 + dy - 1, 2, 2);
  }
}
/** Dessine et met en cache le sol d'un étage */
export function buildFloor(f: number) {
  const cv = document.createElement('canvas');
  /* pot de départ : un seul étage, les autres restent minuscules (économie de mémoire sur mobile) */
  if (PARTY && f > 0) {
    cv.width = cv.height = 1;
    FLOORC[f] = cv;
    return;
  }
  cv.width = (W + H) * 32 + 140;
  cv.height = (W + H) * 16 + OFFY + 90;
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  g.translate(offx(), OFFY);
  const [VWd, VHd] = vdim();
  slab(g, VWd, VHd);
  for (let y = 0; y < VHd; y++)
    for (let x = 0; x < VWd; x++) {
      const c = vch(f, x, y);
      if (c === ' ' || c === '#') continue;
      const [wx, wy] = wcell(x, y);
      const z = zoneOf(f, wx, wy),
        col = (STY[z] || STY.carpet)[(x + y) & 1];
      diamond(g, x, y, col);
      const h = ((x * 73 + y * 151) % 11) / 11;
      g.globalAlpha = 0.05 + h * 0.05;
      diamond(g, x, y, h > 0.5 ? '#fff' : '#000');
      g.globalAlpha = 1;
      const [sx, sy] = isoV(x, y);
      if (z === 'wood') {
        g.strokeStyle = 'rgba(40,20,5,.22)';
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 1; k < 4; k++) {
          const t = k / 4;
          g.moveTo(sx - 32 + 32 * t, sy + 16 - 16 * t);
          g.lineTo(sx + 32 * t, sy + 32 - 16 * t);
        }
        g.stroke();
      }
      if (z === 'deck') {
        g.strokeStyle = 'rgba(60,35,10,.2)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(sx - 16, sy + 8);
        g.lineTo(sx + 16, sy + 24);
        g.stroke();
      }
      if (z === 'dance' && (x + y) % 2 === 0) {
        g.globalAlpha = 0.16;
        diamond(g, x, y, ['#ff5ad0', '#5ad0ff', '#ffd25a'][(x * 3 + y) % 3]);
        g.globalAlpha = 1;
      }
      if (z === 'server') {
        g.strokeStyle = 'rgba(78,227,240,.18)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(sx - 32, sy + 16);
        g.lineTo(sx, sy);
        g.lineTo(sx + 32, sy + 16);
        g.stroke();
      }
      if (z === 'marble' && h > 0.7) {
        g.strokeStyle = 'rgba(120,120,140,.25)';
        g.beginPath();
        g.moveTo(sx - 10, sy + 14);
        g.lineTo(sx + 8, sy + 20);
        g.stroke();
      }
      groundDetail(g, z, x, y, sx, sy);
      g.strokeStyle = 'rgba(255,255,255,.07)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(sx - 32, sy + 16);
      g.lineTo(sx, sy);
      g.lineTo(sx + 32, sy + 16);
      g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.1)';
      g.beginPath();
      g.moveTo(sx - 32, sy + 16);
      g.lineTo(sx, sy + 32);
      g.lineTo(sx + 32, sy + 16);
      g.stroke();
      if (c === 'V') {
        diamond(g, x + 0.1, y + 0.1, 'rgba(0,0,0,0)');
        g.fillStyle = '#20252e';
        g.beginPath();
        g.moveTo(sx, sy + 6);
        g.lineTo(sx + 20, sy + 16);
        g.lineTo(sx, sy + 26);
        g.lineTo(sx - 20, sy + 16);
        g.closePath();
        g.fill();
        g.strokeStyle = '#6f7a8c';
        g.lineWidth = 1.5;
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.moveTo(sx + k * 7 - 8, sy + 16 + k * 3.5 + 4);
          g.lineTo(sx + k * 7 + 8, sy + 16 + k * 3.5 - 4);
          g.stroke();
        }
      }
      if (c === 'X') {
        g.fillStyle = '#2a2f3a';
        g.beginPath();
        g.moveTo(sx, sy + 3);
        g.lineTo(sx + 28, sy + 16);
        g.lineTo(sx, sy + 29);
        g.lineTo(sx - 28, sy + 16);
        g.closePath();
        g.fill();
        g.strokeStyle = '#ffd166';
        g.lineWidth = 2;
        g.setLineDash([5, 4]);
        g.stroke();
        g.setLineDash([]);
      }
    }
  /* ombres douces au pied des murs et des baies */
  const tall = (i: number, j: number) => {
    const c = vch(f, i, j);
    return c === '#' || c === 'c' || c === 'r';
  };
  for (let y = 0; y < VHd; y++)
    for (let x = 0; x < VWd; x++) {
      const c = vch(f, x, y);
      if (c === ' ' || tall(x, y)) continue;
      const [sx, sy] = isoV(x, y),
        T = [sx, sy],
        R = [sx + 32, sy + 16],
        B = [sx, sy + 32],
        L = [sx - 32, sy + 16],
        C = [sx, sy + 16];
      if (tall(x, y - 1)) edgeShade(g, T, R, C, 0.34);
      if (tall(x - 1, y)) edgeShade(g, T, L, C, 0.34);
      if (tall(x + 1, y)) edgeShade(g, R, B, C, 0.2);
      if (tall(x, y + 1)) edgeShade(g, L, B, C, 0.2);
    }
  FLOORC[f] = cv;
}
/* éclairage */
/** Reconstruit le sol de tous les étages (après une rotation de la vue) */
export function rebuildFloors() {
  for (let f = 0; f < NF; f++) buildFloor(f);
}
export const LIGHTS: [number, number, string | null][][] = Array.from({ length: NF }, () => []);
/** Recalcule les points de lumière de chaque étage d'après la carte courante */
export function rebuildLights() {
  for (let f = 0; f < NF; f++) {
    LIGHTS[f].length = 0;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        if (x % 4 !== 2 || y % 4 !== 2) continue;
        const c = ch(f, x, y);
        if (c === '#' || c === ' ') continue;
        const z = zoneOf(f, x, y);
        LIGHTS[f].push([
          x + 0.5,
          y + 0.5,
          z === 'server'
            ? '#4ee3f0'
            : z === 'wood'
              ? '#ffb866'
              : z === 'lino'
                ? '#ffe2b0'
                : z === 'dance'
                  ? '#ff5ad0'
                  : z === 'deck' || z === 'grass'
                    ? '#ffd28a'
                    : null
        ]);
      }
  }
}
rebuildLights();
export const lightSpr = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d') as CanvasRenderingContext2D,
    r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,.7)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  return c;
})();
export const glowSpr = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D,
    r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return c;
})();
