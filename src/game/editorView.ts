/** Fichier : Éditeur de cartes : zone d'édition (caméra, zoom au pincement et à la molette, dessin des cases, gestes du pointeur) */
import { $ } from './utils';
import { E, beginEdit, hooks, remember, snap, restore, touch, type Snap } from './editorState';
import {
  addZone,
  clearSel,
  clipTransform,
  copySel,
  flood,
  inMap,
  line,
  pasteAt,
  plot,
  selRect,
  selTransform,
  selectAll,
  shape
} from './editorTools';
import { shapeCells } from './gridOps';
import { currentSel, moveFree, placeObject, selectAt } from './editorObjects';
import { TYPE_BY, iconOf, objectById, partnerOf } from './mapObjects';
import type { MapObject } from './maps';
import { TILES, type Tile } from './maps';

/** Couleur de sol par matière (légèrement plus sombre sur les cases impaires pour voir la trame) */
export const MAT_COL: Record<string, [string, string]> = {
  carpet: ['#4b6086', '#455a7f'],
  dance: ['#3b2a5a', '#35264f'],
  pongfloor: ['#6a4a3a', '#634434'],
  tile: ['#bcd3da', '#b3cbd3'],
  grass: ['#4f8f4a', '#478843'],
  deck: ['#a07a52', '#98724a'],
  marble: ['#d5d0c4', '#c9c3b5'],
  lino: ['#a9bca8', '#a0b39f'],
  server: ['#2d4659', '#273d4e'],
  wood: ['#a56f3f', '#98653a'],
  corridor: ['#65769f', '#5e6f98'],
  concrete: ['#7e848d', '#787e87']
};
export const TILE_BY: Record<string, Tile> = Object.fromEntries(TILES.map(t => [t.c, t]));
export const FLOOR_BASE: [string, string] = ['#3d4d69', '#394965'];
/** Zoom : pixels par case, de très petit (carte 100 x 100 entière) à très grand */
export const Z_MIN = 3,
  Z_MAX = 64;

const cv = $('edCv') as unknown as HTMLCanvasElement;
const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
let cw = 300,
  ch = 300,
  dpr = 1,
  raf = 0;

/** Demande un redessin au prochain affichage */
export function redraw() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    draw();
  });
}
/** Vrai tant que l'utilisateur n'a pas zoomé ni déplacé la vue : un changement de taille de l'écran réajuste alors la carte */
let autoFit = true;
/** Adapte la taille du canvas à son conteneur */
export function resizeCv() {
  const box = $('edView').getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const ow = cw,
    oh = ch;
  cw = Math.floor(box.width);
  ch = Math.floor(box.height);
  cv.width = cw * dpr;
  cv.height = ch * dpr;
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  /* petit changement de hauteur (message de la barre d'état) : on ne bouge pas la carte sous le doigt */
  if (autoFit && (cw !== ow || Math.abs(ch - oh) > 40)) fitView();
  else redraw();
}
/** Ajuste le zoom et le centrage pour voir toute la carte */
export function fitView() {
  autoFit = true;
  const m = E.cur,
    z = Math.max(Z_MIN, Math.min(40, Math.floor(Math.min(cw / (m.w + 1), ch / (m.h + 1)) * 10) / 10));
  E.view.z = z;
  E.view.x = (m.w - cw / z) / 2;
  E.view.y = (m.h - ch / z) / 2;
  redraw();
  hooks.changed();
}
/** Garde au moins un morceau de la carte à l'écran */
function clampView() {
  const v = E.view,
    m = E.cur,
    vw = cw / v.z,
    vh = ch / v.z;
  v.x = Math.max(-vw + 3, Math.min(m.w - 3, v.x));
  v.y = Math.max(-vh + 3, Math.min(m.h - 3, v.y));
}
/** Zoome autour d'un point de l'écran (px, py en pixels du canvas) */
export function zoomAt(factor: number, px = cw / 2, py = ch / 2) {
  const v = E.view,
    wx = v.x + px / v.z,
    wy = v.y + py / v.z,
    z = Math.max(Z_MIN, Math.min(Z_MAX, v.z * factor));
  autoFit = false;
  v.z = z;
  v.x = wx - px / z;
  v.y = wy - py / z;
  clampView();
  redraw();
  hooks.changed();
}
/** Case sous un point de l'écran (coordonnées client) */
export function cellAt(cx: number, cy: number): [number, number] {
  const r = cv.getBoundingClientRect();
  return [Math.floor(E.view.x + (cx - r.left) / E.view.z), Math.floor(E.view.y + (cy - r.top) / E.view.z)];
}
/** Couleur du sol d'une case selon la zone de matière */
export function groundCol(f: number, x: number, y: number): [string, string] {
  const zs = E.cur.floors[f].zones;
  for (let i = zs.length - 1; i >= 0; i--) {
    const z = zs[i];
    if (x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]) return MAT_COL[z[4]] || FLOOR_BASE;
  }
  return FLOOR_BASE;
}

/** Dessine les cases visibles de l'étage affiché */
export function draw() {
  const m = E.cur,
    v = E.view,
    z = v.z;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, cw, ch);
  const rows = m.floors[E.floor].rows,
    x0 = Math.max(0, Math.floor(v.x)),
    y0 = Math.max(0, Math.floor(v.y)),
    x1 = Math.min(m.w - 1, Math.ceil(v.x + cw / z)),
    y1 = Math.min(m.h - 1, Math.ceil(v.y + ch / z)),
    px = (x: number) => Math.round((x - v.x) * z),
    py = (y: number) => Math.round((y - v.y) * z),
    glyphs = z >= 16;
  if (glyphs) {
    ctx.font = Math.floor(z * 0.62) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
  }
  for (let y = y0; y <= y1; y++) {
    const r = rows[y],
      ty = py(y),
      th = py(y + 1) - ty;
    for (let x = x0; x <= x1; x++) {
      const c = r[x],
        tx = px(x),
        tw = px(x + 1) - tx;
      let t = TILE_BY[c];
      if (c === '.') ctx.fillStyle = groundCol(E.floor, x, y)[(x + y) & 1];
      else {
        if (!t) t = { c, n: '?', col: '#7a2a2a', g: '?', group: '' };
        ctx.fillStyle = t.col;
      }
      ctx.fillRect(tx, ty, tw, th);
      if (glyphs && t && t.g) {
        ctx.fillStyle = '#fff';
        ctx.fillText(t.g, tx + tw / 2, ty + th / 2 + 1);
      }
    }
  }
  /* trame, quand les cases sont assez grandes */
  if (z >= 12) {
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = x0; x <= x1 + 1; x++) {
      ctx.moveTo(px(x) + 0.5, py(y0));
      ctx.lineTo(px(x) + 0.5, py(y1 + 1));
    }
    for (let y = y0; y <= y1 + 1; y++) {
      ctx.moveTo(px(x0), py(y) + 0.5);
      ctx.lineTo(px(x1 + 1), py(y) + 0.5);
    }
    ctx.stroke();
  }
  /* repères tous les 10 cases */
  if (z >= 6) {
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) ctx.fillText(String(x), px(x) + 2, 2);
    for (let y = Math.ceil(y0 / 10) * 10; y <= y1; y += 10) ctx.fillText(String(y), 2, py(y) + 2);
  }
  /* cadre de la carte */
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(px(0) - 1, py(0) - 1, px(m.w) - px(0) + 2, py(m.h) - py(0) + 2);
  /* zones de matière (visibles avec l'outil Matière) */
  if (E.tool === 'zone') {
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    for (const zn of m.floors[E.floor].zones) {
      ctx.strokeStyle = (MAT_COL[zn[4]] || FLOOR_BASE)[0];
      ctx.strokeRect(
        px(zn[0]) + 1,
        py(zn[1]) + 1,
        px(zn[2] + 1) - px(zn[0]) - 2,
        py(zn[3] + 1) - py(zn[1]) - 2
      );
    }
    ctx.setLineDash([]);
  }
  drawObjects(px, py, x0, y0, x1, y1);
  /* forme en cours de tracé */
  if (mode === 'shape' && shapeA && shapeB) {
    if (E.tool === 'zone') {
      ctx.fillStyle = (MAT_COL[E.mat] || FLOOR_BASE)[0];
      ctx.globalAlpha = 0.7;
      const x0 = Math.min(shapeA[0], shapeB[0]),
        y0 = Math.min(shapeA[1], shapeB[1]),
        x1 = Math.max(shapeA[0], shapeB[0]),
        y1 = Math.max(shapeA[1], shapeB[1]);
      ctx.fillRect(px(x0), py(y0), px(x1 + 1) - px(x0), py(y1 + 1) - py(y0));
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = (TILE_BY[E.tile] || { col: '#fff' }).col;
      ctx.globalAlpha = 0.8;
      for (const [cx, cy] of shapeCells(E.tool, shapeA, shapeB))
        if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1)
          ctx.fillRect(px(cx), py(cy), px(cx + 1) - px(cx), py(cy + 1) - py(cy));
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      px(shapeB[0]) + 0.5,
      py(shapeB[1]) + 0.5,
      px(shapeB[0] + 1) - px(shapeB[0]) - 1,
      py(shapeB[1] + 1) - py(shapeB[1]) - 1
    );
  }
  /* sélection */
  const s = selRect();
  if (s) {
    ctx.strokeStyle = '#4ee3f0';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(px(s[0]) + 1, py(s[1]) + 1, px(s[2] + 1) - px(s[0]) - 2, py(s[3] + 1) - py(s[1]) - 2);
    ctx.setLineDash([]);
  }
  /* case survolée, et aperçu du collage */
  if (E.hover && inMap(E.hover[0], E.hover[1])) {
    const [hx, hy] = E.hover;
    if (E.tool === 'paste' && E.clip.length) {
      ctx.fillStyle = 'rgba(78,227,240,.25)';
      ctx.fillRect(px(hx), py(hy), px(hx + E.clip[0].length) - px(hx), py(hy + E.clip.length) - py(hy));
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px(hx) + 0.5, py(hy) + 0.5, px(hx + 1) - px(hx) - 1, py(hy + 1) - py(hy) - 1);
  }
}

/* Gestes : un doigt dessine (ou déplace avec l'outil Main), deux doigts pincent et déplacent, molette zoome, clic droit ou milieu déplace */
const ptrs = new Map<number, { x: number; y: number }>();
type Mode = 'none' | 'paint' | 'pan' | 'pinch' | 'sel' | 'shape' | 'objmove';
/** Outils qui se tracent en glissant d'un coin à l'autre */
const SHAPE_TOOLS = ['line', 'rect', 'rectf', 'zone'];
let mode: Mode = 'none',
  moveObj: MapObject | null = null,
  moveStart: Snap | null = null,
  moveDirty = false,
  shapeA: [number, number] | null = null,
  shapeB: [number, number] | null = null,
  strokeStart: Snap | null = null,
  strokeDirty = false,
  last: [number, number] | null = null,
  pinchD = 0,
  panX = 0,
  panY = 0,
  space = false;

/** Applique l'outil courant à une case pendant un geste ; renvoie true si la carte a changé */
function apply(x: number, y: number, first: boolean): boolean {
  if (!inMap(x, y)) return false;
  switch (E.tool) {
    case 'pencil': {
      const ok = last ? line(last[0], last[1], x, y, E.tile) : plot(x, y, E.tile);
      last = [x, y];
      return ok;
    }
    case 'fill':
      return first && flood(x, y, E.tile) > 0;
    case 'paste':
      return first && pasteAt(x, y) > 0;
    default:
      return false;
  }
}
/** Mémorise le début d'un geste modifiant la carte */
function startStroke() {
  beginEdit();
  strokeStart = snap();
  strokeDirty = false;
}
/** Termine un geste : si la carte a changé, il devient une étape d'annulation */
function endStroke() {
  if (strokeStart && strokeDirty) {
    remember(strokeStart);
    touch();
    hooks.changed();
  }
  strokeStart = null;
  strokeDirty = false;
  last = null;
}

/** Termine une forme glissée : une seule étape d'annulation */
function commitShape() {
  const a = shapeA,
    b = shapeB;
  shapeA = shapeB = null;
  redraw();
  if (!a || !b) return;
  beginEdit();
  const s = snap();
  const ok = E.tool === 'zone' ? addZone(a, b, E.mat) : shape(E.tool, a, b, E.tile) > 0;
  if (ok) {
    remember(s);
    touch();
    hooks.changed();
    redraw();
  }
}

cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) {
    /* un second doigt : on annule le trait commencé, on passe en pincement */
    if (mode === 'paint' && strokeStart) restore(strokeStart);
    strokeStart = null;
    strokeDirty = false;
    last = null;
    shapeA = shapeB = null;
    const [a, b] = [...ptrs.values()];
    pinchD = Math.hypot(a.x - b.x, a.y - b.y);
    mode = 'pinch';
    return;
  }
  const [x, y] = cellAt(e.clientX, e.clientY);
  if (e.button === 1 || e.button === 2 || space || E.tool === 'hand') {
    mode = 'pan';
    panX = e.clientX;
    panY = e.clientY;
    return;
  }
  if (E.pickFrom) {
    hooks.pickAt(x, y);
    return;
  }
  if (E.tool === 'obj') {
    if (!inMap(x, y)) return;
    selectAt(x, y);
    const s = currentSel();
    if (s?.o && TYPE_BY[s.o.type]?.pure) {
      mode = 'objmove';
      moveObj = s.o;
      moveStart = null;
      moveDirty = false;
    }
    return;
  }
  if (E.tool === 'put') {
    if (inMap(x, y)) placeObject(x, y);
    return;
  }
  if (E.tool === 'sel') {
    mode = 'sel';
    E.selA = [Math.max(0, Math.min(E.cur.w - 1, x)), Math.max(0, Math.min(E.cur.h - 1, y))];
    E.selB = E.selA;
    hooks.changed();
    redraw();
    return;
  }
  if (E.tool === 'pick') {
    if (inMap(x, y)) {
      E.tile = E.cur.floors[E.floor].rows[y][x];
      E.tool = 'pencil';
      hooks.changed();
    }
    return;
  }
  if (SHAPE_TOOLS.includes(E.tool)) {
    mode = 'shape';
    shapeA = shapeB = [Math.max(0, Math.min(E.cur.w - 1, x)), Math.max(0, Math.min(E.cur.h - 1, y))];
    redraw();
    return;
  }
  mode = 'paint';
  startStroke();
  if (apply(x, y, true)) strokeDirty = true;
  redraw();
});
cv.addEventListener('pointermove', e => {
  const c = cellAt(e.clientX, e.clientY);
  if (!E.hover || E.hover[0] !== c[0] || E.hover[1] !== c[1]) {
    E.hover = c;
    hooks.changed();
    redraw();
  }
  if (!ptrs.has(e.pointerId)) return;
  const p = ptrs.get(e.pointerId)!,
    prevX = p.x,
    prevY = p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  if (mode === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()],
      d = Math.hypot(a.x - b.x, a.y - b.y),
      r = cv.getBoundingClientRect(),
      mx = (a.x + b.x) / 2 - r.left,
      my = (a.y + b.y) / 2 - r.top;
    /* déplacement du centre : ce que fait le doigt qui a bougé, réparti sur les deux */
    autoFit = false;
    E.view.x -= (e.clientX - prevX) / 2 / E.view.z;
    E.view.y -= (e.clientY - prevY) / 2 / E.view.z;
    if (pinchD > 0) zoomAt(d / pinchD, mx, my);
    pinchD = d;
    clampView();
    redraw();
  } else if (mode === 'pan') {
    autoFit = false;
    E.view.x -= (e.clientX - panX) / E.view.z;
    E.view.y -= (e.clientY - panY) / E.view.z;
    panX = e.clientX;
    panY = e.clientY;
    clampView();
    redraw();
  } else if (mode === 'sel' && E.selA) {
    E.selB = [Math.max(0, Math.min(E.cur.w - 1, c[0])), Math.max(0, Math.min(E.cur.h - 1, c[1]))];
    hooks.changed();
    redraw();
  } else if (mode === 'objmove' && moveObj) {
    const nx = Math.max(0, Math.min(E.cur.w - 1, c[0])),
      ny = Math.max(0, Math.min(E.cur.h - 1, c[1]));
    if (nx !== moveObj.x || ny !== moveObj.y) {
      if (!moveDirty) {
        const id = moveObj.id;
        beginEdit();
        moveStart = snap();
        moveObj = objectById(E.cur, id) || moveObj;
        moveDirty = true;
      }
      moveFree(moveObj, nx, ny);
      hooks.changed();
      redraw();
    }
  } else if (mode === 'shape' && shapeA) {
    shapeB = [Math.max(0, Math.min(E.cur.w - 1, c[0])), Math.max(0, Math.min(E.cur.h - 1, c[1]))];
    redraw();
  } else if (mode === 'paint') {
    if (apply(c[0], c[1], false)) strokeDirty = true;
    redraw();
  }
});
const up = (e: PointerEvent) => {
  ptrs.delete(e.pointerId);
  if (mode === 'paint') endStroke();
  if (mode === 'shape') commitShape();
  if (mode === 'objmove') {
    if (moveDirty && moveStart) {
      remember(moveStart);
      touch();
    }
    moveObj = null;
    moveStart = null;
    moveDirty = false;
    hooks.changed();
  }
  if (mode !== 'pinch' || ptrs.size < 2) mode = 'none';
  if (!ptrs.size) hooks.changed();
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => {
  E.hover = null;
  redraw();
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  },
  { passive: false }
);
window.addEventListener('keydown', e => {
  if (
    e.code === 'Space' &&
    $('edBox').classList.contains('show') &&
    !(e.target instanceof HTMLInputElement)
  ) {
    space = true;
    e.preventDefault();
  }
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') space = false;
});
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCv).observe($('edView'));

/** Copie, coupe ou efface la sélection (renvoie le nombre de cases concernées) */
export function selAction(a: 'copy' | 'cut' | 'clear'): number {
  const n = a === 'clear' ? 0 : copySel();
  if (a !== 'copy') {
    beginEdit();
    const s = snap();
    const k = clearSel();
    if (k) {
      remember(s);
      touch();
    }
    hooks.changed();
    redraw();
    return a === 'cut' ? n : k;
  }
  return n;
}

/** Miroir ou rotation : de la sélection (une étape d'annulation) ou, en mode collage, du presse-papiers */
export function transformStep(op: 'flipH' | 'flipV' | 'rot'): number {
  if (E.tool === 'paste') {
    clipTransform(op);
    hooks.changed();
    redraw();
    return E.clip.length * (E.clip[0]?.length || 0);
  }
  if (!selRect()) return 0;
  beginEdit();
  const s = snap();
  const n = selTransform(op);
  if (n) {
    remember(s);
    touch();
  }
  hooks.changed();
  redraw();
  return n;
}
/** Sélectionne tout l'étage affiché */
export function selectEverything() {
  selectAll();
  hooks.changed();
  redraw();
}

/** Couleur de fond du repère de chaque type d'objet libre */
const OBJ_COL: Record<string, string> = {
  switch: '#b8860b',
  camera: '#a32626',
  poi: '#13707a',
  spawn: '#1f8a5c'
};
/** Dessine les objets de l'étage affiché : repères, cônes des caméras, liens, état des escaliers, objet choisi */
function drawObjects(
  px: (x: number) => number,
  py: (y: number) => number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  const m = E.cur,
    z = E.view.z,
    sel = currentSel(),
    cxp = (x: number) => (x + 0.5 - E.view.x) * z,
    cyp = (y: number) => (y + 0.5 - E.view.y) * z;
  const objs = m.objects.filter(o => o.f === E.floor);
  /* cônes des caméras (derrière les repères) */
  if (z >= 8)
    for (const o of objs) {
      if (o.type !== 'camera' || o.x < x0 - 12 || o.x > x1 + 12 || o.y < y0 - 12 || o.y > y1 + 12) continue;
      const p = o.props || {},
        a = (Number(p.angle) * Math.PI) / 180,
        half = (Number(p.fov) * Math.PI) / 360,
        r = Number(p.range) * z,
        sw = (Number(p.sweep) * Math.PI) / 180,
        on = sel?.o === o;
      ctx.beginPath();
      ctx.moveTo(cxp(o.x), cyp(o.y));
      ctx.arc(cxp(o.x), cyp(o.y), r, a - half, a + half);
      ctx.closePath();
      ctx.fillStyle = on ? 'rgba(239,68,68,.28)' : 'rgba(239,68,68,.13)';
      ctx.fill();
      if (on && sw > 0) {
        ctx.strokeStyle = 'rgba(255,200,80,.9)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        for (const b of [a - sw, a + sw]) {
          ctx.beginPath();
          ctx.moveTo(cxp(o.x), cyp(o.y));
          ctx.lineTo(cxp(o.x) + Math.cos(b) * r, cyp(o.y) + Math.sin(b) * r);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }
  /* zone éclairée de l'interrupteur choisi */
  if (sel?.o?.type === 'switch' && sel.f === E.floor) {
    const p = sel.o.props || {},
      a =
        Number(p.x0) < 0
          ? [0, 0, m.w - 1, m.h - 1]
          : [Number(p.x0), Number(p.y0), Number(p.x1), Number(p.y1)];
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(px(a[0]) + 1, py(a[1]) + 1, px(a[2] + 1) - px(a[0]) - 2, py(a[3] + 1) - py(a[1]) - 2);
    ctx.setLineDash([]);
  }
  for (const o of objs) {
    if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
    const t = TYPE_BY[o.type],
      tx = px(o.x),
      ty = py(o.y),
      tw = px(o.x + 1) - tx;
    if (t?.pure) {
      if (z >= 10) {
        ctx.fillStyle = OBJ_COL[o.type] || '#444';
        ctx.beginPath();
        ctx.roundRect(tx + 2, ty + 2, tw - 4, tw - 4, Math.max(2, z * 0.18));
        ctx.fill();
        if (z >= 14) {
          ctx.font = Math.floor(z * 0.58) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff';
          ctx.fillText(iconOf(o), tx + tw / 2, ty + tw / 2 + 1);
        }
      } else {
        ctx.fillStyle = OBJ_COL[o.type] ? '#ffd166' : '#fff';
        ctx.beginPath();
        ctx.arc(tx + tw / 2, ty + tw / 2, Math.max(2, z * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if ((o.type === 'stairs' || o.type === 'vent') && z >= 6) {
      /* point vert : relié ; point rouge : relié à rien */
      ctx.fillStyle = partnerOf(m, o) ? '#34d399' : '#ef4444';
      ctx.beginPath();
      ctx.arc(
        tx + tw - Math.max(3, z * 0.2),
        ty + Math.max(3, z * 0.2),
        Math.max(2.5, z * 0.17),
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else if (o.r !== undefined && z >= 10) {
      /* flèche d'orientation du mobilier */
      const a = (o.r - 1) * (Math.PI / 2),
        c0 = tx + tw / 2,
        c1 = ty + tw / 2,
        r = tw * 0.32;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(c0 + Math.cos(a) * r, c1 + Math.sin(a) * r);
      ctx.lineTo(c0 + Math.cos(a + 2.5) * r * 0.8, c1 + Math.sin(a + 2.5) * r * 0.8);
      ctx.lineTo(c0 + Math.cos(a - 2.5) * r * 0.8, c1 + Math.sin(a - 2.5) * r * 0.8);
      ctx.closePath();
      ctx.fill();
    }
  }
  /* lien de l'objet choisi */
  if (sel?.o && (sel.o.type === 'stairs' || sel.o.type === 'vent')) {
    const p = partnerOf(m, sel.o);
    if (p && p.f === E.floor) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cxp(sel.o.x), cyp(sel.o.y));
      ctx.lineTo(cxp(p.x), cyp(p.y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cxp(p.x), cyp(p.y), Math.max(5, z * 0.5), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p && z >= 8) {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('→ ' + (m.floors[p.f]?.name ?? '?'), px(sel.o.x) + 2, py(sel.o.y) - 2);
    }
  }
  /* repère de l'objet choisi */
  if (sel && sel.f === E.floor) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(
      px(sel.x) - 1,
      py(sel.y) - 1,
      px(sel.x + 1) - px(sel.x) + 2,
      py(sel.y + 1) - py(sel.y) + 2
    );
  }
}
