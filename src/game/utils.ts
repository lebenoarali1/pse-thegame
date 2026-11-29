/** Fichier : Utilitaires : projection isométrique, bornes, interpolation, accès au DOM, constantes de la grille */
import { loadMap, type MapDef } from './maps';
/* utilitaires */
/** Élément du DOM par id (typé large : le HTML du jeu est statique). */
export type El = HTMLElement & HTMLInputElement & HTMLCanvasElement;
export const $ = (id: string): El => document.getElementById(id) as El;
/** Échappe un texte pour l'insérer dans du HTML (noms et textes venant d'une carte importée) */
export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Niveau « pot de départ » (étage 14) : la taille de la grille est fixée au chargement de la page (session), la démo garde 24 x 14 */
export const PARTY = (() => {
  try {
    return sessionStorage.getItem('plansocial.party') === '1';
  } catch {
    return false;
  }
})();
/** Carte de l'éditeur jouée (identifiant fixé au chargement de la page, comme le pot de départ) et son contenu */
const CUSTOM_ID = (() => {
  try {
    return sessionStorage.getItem('plansocial.custom') || '';
  } catch {
    return '';
  }
})();
export const CMAP: MapDef | null = CUSTOM_ID ? loadMap(CUSTOM_ID) : null;
/** Identifiant de la carte jouée, vide si la carte n'existe plus (la démo se charge alors) */
export const CUSTOM = CMAP ? CUSTOM_ID : '';
/** Nombre d'étages du niveau joué (3 pour la démo, 1 pour le pot de départ, 1 à 5 pour une carte de l'éditeur) */
export const NF = CMAP ? CMAP.floors.length : 3;
export const W = CMAP ? CMAP.w : PARTY ? 60 : 24,
  H = CMAP ? CMAP.h : PARTY ? 40 : 14,
  OFFY = 130;
/** Rotation de la vue par quarts de tour (0 à 3). Tout le dessin se fait en « coordonnées de vue » : la carte est tournée, puis projetée en isométrique */
export const ROT = { r: 0 };
/** Dimensions de la carte dans la vue (échangées pour un quart de tour) */
export const vdim = (): [number, number] => (ROT.r % 2 ? [H, W] : [W, H]);
/** Décalage horizontal du sol en cache selon la rotation */
export const offx = () => vdim()[1] * 32 + 70;
/** Coordonnées de la carte vers coordonnées de la vue */
export const wv = (x: number, y: number): [number, number] =>
  ROT.r === 0 ? [x, y] : ROT.r === 1 ? [H - y, x] : ROT.r === 2 ? [W - x, H - y] : [y, W - x];
/** Coordonnées de la vue vers coordonnées de la carte */
export const vw = (x: number, y: number): [number, number] =>
  ROT.r === 0 ? [x, y] : ROT.r === 1 ? [y, H - x] : ROT.r === 2 ? [W - x, H - y] : [W - y, x];
/** Case de la vue vers case de la carte */
export const wcell = (i: number, j: number): [number, number] =>
  ROT.r === 0 ? [i, j] : ROT.r === 1 ? [j, H - 1 - i] : ROT.r === 2 ? [W - 1 - i, H - 1 - j] : [W - 1 - j, i];
/** Angle de la carte vers angle de la vue */
export const vang = (a: number) => a + (ROT.r * Math.PI) / 2;
/** Projection isométrique d'un point de la vue */
export const isoV = (x: number, y: number, z = 0) => [(x - y) * 32, (x + y) * 16 - z];
/** Projection isométrique d'un point de la carte (tient compte de la rotation) */
export const iso = (x: number, y: number, z = 0) => {
  const [a, b] = wv(x, y);
  return isoV(a, b, z);
};
/** Profondeur d'affichage d'un point de la carte dans la vue */
export const vdepth = (x: number, y: number) => {
  const [a, b] = wv(x, y);
  return a + b;
};
export const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};
