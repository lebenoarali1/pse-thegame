/** Fichier : Éditeur de cartes : aperçu isométrique de l'étage affiché (rotation, zoom, déplacement) */
import { E, hooks } from './editorState';
import { TILE_BY, groundCol } from './editorView';

/** Hauteur des cases pleines, en cases (0 ou absent : posé au sol) */
const HEIGHT: Record<string, number> = {
  '#': 1,
  c: 0.7,
  k: 0.3,
  d: 0.4,
  p: 0.55,
  m: 0.9,
  b: 0.3,
  x: 0.9,
  r: 1,
  B: 0.55,
  P: 0.3,
  o: 0.5,
  W: 1,
  G: 1,
  M: 0.4,
  w: 0.7,
  a: 1,
  F: 0.45,
  u: 0.3,
  '1': 0.95,
  '2': 0.95,
  '3': 0.95,
  '4': 0.95,
  g: 0.95,
  e: 0.95,
  E: 0.95,
  S: 0.5,
  T: 0.35
};
const shadeCache = new Map<string, string>();
/** Assombrit (k < 1) ou éclaircit une couleur hexadécimale #rrggbb ou #rgb */
function shade(hex: string, k: number): string {
  const key = hex + k;
  const hit = shadeCache.get(key);
  if (hit) return hit;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16),
    c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  const out = 'rgb(' + c((n >> 16) & 255) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')';
  shadeCache.set(key, out);
  return out;
}

/** Construit l'aperçu dans un conteneur de panneau */
export function buildIso(body: HTMLElement) {
  const bar = document.createElement('div'),
    wrap = document.createElement('div'),
    cv = document.createElement('canvas');
  bar.className = 'edrow';
  wrap.className = 'edisoWrap';
  wrap.append(cv);
  body.append(bar, wrap);
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
  let cw = 300,
    ch = 300,
    rot = 0,
    k = 1,
    ox = 0,
    oy = 0,
    fitted = false;
  const dims = () => (rot % 2 ? [E.cur.h, E.cur.w] : [E.cur.w, E.cur.h]);
  /** Case de la carte pour une case tournée (u, v) */
  const src = (u: number, v: number): [number, number] => {
    const { w, h } = E.cur;
    return rot === 0
      ? [u, v]
      : rot === 1
        ? [v, h - 1 - u]
        : rot === 2
          ? [w - 1 - u, h - 1 - v]
          : [w - 1 - v, u];
  };
  const fit = () => {
    const [w, h] = dims();
    k = Math.max(0.08, Math.min(4, Math.min(cw / ((w + h) * 16), (ch - 40) / ((w + h) * 8 + 26))));
    ox = cw / 2 + ((h - w) * 16 * k) / 2;
    oy = Math.max(26 * k, (ch - (w + h) * 8 * k) / 2 + 10 * k);
    fitted = true;
  };
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070a12';
    ctx.fillRect(0, 0, cw, ch);
    const [w, h] = dims(),
      rows = E.cur.floors[E.floor].rows,
      TW = 32 * k,
      TH = 16 * k,
      hz = TH * 1.6;
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) {
        const sx = ox + (u - v) * (TW / 2),
          sy = oy + (u + v) * (TH / 2);
        if (sx < -TW - 4 || sx > cw + TW + 4 || sy < -hz - TH - 4 || sy > ch + TH + 4) continue;
        const [x, y] = src(u, v),
          c = rows[y][x];
        if (c === ' ') continue;
        const t = TILE_BY[c],
          ht = HEIGHT[c] || 0,
          ground = groundCol(E.floor, x, y)[(x + y) & 1];
        /* sol */
        diamond(sx, sy, TW, TH, 0, c !== '.' && !ht && t ? t.col : ground);
        if (!ht || !t) continue;
        const up = ht * hz;
        /* faces gauche et droite, puis dessus */
        ctx.fillStyle = shade(t.col, 0.72);
        ctx.beginPath();
        ctx.moveTo(sx - TW / 2, sy + TH / 2);
        ctx.lineTo(sx, sy + TH);
        ctx.lineTo(sx, sy + TH - up);
        ctx.lineTo(sx - TW / 2, sy + TH / 2 - up);
        ctx.fill();
        ctx.fillStyle = shade(t.col, 0.52);
        ctx.beginPath();
        ctx.moveTo(sx, sy + TH);
        ctx.lineTo(sx + TW / 2, sy + TH / 2);
        ctx.lineTo(sx + TW / 2, sy + TH / 2 - up);
        ctx.lineTo(sx, sy + TH - up);
        ctx.fill();
        diamond(sx, sy, TW, TH, up, t.col);
      }
  };
  function diamond(sx: number, sy: number, TW: number, TH: number, up: number, col: string) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - up);
    ctx.lineTo(sx + TW / 2, sy + TH / 2 - up);
    ctx.lineTo(sx, sy + TH - up);
    ctx.lineTo(sx - TW / 2, sy + TH / 2 - up);
    ctx.closePath();
    ctx.fill();
  }
  const resize = () => {
    const r = wrap.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = Math.floor(r.width);
    ch = Math.floor(r.height);
    cv.width = cw * dpr;
    cv.height = ch * dpr;
    cv.style.width = cw + 'px';
    cv.style.height = ch + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!fitted) fit();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };
  /** Dessine avec le rapport de pixels de l'écran */
  const redraw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };
  const zoomAt = (f: number, px: number, py: number) => {
    const k2 = Math.max(0.05, Math.min(6, k * f));
    ox = px - (px - ox) * (k2 / k);
    oy = py - (py - oy) * (k2 / k);
    k = k2;
    redraw();
  };
  /* barre : étages, rotation, ajuster */
  const chips = () => {
    bar.innerHTML = '';
    E.cur.floors.forEach((f, i) => {
      const b = document.createElement('button');
      b.className = 'edb' + (i === E.floor ? ' on' : '');
      b.textContent = f.name;
      b.id = 'edIsoFloor' + i;
      b.onclick = () => {
        E.floor = i;
        hooks.changed();
        chips();
        redraw();
      };
      bar.append(b);
    });
    const add = (t: string, id: string, fn: () => void) => {
      const b = document.createElement('button');
      b.className = 'edb';
      b.textContent = t;
      b.id = id;
      b.onclick = fn;
      bar.append(b);
    };
    add('↺', 'edIsoL', () => {
      rot = (rot + 3) % 4;
      fit();
      redraw();
    });
    add('↻', 'edIsoR', () => {
      rot = (rot + 1) % 4;
      fit();
      redraw();
    });
    add('⤢', 'edIsoFit', () => {
      fit();
      redraw();
    });
  };
  chips();
  /* gestes : un doigt déplace, deux doigts pincent, molette zoome */
  const ptrs = new Map<number, [number, number]>();
  let pd = 0;
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pd = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  };
  cv.onpointermove = e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    p[0] = e.clientX;
    p[1] = e.clientY;
    if (ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        r = cv.getBoundingClientRect();
      ox += dx / 2;
      oy += dy / 2;
      if (pd > 0) zoomAt(d / pd, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
      pd = d;
    } else {
      ox += dx;
      oy += dy;
      redraw();
    }
  };
  cv.onpointerup = cv.onpointercancel = e => {
    ptrs.delete(e.pointerId);
  };
  cv.onwheel = e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(wrap);
  requestAnimationFrame(resize);
  return { redraw, state: () => ({ rot, k }) };
}
