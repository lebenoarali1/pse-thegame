/** Outils de dessin des cartes livrées (scripts/gen-maps.ts) : grille de caractères, pièces, mobilier, objets, PNJ */
import { blankMap, type MapDef, type MapNpc, type Zone } from '../src/game/maps';
import { autoPartner, link, makeObject, syncObjects, type PropValue } from '../src/game/mapObjects';
import { analyzeRoute, makeNpc } from '../src/game/mapNpcs';
import { checkAll } from '../src/game/mapCheck';

export interface RoomOpts {
  mat?: string;
  wall?: string;
  doors?: [number, number, string][];
}
export class Builder {
  m: MapDef;
  f = 0;
  constructor(id: string, name: string, w: number, h: number, nf: number, names: string[] = []) {
    this.m = blankMap(name, w, h, nf, false);
    this.m.id = id;
    this.m.updated = 0;
    names.forEach((n, i) => (this.m.floors[i].name = n));
    for (let f = 0; f < nf; f++) {
      this.f = f;
      this.fill(0, 0, w - 1, h - 1, ' ');
    }
    this.f = 0;
  }
  at(f: number) {
    this.f = f;
    return this;
  }
  get rows() {
    return this.m.floors[this.f].rows;
  }
  get(x: number, y: number) {
    return this.rows[y]?.[x] ?? ' ';
  }
  set(x: number, y: number, c: string) {
    if (x < 0 || y < 0 || x >= this.m.w || y >= this.m.h) return this;
    const r = this.rows[y];
    this.rows[y] = r.slice(0, x) + c + r.slice(x + 1);
    return this;
  }
  fill(x0: number, y0: number, x1: number, y1: number, c: string) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
    return this;
  }
  /** Contour d'un rectangle */
  box(x0: number, y0: number, x1: number, y1: number, c = '#') {
    for (let x = x0; x <= x1; x++) this.set(x, y0, c).set(x, y1, c);
    for (let y = y0; y <= y1; y++) this.set(x0, y, c).set(x1, y, c);
    return this;
  }
  hline(y: number, x0: number, x1: number, c: string) {
    return this.fill(x0, y, x1, y, c);
  }
  vline(x: number, y0: number, y1: number, c: string) {
    return this.fill(x, y0, x, y1, c);
  }
  zone(x0: number, y0: number, x1: number, y1: number, mat: string) {
    this.m.floors[this.f].zones.push([x0, y0, x1, y1, mat] as Zone);
    return this;
  }
  /** Pièce : contour (x0..x1, y0..y1 compris), matière du sol à l'intérieur, portes */
  room(x0: number, y0: number, x1: number, y1: number, o: RoomOpts = {}) {
    this.box(x0, y0, x1, y1, o.wall || '#');
    if (o.mat) this.zone(x0 + 1, y0 + 1, x1 - 1, y1 - 1, o.mat);
    for (const [x, y, c] of o.doors || []) this.set(x, y, c);
    return this;
  }
  /** Silhouette : les cases '.' voisines du vide (huit directions) deviennent des murs */
  autoWall() {
    const h = this.m.h,
      w = this.m.w,
      out: [number, number][] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (this.get(x, y) !== '.') continue;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) if (this.get(x + dx, y + dy) === ' ') out.push([x, y]);
      }
    for (const [x, y] of out) this.set(x, y, '#');
    return this;
  }
  /** Bureaux : une rangée ou un bloc de cases de mobilier */
  block(x0: number, y0: number, x1: number, y1: number, c = 'd') {
    return this.fill(x0, y0, x1, y1, c);
  }
  /** Objet libre */
  obj(type: string, x: number, y: number, props: Record<string, PropValue> = {}) {
    this.m.objects.push(makeObject(this.m, type, this.f, x, y, props));
    return this;
  }
  spawns(cells: [number, number][]) {
    const heroes = ['kevin', 'nadege', 'marc', 'jordan'];
    cells.slice(0, 4).forEach(([x, y], i) => this.obj('spawn', x, y, { hero: heroes[i], name: 'Départ' }));
    return this;
  }
  poi(kind: string, x: number, y: number, name = '') {
    return this.obj('poi', x, y, { kind, name });
  }
  /** Réglage de l'ordinateur posé sur la case (x, y) */
  pc(x: number, y: number, name: string, actions: string[]) {
    syncObjects(this.m);
    const o = this.m.objects.find(q => q.type === 'pc' && q.f === this.f && q.x === x && q.y === y);
    if (!o) throw new Error('pas d’ordinateur en ' + this.f + ',' + x + ',' + y);
    o.props = { ...o.props, name };
    for (const k of [
      'door',
      'notif',
      'cafe',
      'reu',
      'cam',
      'print',
      'eval',
      'copies',
      'disco',
      'lights',
      'dl'
    ])
      o.props['a_' + k] = actions.includes(k);
    return this;
  }
  /** Fichier à télécharger depuis l'ordinateur de la case (x, y) : objectif de mission (l'ordinateur doit déjà proposer « dl ») */
  download(x: number, y: number, file: string, req: boolean, hint: string) {
    const o = this.m.objects.find(q => q.type === 'pc' && q.f === this.f && q.x === x && q.y === y);
    if (!o) throw new Error('pas d’ordinateur en ' + this.f + ',' + x + ',' + y);
    o.props = { ...o.props, a_dl: true, file, req, hint };
    return this;
  }
  /** Objet à récupérer : nom, icône, obligatoire ou bonus, héros autorisé (vide = tous), indice */
  item(x: number, y: number, name: string, icon: string, req: boolean, who: string, hint: string) {
    return this.obj('item', x, y, { name, icon, req, who, hint });
  }
  /** Relie les escaliers deux à deux (le plus proche d'un autre étage) */
  linkStairs() {
    syncObjects(this.m);
    for (const o of this.m.objects.filter(q => q.type === 'stairs' && !q.props?.to)) {
      const p = autoPartner(this.m, o);
      if (p) link(this.m, o, p);
    }
    return this;
  }
  cam(x: number, y: number, angle: number, sweep = 40, range = 9) {
    return this.obj('camera', x, y, { angle, sweep, period: 10, fov: 60, range });
  }
}
export interface NpcOpts {
  kind: string;
  name: string;
  x: number;
  y: number;
  route?: [number, number, number?][];
  mode?: 'loop' | 'back' | 'once';
  face?: number;
  sweep?: number;
  period?: number;
  delay?: number;
  cafe?: boolean;
  smoke?: boolean;
  calm?: boolean;
  tech?: boolean;
  fov?: number;
  range?: number;
}
/** Ajoute un PNJ : départ au centre de la case, ronde point par point */
export function addNpc(b: Builder, o: NpcOpts): MapNpc {
  const n = makeNpc(b.m, o.kind, b.f, o.x, o.y);
  n.name = o.name;
  if (o.fov) n.fov = o.fov;
  if (o.range) n.range = o.range;
  if (o.route) {
    n.route = o.route.map(([x, y, wait]) => ({ x: x + 0.5, y: y + 0.5, wait: wait || 0 }));
    const mode = o.mode || 'loop';
    n.loop = mode !== 'once';
    if (mode === 'back') n.back = true;
  } else {
    n.face = o.face ?? 0;
    if (o.sweep) {
      n.sweep = o.sweep;
      n.period = o.period || 8;
    }
  }
  if (o.delay) n.delay = o.delay;
  if (o.cafe) n.cafe = true;
  if (o.smoke) n.smoke = true;
  if (o.calm) n.calm = true;
  if (o.tech) n.tech = true;
  b.m.npcs.push(n);
  return n;
}
/** Un PNJ ou une caméra voit-il un départ depuis son poste ou un point de sa ronde ? (portée et ligne de vue, sans compter le cône) */
export function seesStart(m: MapDef): string[] {
  const blocks = new Set('# cr1234 GMwaFu'.split('').filter(c => '# cr1234'.includes(c)));
  const clear = (f: number, x0: number, y0: number, x1: number, y1: number) => {
    const d = Math.hypot(x1 - x0, y1 - y0),
      n = Math.ceil(d / 0.25);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n;
      if (blocks.has(m.floors[f].rows[Math.floor(y)]?.[Math.floor(x)] ?? ' ')) return false;
    }
    return true;
  };
  const out: string[] = [];
  const spawns = m.objects.filter(o => o.type === 'spawn');
  const watchers: { name: string; f: number; pts: [number, number][]; range: number }[] = m.npcs.map(n => ({
    name: n.name,
    f: n.f,
    pts: [[n.x, n.y] as [number, number], ...n.route.map(p => [p.x, p.y] as [number, number])],
    range: n.range
  }));
  for (const c of m.objects.filter(o => o.type === 'camera'))
    watchers.push({
      name: 'caméra ' + c.x + ',' + c.y,
      f: c.f,
      pts: [[c.x + 0.5, c.y + 0.5]],
      range: Number(c.props?.range) || 8
    });
  for (const w of watchers)
    for (const sp of spawns)
      if (sp.f === w.f)
        for (const [x, y] of w.pts)
          if (
            Math.hypot(x - sp.x - 0.5, y - sp.y - 0.5) <= w.range + 1 &&
            clear(w.f, x, y, sp.x + 0.5, sp.y + 0.5)
          ) {
            out.push(
              w.name +
                ' voit le départ ' +
                sp.x +
                ',' +
                sp.y +
                ' depuis ' +
                Math.round(x) +
                ',' +
                Math.round(y)
            );
            break;
          }
  return out;
}
export function report(m: MapDef) {
  const r = checkAll(m);
  const bad = m.npcs.flatMap(n => {
    const a = analyzeRoute(m, n);
    return a.bad.length || a.badStart
      ? [n.name + ' : ' + a.bad.join(',') + (a.badStart ? ' départ' : '')]
      : [];
  });
  const sees = seesStart(m);
  if (sees.length) console.log('  ATTENTION', m.name, sees.join(' ; '));
  console.log(
    m.name,
    m.id,
    r.issues
      .map(i => (i.level === 'error' ? 'ERREUR ' : 'avert. ') + i.text + ' ' + i.at?.join(','))
      .join(' | ') || 'ok',
    bad.join(' ; ')
  );
  return r;
}
