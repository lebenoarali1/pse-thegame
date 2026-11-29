/** Fichier : Éditeur de cartes : bibliothèque (nouvelle carte, ouvrir, dupliquer, supprimer), taille, étages, palette, import et export, commit GitHub */
import { $ } from './utils';
import { E, beginEdit, flush, hooks, redoStep, remember, snap, touch, undoStep } from './editorState';
import {
  FLOOR_BASE,
  MAT_COL,
  fitView,
  redraw,
  resizeCv,
  selAction,
  selectEverything,
  transformStep,
  zoomAt
} from './editorView';
import { buildIso } from './editorIso';
import { selRect } from './editorTools';
import {
  FLOORS_MAX,
  MAP_MAX,
  MAP_MIN,
  MATERIALS,
  TILES,
  addFloor,
  blankMap,
  cloneMap,
  deleteMap,
  hasWalledBorder,
  lastMapId,
  listMaps,
  loadMap,
  mapFromJson,
  mapToJson,
  moveFloor,
  newMapId,
  removeFloor,
  resizeMap,
  saveMap,
  setLastMap,
  type Anchor,
  type MapDef
} from './maps';
import { templates } from './mapTemplates';
import { DEMO_ZONES } from './levelData';
import { localLevels } from './levels';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const btn = (text: string, fn: () => void, id = '', cls = 'edb') => {
  const b = el('button', cls, text);
  if (id) b.id = id;
  b.onclick = fn;
  return b;
};
const msg = (t: string) => {
  $('edMsg').textContent = t;
};
const input = (type: string, value: string | number, id: string, min?: number, max?: number) => {
  const i = el('input');
  i.type = type;
  i.value = String(value);
  i.id = id;
  if (min !== undefined) i.min = String(min);
  if (max !== undefined) i.max = String(max);
  return i;
};
const labelled = (text: string, ctl: HTMLElement) => {
  const l = el('label', '', text);
  l.append(ctl);
  return l;
};
/** Date relative lisible */
function ago(t: number) {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return 'il y a ' + m + ' min';
  const h = Math.round(m / 60);
  return h < 24 ? 'il y a ' + h + ' h' : 'le ' + new Date(t).toLocaleDateString('fr-FR');
}
const meta = (w: number, h: number, n: number) => w + ' × ' + h + ' · ' + n + ' étage' + (n > 1 ? 's' : '');

/* Panneaux plein écran (bibliothèque, taille, étages, import et export) */
function panel(title: string, build: (body: HTMLElement) => void) {
  const p = $('edPanel');
  p.innerHTML = '';
  const head = el('div', 'edph'),
    body = el('div', 'edpb');
  head.append(el('b', '', title), btn('✕ Fermer', closePanel, 'edPanelClose'));
  p.append(head, body);
  build(body);
  p.classList.add('show');
}
function closePanel() {
  $('edPanel').classList.remove('show');
  resizeCv();
}

/** Applique une transformation de structure (taille, étages) en gardant l'annulation */
function mutate(fn: (m: MapDef) => MapDef | null, ok: string): boolean {
  beginEdit();
  const s = snap(),
    r = fn(E.cur);
  if (!r) return false;
  E.cur = r;
  E.floor = Math.min(E.floor, E.cur.floors.length - 1);
  remember(s);
  touch();
  hooks.changed();
  redraw();
  msg(ok);
  return true;
}

/* Barre d'état, étages, palette */
let floorsKey = '',
  palKey = '',
  actKey = '';
/** Met à jour les textes et les boutons d'après l'état (appelé très souvent : ne reconstruit que si nécessaire) */
function refresh() {
  const m = E.cur;
  $('edInfo').textContent =
    meta(m.w, m.h, m.floors.length) + ' · zoom ' + Math.round((E.view.z / 20) * 100) + ' %';
  const h = E.hover;
  $('edPos').textContent = h && h[0] >= 0 && h[1] >= 0 && h[0] < m.w && h[1] < m.h ? h[0] + ', ' + h[1] : '';
  ($('edUndo') as HTMLButtonElement).disabled = !E.undo.length;
  ($('edRedo') as HTMLButtonElement).disabled = !E.redo.length;
  const nm = $('edName') as HTMLInputElement;
  if (document.activeElement !== nm && nm.value !== m.name) nm.value = m.name;
  nm.readOnly = false;
  const bn = $('edBanner');
  bn.classList.toggle('show', !!m.builtin);
  bn.textContent = m.builtin ? 'Modèle livré : toute modification crée votre copie.' : '';
  const fk = m.floors.map(f => f.name).join('|') + '#' + E.floor;
  if (fk !== floorsKey) {
    floorsKey = fk;
    buildFloors();
  }
  const pk = E.tool + '|' + E.tile;
  if (pk !== palKey) {
    palKey = pk;
    buildPal();
  }
  const sr = selRect(),
    ak =
      E.tool +
      '|' +
      (sr ? sr.join(',') : '') +
      '|' +
      E.clip.length +
      'x' +
      (E.clip[0]?.length || 0) +
      '|' +
      E.mat;
  if (ak !== actKey) {
    actKey = ak;
    buildAct();
  }
}
function buildFloors() {
  const box = $('edFloors');
  box.innerHTML = '';
  E.cur.floors.forEach((f, i) => {
    const b = btn(
      f.name,
      () => {
        E.floor = i;
        E.selA = E.selB = null;
        refresh();
        redraw();
      },
      'edFloor' + i,
      'edf' + (i === E.floor ? ' on' : '')
    );
    box.append(b);
  });
  box.append(btn('🏢 Étages', showFloors, 'edFloorsBtn', 'edf'));
}
/** Outils qui posent le type de case choisi dans la palette */
const DRAWS = ['pencil', 'fill', 'line', 'rect', 'rectf'];
const TOOLS: [string, string, string][] = [
  ['hand', '✋', 'Déplacer'],
  ['pencil', '✏️', 'Crayon'],
  ['line', '╱', 'Ligne'],
  ['rect', '▭', 'Rectangle'],
  ['rectf', '▮', 'Rect. plein'],
  ['fill', '🪣', 'Remplir'],
  ['zone', '🎨', 'Matière'],
  ['pick', '💧', 'Pipette'],
  ['sel', '⬚', 'Sélection'],
  ['paste', '📋', 'Coller']
];
function buildPal() {
  const box = $('edPal'),
    dock = $('edDock'),
    st = dock.scrollTop;
  box.innerHTML = '';
  for (const [t, ic, n] of TOOLS) {
    const b = el('button', 'edt tool' + (E.tool === t ? ' on' : ''), ic + ' ' + n);
    b.dataset.tool = t;
    b.onclick = () => {
      E.tool = t;
      if (t === 'paste' && !E.clip.length) msg('Rien à coller : sélectionnez, puis copiez d’abord.');
      refresh();
      redraw();
    };
    box.append(b);
  }
  let grp = '';
  for (const t of TILES) {
    if (t.group !== grp) {
      grp = t.group;
      box.append(el('h4', '', grp));
    }
    const b = el('button', 'edt' + (E.tile === t.c && DRAWS.includes(E.tool) ? ' on' : ''));
    b.dataset.tile = t.c;
    b.title = t.n;
    const sw = el('i', '', t.g);
    sw.style.background = t.col;
    b.append(sw, document.createTextNode(t.n));
    b.onclick = () => {
      E.tile = t.c;
      if (!DRAWS.includes(E.tool)) E.tool = 'pencil';
      refresh();
    };
    box.append(b);
  }
  dock.scrollTop = st;
}
/** Barre d'actions de la sélection (copier, couper, effacer) : un nombre de cases exact et un pluriel juste */
function buildAct() {
  const act = $('edAct'),
    s = selRect();
  act.innerHTML = '';
  const on = E.tool === 'sel' || (E.tool === 'paste' && E.clip.length > 0) || E.tool === 'zone';
  act.classList.toggle('show', on);
  if (!on) return;
  const tr = (op: 'flipH' | 'flipV' | 'rot', t: string, id: string, hint: string) => {
    const b = btn(
      t,
      () => {
        const k = transformStep(op);
        msg(k ? hint : 'Rien à transformer : sélectionnez d’abord une zone.');
        refresh();
      },
      id
    );
    b.title = hint;
    return b;
  };
  if (E.tool === 'zone') {
    const sw = el('i', 'edsw'),
      cols = MAT_NAME[E.mat] || E.mat;
    sw.style.background = (MAT_COL[E.mat] || FLOOR_BASE)[0];
    const b = btn(cols, showMaterials, 'edMatBtn');
    b.prepend(sw);
    act.append(b, el('span', 'edhint', 'Glissez un rectangle'));
    return;
  }
  if (E.tool === 'paste') {
    act.append(
      el('span', 'edhint', E.clip[0].length + ' × ' + E.clip.length + ' : '),
      tr('flipH', '⇆', 'edClipFlipH', 'Miroir gauche droite'),
      tr('flipV', '⇅', 'edClipFlipV', 'Miroir haut bas'),
      tr('rot', '↻', 'edClipRot', 'Quart de tour')
    );
    return;
  }
  act.append(btn('Tout', selectEverything, 'edSelAll'));
  if (!s) {
    act.append(el('span', 'edhint', 'Glissez pour sélectionner'));
    return;
  }
  const n = (s[2] - s[0] + 1) * (s[3] - s[1] + 1);
  act.append(
    el('span', 'edhint', n + (n > 1 ? ' cases' : ' case') + ' : '),
    btn(
      'Copier',
      () => {
        const k = selAction('copy');
        E.tool = 'paste';
        msg(k + (k > 1 ? ' cases copiées' : ' case copiée') + ' : touchez où coller.');
        refresh();
      },
      'edCopy'
    ),
    btn(
      'Couper',
      () => {
        const k = selAction('cut');
        E.tool = 'paste';
        msg(k + (k > 1 ? ' cases coupées' : ' case coupée') + ' : touchez où coller.');
        refresh();
      },
      'edCut'
    ),
    btn(
      'Effacer',
      () => {
        const k = selAction('clear');
        msg(k + (k > 1 ? ' cases effacées.' : ' case effacée.'));
        refresh();
      },
      'edClear'
    ),
    tr('flipH', '⇆', 'edFlipH', 'Miroir gauche droite'),
    tr('flipV', '⇅', 'edFlipV', 'Miroir haut bas'),
    tr('rot', '↻', 'edRot', 'Quart de tour')
  );
}
/** Libellé des matières de sol */
const MAT_NAME: Record<string, string> = Object.fromEntries(MATERIALS);
/** Panneau des matières de sol : choix de la matière posée par l'outil, liste des zones de l'étage (ordre, suppression) */
function showMaterials() {
  const build = () =>
    panel('Matières de sol', b => {
      b.append(el('h3', '', 'Matière à poser'));
      const g = el('div', 'edrow');
      for (const [k, n] of MATERIALS) {
        const c = btn(
          n,
          () => {
            E.mat = k;
            refresh();
            build();
          },
          'edMat-' + k,
          'edb' + (E.mat === k ? ' on' : '')
        );
        const sw = el('i', 'edsw');
        sw.style.background = (MAT_COL[k] || FLOOR_BASE)[0];
        c.prepend(sw);
        g.append(c);
      }
      b.append(g, el('h3', '', 'Zones de ' + E.cur.floors[E.floor].name));
      const zs = E.cur.floors[E.floor].zones;
      if (!zs.length)
        b.append(
          el(
            'p',
            'edhint',
            'Aucune zone : le sol prend la couleur de base. Glissez un rectangle avec l’outil Matière.'
          )
        );
      [...zs.keys()].reverse().forEach(i => {
        const z = zs[i],
          r = el('div', 'edrow'),
          sw = el('i', 'edsw');
        sw.style.background = (MAT_COL[z[4]] || FLOOR_BASE)[0];
        const t = el('span', 'edhint', MAT_NAME[z[4]] || z[4]);
        t.prepend(sw);
        t.append(document.createTextNode(' · ' + z[0] + ', ' + z[1] + ' à ' + z[2] + ', ' + z[3]));
        t.style.flex = '1';
        const edit = (fn: () => void, ok: string) => {
          beginEdit();
          const s = snap();
          fn();
          remember(s);
          touch();
          hooks.changed();
          redraw();
          msg(ok);
          build();
        };
        r.append(
          t,
          btn(
            '▲',
            () =>
              i < zs.length - 1 &&
              edit(() => ([zs[i], zs[i + 1]] = [zs[i + 1], zs[i]]), 'Zone passée au dessus'),
            'edZoneUp' + i
          ),
          btn(
            '▼',
            () => i > 0 && edit(() => ([zs[i], zs[i - 1]] = [zs[i - 1], zs[i]]), 'Zone passée en dessous'),
            'edZoneDown' + i
          ),
          btn('🗑', () => edit(() => void zs.splice(i, 1), 'Zone supprimée'), 'edZoneDel' + i, 'edb danger')
        );
        b.append(r);
      });
      if (zs.length) b.append(el('p', 'edhint', 'La zone la plus haute de la liste recouvre les autres.'));
    });
  build();
}
/** Aperçu isométrique de l'étage affiché */
function showIso() {
  panel('Aperçu isométrique', b => {
    buildIso(b);
    b.append(el('p', 'edhint', 'Glisser : déplacer. Pincer ou molette : zoom. ↺ ↻ : tourner la vue.'));
  });
}

/* Ouverture d'une carte */
function openMap(m: MapDef) {
  flush();
  E.cur = m;
  E.floor = 0;
  E.undo = [];
  E.redo = [];
  E.selA = E.selB = null;
  floorsKey = palKey = actKey = '';
  if (!m.builtin) setLastMap(m.id);
  else setLastMap('');
  resizeCv();
  fitView();
  refresh();
  msg('');
}
/** Carte à ouvrir au démarrage : la dernière, sinon la plus récente, sinon la démo */
function startMap(): MapDef {
  const id = lastMapId(),
    own = id ? loadMap(id) : null;
  if (own) return own;
  const l = listMaps()[0],
    m = l ? loadMap(l.id) : null;
  return m || templates()[0];
}
/** Les niveaux créés avec l'ancien éditeur deviennent des cartes de la bibliothèque (une seule fois) */
function migrateOld() {
  try {
    if (localStorage.getItem('plansocial.maps.mig')) return;
    localStorage.setItem('plansocial.maps.mig', '1');
  } catch {
    return;
  }
  for (const l of localLevels()) {
    const m: MapDef = {
      v: 2,
      id: newMapId(),
      name: l.name,
      w: 24,
      h: 14,
      floors: l.floors.map((rows, f) => ({
        name: f === 0 ? 'RDC' : 'R+' + f,
        rows: rows.slice(),
        zones: DEMO_ZONES[f].map(z => [...z])
      })),
      objects: l.switches.map((s, f) => ({
        id: 'sw-' + f,
        type: 'switch',
        f,
        x: Math.floor(s.x),
        y: Math.floor(s.y)
      })),
      npcs: [],
      updated: Date.now()
    };
    saveMap(m);
  }
}

/* Bibliothèque */
function showLibrary() {
  panel('Cartes', b => {
    const top = el('div', 'edrow');
    top.append(
      btn('➕ Nouvelle carte', showNew, 'edNewBtn'),
      btn('📥 Importer', () => showIo(), 'edImportBtn')
    );
    b.append(top, el('h3', '', 'Mes cartes'));
    const mine = listMaps();
    if (!mine.length)
      b.append(
        el('p', 'edhint', 'Aucune carte enregistrée : créez-en une, importez-en une ou copiez un modèle.')
      );
    for (const i of mine) {
      const r = el('div', 'edmap' + (i.id === E.cur.id ? ' cur' : ''));
      const o = btn(
        '',
        () => {
          const m = loadMap(i.id);
          if (m) {
            openMap(m);
            closePanel();
          }
        },
        'edOpen-' + i.id
      );
      o.dataset.id = i.id;
      o.append(document.createTextNode(i.name));
      const sm = el('small', '', meta(i.w, i.h, i.n) + ' · ' + ago(i.u));
      o.append(sm);
      r.append(
        o,
        btn('⧉', () => duplicate(loadMap(i.id)), '', 'edb')
      );
      b.append(r);
    }
    b.append(el('h3', '', 'Modèles livrés (lecture seule)'));
    for (const t of templates()) {
      const r = el('div', 'edmap' + (t.id === E.cur.id ? ' cur' : ''));
      const o = btn(
        '',
        () => {
          openMap(t);
          closePanel();
        },
        'edOpen-' + t.id
      );
      o.dataset.id = t.id;
      o.append(document.createTextNode(t.name), el('small', '', meta(t.w, t.h, t.floors.length)));
      r.append(
        o,
        btn('⧉ Copie', () => duplicate(t), '', 'edb')
      );
      b.append(r);
    }
  });
}
/** Copie une carte (la bibliothèque la garde) et l'ouvre */
function duplicate(m: MapDef | null) {
  if (!m) return;
  const c = cloneMap(m);
  c.id = newMapId();
  c.name = (m.builtin ? '' : 'Copie de ') + m.name;
  if (m.builtin) c.name = m.name + ' (copie)';
  c.builtin = false;
  c.updated = Date.now();
  if (!saveMap(c)) msg('Enregistrement impossible : stockage plein.');
  openMap(c);
  closePanel();
  msg('Copie créée : ' + c.name);
}
/** Formulaire de nouvelle carte */
function showNew() {
  panel('Nouvelle carte', b => {
    const name = input('text', 'Nouvelle carte', 'edNewName'),
      w = input('number', 40, 'edNewW', MAP_MIN, MAP_MAX),
      h = input('number', 30, 'edNewH', MAP_MIN, MAP_MAX),
      nf = input('number', 1, 'edNewF', 1, FLOORS_MAX),
      walls = input('checkbox', '', 'edNewWalls');
    name.maxLength = 40;
    walls.checked = true;
    b.append(labelled('Nom', name));
    const pr = el('div', 'edrow');
    for (const [n, a, c] of [
      ['Petite 24 × 14', 24, 14],
      ['Moyenne 40 × 30', 40, 30],
      ['Grande 60 × 40', 60, 40],
      ['Maximale 100 × 100', 100, 100]
    ] as [string, number, number][])
      pr.append(
        btn(
          n,
          () => {
            w.value = String(a);
            h.value = String(c);
          },
          '',
          'edb'
        )
      );
    b.append(el('h3', '', 'Taille'), pr);
    const dims = el('div', 'edrow');
    dims.append(
      labelled('Largeur (cases)', w),
      labelled('Hauteur (cases)', h),
      labelled('Étages (1 à ' + FLOORS_MAX + ')', nf)
    );
    b.append(dims);
    const wl = el('label', '', '');
    wl.style.flexDirection = 'row';
    wl.style.alignItems = 'center';
    wl.append(walls, document.createTextNode(' Murs sur le pourtour'));
    b.append(wl);
    b.append(
      btn(
        'Créer la carte',
        () => {
          const m = blankMap(
            name.value,
            Number(w.value) || 40,
            Number(h.value) || 30,
            Number(nf.value) || 1,
            walls.checked
          );
          if (!saveMap(m)) msg('Enregistrement impossible : stockage plein.');
          openMap(m);
          closePanel();
          msg('Carte créée : ' + m.name + ' (' + meta(m.w, m.h, m.floors.length) + ')');
        },
        'edCreate',
        'edb edwide'
      )
    );
    b.lastElementChild!.classList.add('on');
  });
}

/* Taille de la carte */
function showSize() {
  panel('Taille de la carte', b => {
    const w = input('number', E.cur.w, 'edSizeW', MAP_MIN, MAP_MAX),
      h = input('number', E.cur.h, 'edSizeH', MAP_MIN, MAP_MAX),
      rewall = input('checkbox', '', 'edSizeWalls'),
      note = el('p', 'edhint');
    rewall.checked = E.cur.floors.every(f => hasWalledBorder(f));
    let anchor: Anchor = 'nw';
    const grid = el('div', 'edanc'),
      cells: Anchor[] = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'],
      arrows = ['↖', '↑', '↗', '←', '●', '→', '↙', '↓', '↘'];
    const upd = () => {
      const nw = Math.max(MAP_MIN, Math.min(MAP_MAX, Number(w.value) || E.cur.w)),
        nh = Math.max(MAP_MIN, Math.min(MAP_MAX, Number(h.value) || E.cur.h)),
        r = resizeMap(E.cur, nw, nh, anchor, rewall.checked);
      note.textContent =
        E.cur.w +
        ' × ' +
        E.cur.h +
        ' devient ' +
        nw +
        ' × ' +
        nh +
        (r.dropped ? ' : ' + r.dropped + ' objet(s) ou PNJ sortiront de la carte' : '');
      grid.querySelectorAll('button').forEach((x, i) => x.classList.toggle('on', cells[i] === anchor));
    };
    cells.forEach((a, i) =>
      grid.append(
        btn(
          arrows[i],
          () => {
            anchor = a;
            upd();
          },
          'edAnc-' + a
        )
      )
    );
    w.oninput = h.oninput = rewall.onchange = upd;
    const dims = el('div', 'edrow');
    dims.append(labelled('Largeur (cases)', w), labelled('Hauteur (cases)', h));
    const wl = el('label', '', '');
    wl.style.flexDirection = 'row';
    wl.style.alignItems = 'center';
    wl.append(rewall, document.createTextNode(' Refaire les murs du pourtour'));
    b.append(dims, el('h3', '', 'Le contenu reste collé à'), grid, wl, note);
    b.append(
      btn(
        'Appliquer',
        () => {
          const nw = Number(w.value) || E.cur.w,
            nh = Number(h.value) || E.cur.h;
          const ok = mutate(
            m => resizeMap(m, nw, nh, anchor, rewall.checked).map,
            'Taille : ' + meta(nw, nh, E.cur.floors.length)
          );
          if (ok) {
            closePanel();
            fitView();
          }
        },
        'edSizeApply',
        'edb edwide'
      )
    );
    upd();
  });
}

/* Étages */
function showFloors() {
  const build = () =>
    panel('Étages', b => {
      E.cur.floors.forEach((f, i) => {
        const r = el('div', 'edrow'),
          n = input('text', f.name, 'edFlName' + i);
        n.maxLength = 30;
        n.onchange = () => {
          beginEdit();
          const s = snap();
          E.cur.floors[i].name = n.value.trim() || f.name;
          remember(s);
          touch();
          hooks.changed();
        };
        r.append(
          labelled('Étage ' + (i + 1), n),
          btn('▲', () => mutate(m => moveFloor(m, i, -1), 'Étage monté') && build(), 'edFlUp' + i),
          btn('▼', () => mutate(m => moveFloor(m, i, 1), 'Étage descendu') && build(), 'edFlDown' + i),
          btn('⧉', () => mutate(m => addFloor(m, i), 'Étage dupliqué') && build(), 'edFlDup' + i),
          btn(
            '🗑',
            () => mutate(m => removeFloor(m, i), 'Étage supprimé') && build(),
            'edFlDel' + i,
            'edb danger'
          )
        );
        b.append(r);
      });
      b.append(
        el(
          'p',
          'edhint',
          E.cur.floors.length + ' / ' + FLOORS_MAX + ' étages. Le dernier étage ne peut pas être supprimé.'
        ),
        btn(
          '➕ Étage vierge',
          () => mutate(m => addFloor(m), 'Étage ajouté') && build(),
          'edFlAdd',
          'edb edwide'
        ),
        btn(
          '⧉ Copie de l’étage affiché',
          () => mutate(m => addFloor(m, E.floor), 'Étage dupliqué') && build(),
          'edFlAddCopy',
          'edb edwide'
        )
      );
    });
  build();
}

/* Import et export */
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30) || 'carte';
function showIo() {
  panel('Importer et exporter', b => {
    const out = el('textarea');
    out.id = 'edJson';
    out.readOnly = true;
    out.value = mapToJson(E.cur);
    b.append(
      el('h3', '', 'Exporter cette carte'),
      out,
      btn(
        'Copier le JSON',
        async () => {
          try {
            await navigator.clipboard.writeText(out.value);
            msg('JSON copié dans le presse-papiers.');
          } catch {
            msg('Copie impossible : sélectionnez le texte et copiez-le.');
          }
        },
        'edExpCopy',
        'edb edwide'
      ),
      btn(
        'Télécharger le fichier .json',
        () => {
          const a = el('a');
          a.href = URL.createObjectURL(new Blob([out.value], { type: 'application/json' }));
          a.download = slug(E.cur.name) + '.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        },
        'edExpFile',
        'edb edwide'
      )
    );
    const inp = el('textarea');
    inp.id = 'edImpText';
    inp.placeholder = 'Collez ici le JSON d’une carte';
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.id = 'edImpFile';
    const imp = (text: string) => {
      const r = mapFromJson(text);
      if (typeof r === 'string') {
        msg(r);
        return;
      }
      r.id = newMapId();
      r.builtin = false;
      if (!saveMap(r)) msg('Enregistrement impossible : stockage plein.');
      openMap(r);
      closePanel();
      msg('Carte importée : ' + r.name);
    };
    file.onchange = async () => {
      const f = file.files && file.files[0];
      if (f) imp(await f.text());
    };
    b.append(
      el('h3', '', 'Importer une carte'),
      inp,
      btn('Importer ce texte', () => imp(inp.value), 'edImpGo', 'edb edwide'),
      labelled('… ou un fichier .json', file),
      el('h3', '', 'Dépôt GitHub')
    );
    const tok = input('password', localStorage.getItem('plansocial.ghtoken') || '', 'edTok');
    tok.placeholder = 'Jeton GitHub (écriture sur le dépôt)';
    tok.autocomplete = 'off';
    b.append(
      tok,
      el(
        'p',
        'edhint',
        'Enregistre la carte dans src/maps du dépôt : elle sera livrée avec le jeu comme modèle.'
      ),
      btn(
        'Commit sur GitHub',
        async () => {
          const t = tok.value.trim();
          if (!t) {
            msg('Saisissez un jeton GitHub avec le droit d’écrire sur le dépôt.');
            return;
          }
          localStorage.setItem('plansocial.ghtoken', t);
          msg('Envoi en cours');
          try {
            const p = await commitMap(E.cur, t);
            msg('Commit fait : ' + p + '. Faites un git pull.');
          } catch (e) {
            msg('Échec du commit : ' + (e as Error).message);
          }
        },
        'edGit',
        'edb edwide'
      )
    );
  });
}
/** Commit de la carte dans le dépôt GitHub (API contents) avec le jeton saisi */
export async function commitMap(
  def: MapDef,
  token: string,
  repo = 'lebenoarali1/pse-thegame',
  branch = 'main'
): Promise<string> {
  const path = 'src/maps/' + slug(def.name) + '-' + def.id.replace(/^(map|file)-/, '').slice(-6) + '.json',
    url = 'https://api.github.com/repos/' + repo + '/contents/' + path,
    h = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
  const body = mapToJson(def) + '\n';
  const prev = await fetch(url + '?ref=' + branch, { headers: h });
  const sha = prev.ok ? ((await prev.json()) as { sha: string }).sha : undefined;
  const res = await fetch(url, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({
      message: 'Éditeur de cartes : ' + def.name,
      content: btoa(unescape(encodeURIComponent(body))),
      branch,
      sha
    })
  });
  if (!res.ok) throw new Error('GitHub a répondu ' + res.status);
  return path;
}

/* Menu ⋯ */
let delArm = 0;
function showMore() {
  panel('Actions', b => {
    const act = (t: string, fn: () => void, id: string, cls = 'edb edwide') => b.append(btn(t, fn, id, cls));
    act('➕ Nouvelle carte', showNew, 'edMoreNew');
    act('📐 Taille de la carte', showSize, 'edMoreSize');
    act('🏢 Étages', showFloors, 'edMoreFloors');
    act('🎨 Matières de sol', showMaterials, 'edMoreMat');
    act('👁 Aperçu isométrique', showIso, 'edMoreIso');
    act('⧉ Dupliquer cette carte', () => duplicate(E.cur), 'edMoreDup');
    act('📤 Exporter, importer, GitHub', () => showIo(), 'edMoreIo');
    const d = btn(
      '🗑 Supprimer cette carte',
      () => {
        if (E.cur.builtin) {
          msg('Un modèle livré ne se supprime pas.');
          return;
        }
        if (Date.now() - delArm > 4000) {
          delArm = Date.now();
          d.textContent = 'Confirmer la suppression';
          return;
        }
        deleteMap(E.cur.id);
        closePanel();
        openMap(startMap());
        msg('Carte supprimée.');
      },
      'edMoreDel',
      'edb edwide danger'
    );
    b.append(d);
  });
}

/** Ouvre l'éditeur */
export function openEditor() {
  $('edBox').classList.add('show');
  migrateOld();
  $('edPanel').classList.remove('show');
  openMap(startMap());
  requestAnimationFrame(() => {
    resizeCv();
    fitView();
  });
}
/** Ferme l'éditeur (enregistre ce qui est en attente) */
export function closeEditor() {
  flush();
  $('edBox').classList.remove('show');
}

hooks.redraw = redraw;
hooks.msg = msg;
hooks.changed = refresh;
hooks.detached = () => {
  msg('Copie créée : ' + E.cur.name);
  ($('edName') as HTMLInputElement).value = E.cur.name;
};
$('bEditor').onclick = openEditor;
$('edClose').onclick = closeEditor;
$('edLibBtn').onclick = showLibrary;
$('edMoreBtn').onclick = showMore;
$('edUndo').onclick = () => {
  undoStep();
  refresh();
};
$('edRedo').onclick = () => {
  redoStep();
  refresh();
};
$('edZp').onclick = () => zoomAt(1.4);
$('edZm').onclick = () => zoomAt(1 / 1.4);
$('edZf').onclick = fitView;
($('edName') as HTMLInputElement).onchange = e => {
  const v = (e.target as HTMLInputElement).value.trim();
  if (!v) return;
  beginEdit();
  E.cur.name = v;
  touch();
  refresh();
};
window.addEventListener(
  'keydown',
  e => {
    if (!$('edBox').classList.contains('show')) return;
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if (e.key === 'Escape') {
      if ($('edPanel').classList.contains('show')) closePanel();
      else closeEditor();
      e.stopPropagation();
    } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.shiftKey ? redoStep() : undoStep();
      refresh();
      e.preventDefault();
    } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      redoStep();
      refresh();
      e.preventDefault();
    } else if (!typing && (e.key === '+' || e.key === '=')) zoomAt(1.25);
    else if (!typing && e.key === '-') zoomAt(0.8);
    else if (!typing && e.key === '0') fitView();
  },
  true
);
