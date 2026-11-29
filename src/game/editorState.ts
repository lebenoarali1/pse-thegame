/** Fichier : Éditeur de cartes : état partagé (carte ouverte, outil, caméra, sélection), annuler et rétablir, enregistrement automatique */
import {
  blankMap,
  cloneMap,
  newMapId,
  saveMap,
  type MapFloor,
  type MapNpc,
  type MapObject,
  type Zone
} from './maps';

/** Instantané de ce qui s'édite : taille, étages (lignes partagées entre instantanés), objets et PNJ */
export interface Snap {
  w: number;
  h: number;
  floors: MapFloor[];
  objects: MapObject[];
  npcs: MapNpc[];
}
/** Passerelles vers l'interface (renseignées par editor.ts) : évite les dépendances circulaires */
export const hooks = {
  redraw: () => {},
  msg: (_t: string) => {},
  /** La carte ouverte a changé de contenu ou de structure (étages, taille, nom) */
  changed: () => {},
  /** Un modèle livré vient d'être copié pour être modifié */
  detached: () => {}
};
/** Outils : main, crayon, ligne, rectangle, rectangle plein, matière, remplir, pipette, sélection, coller (d'autres s'ajoutent avec les jalons) */
export type Tool = string;
export const E = {
  cur: blankMap('Nouvelle carte', 24, 14, 1),
  floor: 0,
  tool: 'pencil' as Tool,
  tile: '#',
  /** Matière de sol posée par l'outil Matière */
  mat: 'carpet',
  /** Caméra : case située en haut à gauche de l'écran et nombre de pixels par case */
  view: { x: 0, y: 0, z: 20 },
  selA: null as [number, number] | null,
  selB: null as [number, number] | null,
  clip: [] as string[][],
  hover: null as [number, number] | null,
  undo: [] as Snap[],
  redo: [] as Snap[],
  saveT: 0 as number | ReturnType<typeof setTimeout>,
  saveOk: true
};

/** Copie légère de l'état éditable */
export function snap(): Snap {
  const c = E.cur;
  return {
    w: c.w,
    h: c.h,
    floors: c.floors.map(f => ({
      name: f.name,
      rows: f.rows.slice(),
      zones: f.zones.map(z => [...z] as Zone)
    })),
    objects: c.objects.map(o => ({ ...o, props: o.props ? { ...o.props } : undefined })),
    npcs: JSON.parse(JSON.stringify(c.npcs)) as MapNpc[]
  };
}
/** Revient à un instantané */
export function restore(s: Snap) {
  E.cur.w = s.w;
  E.cur.h = s.h;
  E.cur.floors = s.floors;
  E.cur.objects = s.objects;
  E.cur.npcs = s.npcs;
  E.floor = Math.min(E.floor, s.floors.length - 1);
  E.selA = E.selB = null;
  touch();
  hooks.changed();
  hooks.redraw();
}
/** Nombre d'étapes d'annulation conservées (les lignes de cases sont partagées entre étapes : peu de mémoire) */
export const UNDO_MAX = 1000;
/** Mémorise l'état avant une modification (annuler sans limite pratique : 1000 pas) */
export function remember(s: Snap = snap()) {
  E.undo.push(s);
  if (E.undo.length > UNDO_MAX) E.undo.shift();
  E.redo = [];
}
/** Annule la dernière modification */
export function undoStep() {
  const s = E.undo.pop();
  if (!s) return false;
  E.redo.push(snap());
  restore(s);
  return true;
}
/** Rétablit la modification annulée */
export function redoStep() {
  const s = E.redo.pop();
  if (!s) return false;
  E.undo.push(snap());
  restore(s);
  return true;
}
/** Avant toute modification : un modèle livré est copié pour que l'original reste intact ; renvoie true si la copie vient d'être faite */
export function beginEdit(): boolean {
  if (!E.cur.builtin) return false;
  const c = cloneMap(E.cur);
  c.id = newMapId();
  c.name = 'Copie de ' + c.name;
  c.builtin = false;
  E.cur = c;
  saveMap(c);
  hooks.detached();
  hooks.changed();
  return true;
}
/** Enregistre la carte dans la bibliothèque, un instant après la dernière modification */
export function touch() {
  if (E.cur.builtin) return;
  if (E.saveT) clearTimeout(E.saveT);
  E.saveT = setTimeout(flush, 500);
}
/** Enregistre tout de suite si une sauvegarde est en attente */
export function flush() {
  if (!E.saveT) return;
  clearTimeout(E.saveT);
  E.saveT = 0;
  E.saveOk = saveMap(E.cur);
  if (!E.saveOk)
    hooks.msg('Enregistrement impossible : stockage plein. Exportez la carte pour ne rien perdre.');
}
