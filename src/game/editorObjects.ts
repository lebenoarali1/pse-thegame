/** Fichier : Éditeur de cartes : actions sur les objets (choisir, poser, déplacer, régler, supprimer, relier) */
import { E, beginEdit, hooks, remember, snap, touch } from './editorState';
import { plot } from './editorTools';
import {
  TYPE_BY,
  autoPartner,
  canLink,
  link,
  makeObject,
  objectById,
  objectsAt,
  typeOfChar,
  unlink,
  type PropValue
} from './mapObjects';
import type { MapObject } from './maps';

/** Ce qui est choisi : un objet réel, ou une case de porte ou de mobilier qui n'a pas encore d'objet */
export interface Sel {
  f: number;
  x: number;
  y: number;
  type: string;
  o?: MapObject;
  ch: string;
}
/** Choix courant d'après la case choisie */
export function currentSel(): Sel | null {
  const c = E.selCell;
  if (!c) return null;
  const [f, x, y] = c;
  if (f >= E.cur.floors.length || x >= E.cur.w || y >= E.cur.h) return null;
  const ch = E.cur.floors[f].rows[y][x],
    list = objectsAt(E.cur, f, x, y);
  if (list.length) {
    const o = list[E.selIdx % list.length];
    return { f, x, y, type: o.type, o, ch };
  }
  const ty = typeOfChar(ch);
  return ty === 'door' || ty === 'furniture' ? { f, x, y, type: ty, ch } : null;
}
/** Une modification d'objet en une étape d'annulation */
export function step(fn: () => boolean | void): boolean {
  beginEdit();
  const s = snap();
  if (fn() === false) return false;
  remember(s);
  touch();
  hooks.changed();
  hooks.redraw();
  return true;
}
/** Choisit l'objet de la case touchée (un nouveau toucher sur la même case passe au suivant) ; renvoie false s'il n'y a rien */
export function selectAt(x: number, y: number): boolean {
  const f = E.floor,
    list = objectsAt(E.cur, f, x, y),
    same = E.selCell && E.selCell[0] === f && E.selCell[1] === x && E.selCell[2] === y;
  const ty = typeOfChar(E.cur.floors[f].rows[y]?.[x] ?? ' ');
  const has = list.length > 0 || ty === 'door' || ty === 'furniture';
  if (!has) {
    E.selCell = null;
    E.selIdx = 0;
    hooks.changed();
    hooks.redraw();
    return false;
  }
  E.selIdx = same ? E.selIdx + 1 : 0;
  E.selCell = [f, x, y];
  hooks.changed();
  hooks.redraw();
  return true;
}
/** Pose l'objet de l'outil Poser sur une case ; si un objet de même genre y est déjà, on le choisit */
export function placeObject(x: number, y: number): MapObject | null {
  const t = E.putType;
  if (!t) return null;
  const f = E.floor,
    kind = t.props.kind;
  const ex = objectsAt(E.cur, f, x, y).find(
    o => o.type === t.type && (t.type !== 'poi' || o.props?.kind === kind)
  );
  if (ex) {
    E.selCell = [f, x, y];
    E.selIdx = objectsAt(E.cur, f, x, y).indexOf(ex);
    hooks.changed();
    hooks.redraw();
    return ex;
  }
  let made: MapObject | null = null;
  step(() => {
    made = makeObject(E.cur, t.type, f, x, y, t.props);
    E.cur.objects.push(made);
  });
  if (made) {
    E.selCell = [f, x, y];
    E.selIdx = objectsAt(E.cur, f, x, y).indexOf(made);
    hooks.changed();
  }
  return made;
}
/** Réglage d'une propriété de l'objet choisi */
export function setProp(key: string, value: PropValue): boolean {
  const s = currentSel();
  if (!s) return false;
  return step(() => {
    const sel = currentSel();
    if (!sel) return false;
    let o = sel.o;
    if (!o) {
      o = makeObject(E.cur, sel.type, sel.f, sel.x, sel.y);
      E.cur.objects.push(o);
    }
    o.props = { ...o.props, [key]: value };
  });
}
/** Orientation du mobilier choisi (undefined : aucune) */
export function setOrientation(r: number | undefined): boolean {
  return step(() => {
    const sel = currentSel();
    if (!sel) return false;
    let o = sel.o;
    if (!o) {
      o = makeObject(E.cur, sel.type, sel.f, sel.x, sel.y);
      E.cur.objects.push(o);
    }
    if (r === undefined) delete o.r;
    else o.r = r;
  });
}
/** Change le type de porte (le caractère de la case) */
export function setDoorKind(c: string): boolean {
  return step(() => {
    const sel = currentSel();
    if (!sel) return false;
    const rows = E.cur.floors[sel.f].rows;
    rows[sel.y] = rows[sel.y].slice(0, sel.x) + c + rows[sel.y].slice(sel.x + 1);
  });
}
/** Déplace un objet libre vers une case (sans étape d'annulation : le geste la crée) */
export function moveFree(o: MapObject, x: number, y: number) {
  o.x = x;
  o.y = y;
  if (E.selCell && E.selCell[0] === o.f) {
    E.selCell = [o.f, x, y];
    E.selIdx = Math.max(0, objectsAt(E.cur, o.f, x, y).indexOf(o));
  }
}
/** Supprime l'objet choisi : un objet libre disparaît, une case à objet redevient du sol */
export function deleteSel(): boolean {
  const sel = currentSel();
  if (!sel) return false;
  const ok = step(() => {
    const s = currentSel();
    if (!s) return false;
    if (s.o && TYPE_BY[s.o.type]?.pure) E.cur.objects = E.cur.objects.filter(o => o.id !== s.o!.id);
    else plot2(s.f, s.x, s.y);
  });
  if (ok) {
    E.selCell = null;
    E.selIdx = 0;
    hooks.changed();
  }
  return ok;
}
/** Remet une case de l'étage donné à « sol » */
function plot2(f: number, x: number, y: number) {
  const keep = E.floor;
  E.floor = f;
  plot(x, y, '.');
  E.floor = keep;
}
/** Relie l'objet choisi à un autre */
export function linkTo(targetId: string): boolean {
  const s = currentSel();
  if (!s?.o) return false;
  const a = s.o.id;
  return step(() => {
    const oa = objectById(E.cur, a),
      ob = objectById(E.cur, targetId);
    if (!oa || !ob || !canLink(oa, ob)) return false;
    return link(E.cur, oa, ob);
  });
}
/** Défait le lien de l'objet choisi */
export function unlinkSel(): boolean {
  const s = currentSel();
  if (!s?.o) return false;
  return step(() => {
    const o = currentSel()?.o;
    if (!o) return false;
    unlink(E.cur, o);
  });
}
/** Relie l'objet choisi à son partenaire le plus logique ; renvoie false s'il n'y en a pas */
export function autoLinkSel(): boolean {
  const s = currentSel();
  if (!s?.o) return false;
  const p = autoPartner(E.cur, s.o);
  return p ? linkTo(p.id) : false;
}
