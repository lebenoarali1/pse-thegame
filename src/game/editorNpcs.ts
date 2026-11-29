/** Fichier : Éditeur de cartes : actions sur les PNJ et leurs rondes (poser, choisir, déplacer, régler, tracer et corriger la ronde) */
import { E, hooks } from './editorState';
import { step } from './editorObjects';
import { freeName, kindOf, makeNpc, npcAt, setMode } from './mapNpcs';
import type { MapNpc } from './maps';

/** Nombre maximal de points d'une ronde */
export const ROUTE_MAX = 60;
/** Le PNJ choisi, s'il existe encore */
export const curNpc = (): MapNpc | undefined =>
  E.npcSel ? E.cur.npcs.find(n => n.id === E.npcSel) : undefined;
/** Choisit un PNJ (ou plus aucun) */
export function selectNpc(id: string | null) {
  E.npcSel = id;
  E.rpSel = -1;
  if (!id) E.npcRoute = false;
  E.preview = false;
  hooks.changed();
  hooks.redraw();
}
/** Pose un PNJ du type courant sur une case de l'étage affiché (ou choisit celui qui y est déjà) */
export function placeNpc(x: number, y: number): MapNpc | null {
  const ex = npcAt(E.cur, E.floor, x, y);
  if (ex) {
    selectNpc(ex.id);
    return ex;
  }
  let made: MapNpc | null = null;
  step(() => {
    made = makeNpc(E.cur, E.npcKind, E.floor, x, y);
    E.cur.npcs.push(made);
  });
  if (made) selectNpc((made as MapNpc).id);
  return made;
}
/** Modifie le PNJ choisi en une étape d'annulation */
export function patchNpc(fn: (n: MapNpc) => boolean | void): boolean {
  return step(() => {
    const n = curNpc();
    if (!n) return false;
    return fn(n);
  });
}
/** Change le type du PNJ choisi : vision et vitesse reprennent les valeurs du type */
export function setKind(key: string): boolean {
  return patchNpc(n => {
    const k = kindOf(key);
    n.kind = k.key;
    n.fov = k.fov;
    n.range = k.range;
    n.speed = k.speed;
  });
}
/** Mode de ronde du PNJ choisi */
export function setNpcMode(mode: string): boolean {
  return patchNpc(n => setMode(n, mode));
}
/** Nom du PNJ choisi (un nom vide est remplacé) */
export function setNpcName(v: string): boolean {
  return patchNpc(n => {
    n.name = v.trim().slice(0, 30) || freeName(E.cur);
  });
}
/** Règle un nombre du PNJ choisi (vision, portée, vitesse, délai, regard...) en le bornant */
export function setNpcNum(
  key: 'fov' | 'range' | 'speed' | 'delay' | 'face' | 'sweep' | 'period',
  v: number,
  a: number,
  b: number
) {
  const val = Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
  return patchNpc(n => {
    n[key] = key === 'speed' ? Math.round(val * 10) / 10 : Math.round(val);
  });
}
/** Active ou non une option du PNJ choisi (pause café, pause cigarette) */
export function setNpcFlag(key: 'cafe' | 'smoke' | 'calm' | 'tech', v: boolean) {
  return patchNpc(n => {
    if (v) n[key] = true;
    else delete n[key];
  });
}
/** Ajoute un point à la fin de la ronde du PNJ choisi (centre de la case) */
export function addPoint(x: number, y: number): boolean {
  const ok = patchNpc(n => {
    if (n.route.length >= ROUTE_MAX) return false;
    n.route.push({ x: x + 0.5, y: y + 0.5, wait: 0 });
  });
  if (ok) {
    E.rpSel = (curNpc()?.route.length ?? 0) - 1;
    hooks.changed();
  } else if ((curNpc()?.route.length ?? 0) >= ROUTE_MAX)
    hooks.msg('Ronde limitée à ' + ROUTE_MAX + ' points.');
  return ok;
}
/** Règle l'attente (secondes, par demi-seconde) d'un point de ronde */
export function setPointWait(i: number, w: number): boolean {
  const v = Math.max(0, Math.min(60, Math.round(w * 2) / 2));
  return patchNpc(n => {
    if (!n.route[i] || n.route[i].wait === v) return false;
    n.route[i].wait = v;
  });
}
/** Supprime un point de ronde */
export function deletePoint(i: number): boolean {
  const ok = patchNpc(n => {
    if (!n.route[i]) return false;
    n.route.splice(i, 1);
  });
  if (ok) {
    E.rpSel = -1;
    hooks.changed();
  }
  return ok;
}
/** Retire le dernier point de la ronde */
export function popPoint(): boolean {
  const n = curNpc();
  return !!n && n.route.length > 0 && deletePoint(n.route.length - 1);
}
/** Vide la ronde du PNJ choisi */
export function clearRoute(): boolean {
  const ok = patchNpc(n => {
    if (!n.route.length) return false;
    n.route = [];
  });
  if (ok) {
    E.rpSel = -1;
    hooks.changed();
  }
  return ok;
}
/** Insère un point après le point d'indice i, au milieu du tronçon qui le suit (ou juste à côté pour le dernier) */
export function splitAfter(i: number): boolean {
  const ok = patchNpc(n => {
    const a = n.route[i];
    if (!a || n.route.length >= ROUTE_MAX) return false;
    const b = n.route[i + 1] || n.route[0] || { x: a.x + 1, y: a.y };
    const mx = Math.min(E.cur.w - 0.5, Math.max(0.5, Math.floor((a.x + b.x) / 2) + 0.5)),
      my = Math.min(E.cur.h - 0.5, Math.max(0.5, Math.floor((a.y + b.y) / 2) + 0.5));
    n.route.splice(i + 1, 0, { x: mx, y: my, wait: 0 });
  });
  if (ok) {
    E.rpSel = i + 1;
    hooks.changed();
  }
  return ok;
}
/** Supprime le PNJ choisi */
export function deleteNpc(): boolean {
  const id = E.npcSel;
  if (!id) return false;
  const ok = step(() => {
    const n = E.cur.npcs.length;
    E.cur.npcs = E.cur.npcs.filter(x => x.id !== id);
    return E.cur.npcs.length < n;
  });
  if (ok) selectNpc(null);
  return ok;
}
/** Duplique le PNJ choisi sur la case voisine libre */
export function duplicateNpc(): boolean {
  const n = curNpc();
  if (!n) return false;
  let made: MapNpc | null = null;
  const ok = step(() => {
    const src = curNpc();
    if (!src) return false;
    made = JSON.parse(JSON.stringify(src)) as MapNpc;
    made.id = 'n' + Math.random().toString(36).slice(2, 7);
    made.name = freeName(E.cur);
    made.x = Math.min(E.cur.w - 0.5, src.x + 1);
    made.route = made.route.map(p => ({ ...p, x: Math.min(E.cur.w - 0.5, p.x + 1) }));
    E.cur.npcs.push(made);
  });
  if (ok && made) selectNpc((made as MapNpc).id);
  return ok;
}
