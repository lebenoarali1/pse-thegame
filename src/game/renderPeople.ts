/** Fichier : Dessin des personnages et des ennemis : corps, bras, accessoires (gobelet, cigarette, téléphone, balai), danse */
import { ST } from './store';
import { APP } from './castData';
import { clamp, iso, vang } from './utils';
import { rr } from './renderShapes';
import type { Enemy, PersonOpts } from './types';
/* rendu : personnages */
/** Éclaircit (k > 0) ou assombrit (k < 0) une couleur #rrggbb ; toute autre forme est rendue telle quelle */
export function tone(hex: string, k: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16),
    f = (v: number) => Math.round(clamp(k > 0 ? v + (255 - v) * k : v * (1 + k), 0, 255));
  return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
}
export function drawPerson(g: CanvasRenderingContext2D, fx: number, fy: number, o: PersonOpts) {
  const a = APP[o.look],
    s = o.s || 1,
    mv = o.moving,
    t = ST.S.t + (o.ph || 0),
    sw = o.laugh
      ? Math.sin(t * 24) * 2.2
      : o.dance
        ? Math.sin(t * 9) * 5
        : mv
          ? Math.sin(t * 10) * 4
          : o.idle
            ? Math.sin(t * 2.4) * 2
            : 0,
    bob = o.laugh
      ? Math.abs(Math.sin(t * 13)) * 3
      : o.dance
        ? Math.abs(Math.sin(t * 9)) * 3.5
        : mv
          ? Math.abs(Math.sin(t * 10)) * 1.6
          : o.idle
            ? (Math.sin(t * 2.4) + 1) * 1.5
            : 0,
    up = o.dance ? 12 + Math.sin(t * 9) * 3 : 0;
  const sdx = Math.cos(o.dir) - Math.sin(o.dir),
    sdy = Math.cos(o.dir) + Math.sin(o.dir),
    away = sdy < -0.35,
    ex = clamp(sdx, -1, 1);
  let body = a.body,
    legs = a.legs;
  const skin = a.skin;
  if (o.boxers) {
    body = '#f6dede';
    legs = a.skin;
  }
  g.save();
  g.translate(fx + (o.dance ? Math.sin(t * 4.5) * 3 : 0), fy);
  g.scale(s, s);
  if (o.idle && !mv) g.rotate(Math.sin(t * 1.7) * 0.06);
  if (o.dance) g.rotate(Math.sin(t * 4.5) * 0.1);
  if (o.laugh) g.rotate(0.16 + Math.sin(t * 13) * 0.05);
  const sh = g.createRadialGradient(0, 0, 1, 0, 0, 13);
  sh.addColorStop(0, 'rgba(0,0,0,.42)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.beginPath();
  g.ellipse(0, 0, 13, 6, 0, 0, 7);
  g.fill();
  if (o.sit) {
    g.strokeStyle = '#2b2f3a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-9, -1);
    g.lineTo(9, -1);
    g.moveTo(0, -1);
    g.lineTo(0, -9);
    g.stroke();
    g.fillStyle = '#4a5063';
    g.beginPath();
    g.ellipse(0, -9, 11, 5.5, 0, 0, 7);
    g.fill();
    g.translate(0, 5);
    if (!away) {
      g.fillStyle = '#3a3f4d';
      rr(g, -8, -34, 16, 17, 4);
      g.fill();
    }
  }
  if (o.kind === 'jordan') {
    /* chariot de ménage */
    const cx = -ex * 17,
      cy = 3;
    g.fillStyle = '#2e6fb5';
    g.fillRect(cx - 8, cy - 14, 16, 11);
    g.fillStyle = '#cfd8e3';
    g.fillRect(cx - 8, cy - 17, 16, 4);
    g.fillStyle = '#222';
    g.beginPath();
    g.arc(cx - 5, cy - 2, 2, 0, 7);
    g.arc(cx + 5, cy - 2, 2, 0, 7);
    g.fill();
    if (o.bodies) {
      g.fillStyle = '#e9b4b4';
      g.beginPath();
      g.arc(cx, cy - 18, 5, 0, 7);
      g.fill();
    }
  }
  if (o.kind === 'kevin' && !away) {
    g.fillStyle = '#394a7a';
    rr(g, -8, -34 - bob, 16, 18, 4);
    g.fill();
  }
  g.strokeStyle = legs;
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  if (o.sit) {
    g.moveTo(-3, -12);
    g.lineTo(-3 + ex * 6, -9);
    g.moveTo(3, -12);
    g.lineTo(3 + ex * 6, -9);
  } else {
    g.moveTo(-3, -12 - bob);
    g.lineTo(-3 + sw, -1);
    g.moveTo(3, -12 - bob);
    g.lineTo(3 - sw, -1);
  }
  g.stroke();
  if (!o.sit) {
    g.fillStyle = 'rgba(8,8,14,.8)';
    g.beginPath();
    g.ellipse(-3 + sw, -1, 3.4, 1.9, 0, 0, 7);
    g.ellipse(3 - sw, -1, 3.4, 1.9, 0, 0, 7);
    g.fill();
  }
  const bw = o.kind === 'beaugosse' ? 20 : o.kind === 'dg' ? 19 : 15,
    phoneArm = o.anim === 'phone' && !away;
  const bh = 20 + (o.kind === 'dg' ? 3 : 0),
    bg = g.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  bg.addColorStop(0, tone(body, 0.16));
  bg.addColorStop(0.55, body);
  bg.addColorStop(1, tone(body, -0.22));
  g.fillStyle = bg;
  rr(g, -bw / 2, -31 - bob, bw, bh, 5);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.34)';
  g.lineWidth = 0.9;
  g.stroke();
  g.strokeStyle = body;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(-bw / 2 + 1, -28 - bob);
  g.lineTo(-bw / 2 - 3 - sw * 0.4, -16 - bob - up);
  if (!phoneArm) {
    g.moveTo(bw / 2 - 1, -28 - bob);
    g.lineTo(bw / 2 + 3 + sw * 0.4, -16 - bob - up);
  }
  g.stroke();
  g.fillStyle = skin;
  g.beginPath();
  g.arc(-bw / 2 - 3 - sw * 0.4, -15 - bob - up, 2.4, 0, 7);
  if (!phoneArm) g.arc(bw / 2 + 3 + sw * 0.4, -15 - bob - up, 2.4, 0, 7);
  g.fill();
  if (o.sit && away) {
    g.fillStyle = 'rgba(58,63,77,.95)';
    rr(g, -8.5, -33, 17, 18, 4);
    g.fill();
  }
  if (o.boxers) {
    g.fillStyle = '#e0566b';
    g.font = '8px sans-serif';
    g.textAlign = 'center';
    g.fillText('♥ ♥', 0, -18);
  }
  const k = o.kind;
  if (k === 'marc' || k === 'manager') {
    g.fillStyle = k === 'marc' ? '#e5484d' : '#b33';
    g.beginPath();
    g.moveTo(0, -30 - bob);
    g.lineTo(2.5, -22 - bob);
    g.lineTo(0, -17 - bob);
    g.lineTo(-2.5, -22 - bob);
    g.fill();
    g.fillStyle = '#fff';
    g.fillRect(-2, -31 - bob, 4, 3);
  }
  if (k === 'jordan') {
    g.fillStyle = '#55657a';
    g.beginPath();
    g.arc(0, -31 - bob, 5, 3.14, 0);
    g.fill();
  }
  if (k === 'nadege') {
    g.fillStyle = '#e9d8ff';
    g.font = 'bold 7px sans-serif';
    g.textAlign = 'center';
    g.fillText('</>', 0, -20 - bob);
  }
  if (k === 'vigile') {
    g.fillStyle = '#e8c14a';
    g.fillRect(-6, -27 - bob, 4, 3);
  }
  if (k === 'dg') {
    g.fillStyle = '#e6c34a';
    g.beginPath();
    g.moveTo(0, -30 - bob);
    g.lineTo(2, -22 - bob);
    g.lineTo(0, -16 - bob);
    g.lineTo(-2, -22 - bob);
    g.fill();
  }
  if (k === 'assistante') {
    g.fillStyle = '#fff';
    g.fillRect(-5, -30 - bob, 10, 2);
  }
  /* tête */
  const hy = -37 - bob;
  const hg = g.createRadialGradient(-2.5, hy - 2.5, 1, 0, hy, 8);
  hg.addColorStop(0, tone(skin, 0.22));
  hg.addColorStop(1, tone(skin, -0.12));
  g.fillStyle = hg;
  g.beginPath();
  g.arc(0, hy, 7.3, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.3)';
  g.lineWidth = 0.8;
  g.stroke();
  g.fillStyle = o.hair || a.hair;
  if (k === 'jordan' || k === 'kevin' || k === 'vigile') {
    /* casquette */
    g.fillStyle = k === 'vigile' ? '#1c2a46' : k === 'kevin' ? '#e04a3a' : '#55657a';
    g.beginPath();
    g.arc(0, hy - 1, 7.6, 3.14, 0);
    g.fill();
    g.fillRect(-7.5, hy - 2, 15, 2);
    g.beginPath();
    g.ellipse(ex * 5.5, hy + 0, 5, 1.8, 0, 0, 7);
    if (!away) g.fill();
  } else if (k === 'nadege') {
    g.beginPath();
    g.arc(0, hy - 1, 7.6, 3.3, 6.1);
    g.fill();
    g.beginPath();
    g.arc(0, hy - 9, 4.2, 0, 7);
    g.fill();
  } else if (k === 'drh') {
    g.beginPath();
    g.arc(0, hy - 1, 7.6, 3.4, 6);
    g.fill();
    g.beginPath();
    g.arc(-ex * 3, hy - 9, 3.6, 0, 7);
    g.fill();
  } else if (k === 'assistante') {
    g.beginPath();
    g.arc(0, hy - 1, 7.8, 3.2, 6.2);
    g.fill();
    g.fillRect(-8, hy - 2, 3, 9);
    g.fillRect(5, hy - 2, 3, 9);
  } else if (k === 'dg') {
    g.beginPath();
    g.arc(0, hy - 2, 7, 3.4, 6.0);
    g.fill();
  } else {
    g.beginPath();
    g.arc(0, hy - 1.5, 7.4, 3.3, 6.1);
    g.fill();
  }
  if (!away) {
    g.fillStyle = '#1a1a22';
    if (k === 'beaugosse' || k === 'nadege') {
      g.fillStyle = k === 'beaugosse' ? '#0a0a0d' : '#6a4cd6';
      g.fillRect(-6 + ex * 2, hy - 2, 12, 3.2);
      if (k === 'nadege') {
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.fillRect(-5 + ex * 2, hy - 1.5, 4, 1.2);
      }
    } else {
      g.beginPath();
      g.arc(-2.4 + ex * 2.4, hy, 1.1, 0, 7);
      g.arc(2.4 + ex * 2.4, hy, 1.1, 0, 7);
      g.fill();
    }
    if (o.ko) {
      g.strokeStyle = '#222';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-4, hy - 2);
      g.lineTo(-1, hy + 1);
      g.moveTo(-1, hy - 2);
      g.lineTo(-4, hy + 1);
      g.moveTo(1, hy - 2);
      g.lineTo(4, hy + 1);
      g.moveTo(4, hy - 2);
      g.lineTo(1, hy + 1);
      g.stroke();
    }
  }
  if (o.smoke && !away) {
    g.fillStyle = '#f4f4f4';
    g.fillRect(ex * 6 - 1, hy + 3, 6, 1.7);
    g.fillStyle = '#ff7a3a';
    g.fillRect(ex * 6 + 4.6, hy + 3, 1.7, 1.7);
  }
  if (o.anim && !away) {
    const an = o.anim;
    if (an === 'phone') {
      const px = ex * 8 + bw * 0.15,
        py = hy + 2,
        wob = Math.sin(t * 5) * 0.6;
      g.strokeStyle = body;
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(bw / 2 - 1, -28 - bob);
      g.lineTo(bw / 2 + 5, -19 - bob);
      g.lineTo(px + 1, py + 8 + wob);
      g.stroke();
      g.lineCap = 'butt';
      g.fillStyle = skin;
      g.beginPath();
      g.arc(px + 1, py + 8 + wob, 2.5, 0, 7);
      g.fill();
      g.fillStyle = '#10131a';
      rr(g, px - 2.6, py - 4.5, 5.2, 9.5, 1.2);
      g.fill();
      g.fillStyle = Math.sin(t * 6) > 0 ? '#7fd0ff' : '#d2f0ff';
      g.fillRect(px - 1.8, py - 3.5, 3.6, 7);
    } else if (an === 'broom') {
      const sx = Math.sin(t * 3.2) * 7,
        hx = bw / 2 + 3,
        ex2 = hx + 4 + sx;
      g.strokeStyle = '#8a6a3a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(hx, -17 - bob);
      g.lineTo(ex2, 3);
      g.stroke();
      g.fillStyle = '#d3ad4e';
      g.beginPath();
      g.moveTo(ex2 - 4, 3);
      g.lineTo(ex2 + 4, 3);
      g.lineTo(ex2 + 7, 8);
      g.lineTo(ex2 - 7, 8);
      g.fill();
      for (let i = 0; i < 3; i++) {
        g.fillStyle = 'rgba(200,190,170,' + (0.5 - i * 0.14) + ')';
        g.beginPath();
        g.arc(ex2 + (sx > 0 ? -1 : 1) * ((t * 9 + i * 4) % 12), 7 - i * 1.5, 1.5, 0, 7);
        g.fill();
      }
    } else if (an === 'cup') {
      const u = (t * 1.5) % 1,
        cy = -50 - bob - Math.sin(u * 3.14) * 16,
        cx = ex * 9 + Math.sin(u * 6.28) * 2;
      g.fillStyle = '#f6f6f6';
      g.beginPath();
      g.moveTo(cx - 3, cy);
      g.lineTo(cx + 3, cy);
      g.lineTo(cx + 2, cy + 6);
      g.lineTo(cx - 2, cy + 6);
      g.fill();
      g.fillStyle = '#d9534f';
      g.fillRect(cx - 3, cy, 6, 1.6);
    } else if (an === 'smoke') {
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.7 + i / 3) % 1;
        g.fillStyle = 'rgba(235,235,245,' + 0.55 * (1 - u) + ')';
        g.beginPath();
        g.arc(ex * 6 + 5 + Math.sin(u * 5 + i) * 3, hy + 1 - u * 17, 1.6 + u * 2.6, 0, 7);
        g.fill();
      }
    }
  }
  g.restore();
}
/** Dessine un corps tombé au sol */
export function drawBody(g: CanvasRenderingContext2D, e: Enemy) {
  /* assommé */
  const [fx, fy] = iso(e.x, e.y);
  g.save();
  g.translate(fx, fy);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(0, 0, 17, 6, 0, 0, 7);
  g.fill();
  g.restore();
  g.save();
  g.translate(fx, fy - 4);
  g.rotate(-1.45);
  drawPerson(g, 0, 0, {
    look: e.type,
    kind: e.type,
    dir: 0,
    moving: false,
    boxers: e.uniformTaken,
    ko: true,
    s: 0.9
  });
  g.restore();
  const ns = Math.max(1, Math.ceil(5 * (1 - (e.koT || 0) / (e.koDur || 30))));
  for (let k = 0; k < ns; k++) {
    const an = ST.S.t * 3 + (k * 6.283) / ns,
      sx = fx + Math.cos(an) * 13,
      sy = fy - 22 + Math.sin(an) * 3.5;
    g.fillStyle = '#ffd54a';
    g.font = '10px sans-serif';
    g.textAlign = 'center';
    g.fillText('★', sx, sy);
  }
}
/** Dessine une caméra de surveillance */
export function drawCamera(g: CanvasRenderingContext2D, e: Enemy) {
  const [fx, fy] = iso(e.x, e.y);
  g.save();
  g.translate(fx, fy - 30);
  g.fillStyle = '#39414e';
  g.fillRect(-3, 0, 6, 10);
  g.fillStyle = e.off ? '#4a4f58' : '#d6dbe4';
  rr(g, -8, -6, 16, 9, 2);
  g.fill();
  const sd = Math.cos(vang(e.face)) - Math.sin(vang(e.face));
  g.fillStyle = e.off ? '#222' : '#101419';
  g.beginPath();
  g.arc(clamp(sd, -1, 1) * 6, -1.5, 3, 0, 7);
  g.fill();
  g.fillStyle = e.off ? '#555' : Math.floor(ST.S.t * 2) % 2 ? '#ff4d4d' : '#7a1f1f';
  g.beginPath();
  g.arc(-5, -4, 1.6, 0, 7);
  g.fill();
  g.restore();
}
/** Dessine une bulle de parole */
export function bubble(g: CanvasRenderingContext2D, x: number, y: number, text: string, col?: string) {
  g.save();
  g.font = '600 12px "Barlow Condensed",sans-serif';
  /* retour à la ligne : une réplique longue se lit sur plusieurs lignes, la bulle grandit vers le haut */
  const rows: string[] = [];
  let cur = '';
  for (const wd of text.split(' ')) {
    const nx = cur ? cur + ' ' + wd : wd;
    if (cur && g.measureText(nx).width > 150) {
      rows.push(cur);
      cur = wd;
    } else cur = nx;
  }
  rows.push(cur);
  const w = Math.max(...rows.map(r => g.measureText(r).width)) + 12,
    h = 6 + rows.length * 13;
  g.translate(x, y);
  g.fillStyle = 'rgba(255,255,255,.94)';
  rr(g, -w / 2, -h, w, h, 6);
  g.fill();
  g.beginPath();
  g.moveTo(-3, 0);
  g.lineTo(3, 0);
  g.lineTo(0, 5);
  g.closePath();
  g.fill();
  g.fillStyle = col || '#1a1d26';
  g.textAlign = 'center';
  rows.forEach((r, i) => g.fillText(r, 0, -h + 15 + i * 13 - 3));
  g.restore();
}
/** Dessine une barre de progression ou de détection */
export function drawBar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  v: number,
  col: string,
  bg?: string
) {
  g.fillStyle = bg || 'rgba(0,0,0,.55)';
  g.fillRect(x - w / 2, y, w, 4);
  g.fillStyle = col;
  g.fillRect(x - w / 2, y, w * v, 4);
}
