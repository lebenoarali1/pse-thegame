/** Fichier : Fenêtre commune des mini jeux (surimpression, pause du temps de jeu, accès clavier) */
import { ST } from '../store';

export const q = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** Crée (une seule fois) la surimpression d'un mini jeu */
export function mgBox(id: string, inner: string) {
  let ov = document.getElementById(id);
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'ov mg';
    ov.id = id;
    ov.innerHTML = '<div class="box">' + inner + '</div>';
    document.body.appendChild(ov);
  }
  return ov;
}
/** État de pause avant l'ouverture du mini jeu (restauré à la fermeture) */
let wasPaused = false;
/** Ouvre la surimpression et met le temps de jeu en pause */
export function mgShow(id: string) {
  q(id).classList.add('show');
  wasPaused = ST.paused;
  ST.paused = true;
}
/** Ferme la surimpression et rend le jeu dans l'état de pause d'avant */
export function mgHide(id: string) {
  q(id).classList.remove('show');
  ST.paused = wasPaused;
}
/** Trace un personnage simple vu de face (mini jeux) */
export function figure(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  look: { body: string; legs: string; skin: string; hair: string; tie?: string; cap?: string },
  pose: { dx?: number; lean?: number; hurt?: boolean; down?: number } = {}
) {
  g.save();
  g.translate(x + (pose.dx || 0), y);
  g.rotate((pose.lean || 0) + (pose.down || 0) * 1.45);
  g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(0, 2, 22, 6, 0, 0, 7);
  g.fill();
  g.fillStyle = look.legs;
  g.fillRect(-10, -26, 8, 26);
  g.fillRect(2, -26, 8, 26);
  g.fillStyle = look.body;
  g.beginPath();
  g.roundRect(-15, -66, 30, 44, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.13)';
  g.fillRect(-15, -66, 7, 44);
  if (look.tie) {
    g.fillStyle = look.tie;
    g.beginPath();
    g.moveTo(-3, -64);
    g.lineTo(3, -64);
    g.lineTo(5, -42);
    g.lineTo(0, -37);
    g.lineTo(-5, -42);
    g.fill();
  }
  g.fillStyle = look.skin;
  g.beginPath();
  g.arc(0, -78, 13, 0, 7);
  g.fill();
  g.fillStyle = look.hair;
  g.beginPath();
  g.arc(0, -82, 13, Math.PI, 0);
  g.fill();
  if (look.cap) {
    g.fillStyle = look.cap;
    g.fillRect(-14, -88, 28, 6);
    g.fillRect(-14, -84, 22, 3);
  }
  g.fillStyle = '#1a1a1a';
  if (pose.hurt || pose.down) {
    g.fillRect(-7, -79, 5, 1.6);
    g.fillRect(2, -79, 5, 1.6);
  } else {
    g.fillRect(-6, -80, 3, 4);
    g.fillRect(3, -80, 3, 4);
  }
  g.restore();
}
