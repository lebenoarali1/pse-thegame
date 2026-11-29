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
  startPreview,
  stopPreview,
  transformStep,
  zoomAt
} from './editorView';
import { buildIso } from './editorIso';
import { selRect } from './editorTools';
import {
  clearRoute,
  curNpc,
  deleteNpc,
  deletePoint,
  duplicateNpc,
  popPoint,
  setKind,
  setNpcFlag,
  setNpcMode,
  setNpcName,
  setNpcNum,
  setPointWait,
  splitAfter
} from './editorNpcs';
import { NPC_KINDS, NPC_MODES, analyzeRoute, dur, kindOf, modeOf } from './mapNpcs';
import { checkAll, playable, summary, type Issue, type Report } from './mapCheck';
import { tooBig } from './customLevel';
import { MISSION_LIMITS, blankMission, goalsOf, type Mission } from './mission';
import { addVersion, clearVersions, deleteVersion, getVersion, listVersions } from './mapHistory';
import {
  autoLinkSel,
  currentSel,
  deleteSel,
  linkTo,
  setDoorKind,
  setOrientation,
  setProp,
  unlinkSel
} from './editorObjects';
import {
  DIRS,
  DOOR_KINDS,
  HEROES,
  TYPE_BY,
  canLink,
  describe,
  iconOf,
  objectById,
  objectsAt,
  partnerOf,
  syncObjects,
  type PropDef,
  type PropValue
} from './mapObjects';
import {
  FLOORS_MAX,
  MAP_MAX,
  MAP_MIN,
  MATERIALS,
  PLAY_ID,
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
  savePlayCopy,
  setLastMap,
  type Anchor,
  type MapDef,
  type MapNpc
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

/* Contrôle de la carte : pastille de l'état, remarques, chemin du départ à la sortie */
let chKey = '',
  chTimer = 0;
/** Recalcule le contrôle un instant après la dernière modification (pas à chaque survol) */
function queueCheck(now = false) {
  const k =
    E.cur.id + '|' + E.cur.updated + '|' + E.undo.length + '|' + E.redo.length + '|' + E.cur.floors.length;
  if (k === chKey && !now) return;
  chKey = k;
  if (now) {
    runCheck();
    return;
  }
  if (chTimer) return;
  chTimer = window.setTimeout(() => {
    chTimer = 0;
    runCheck();
  }, 300);
}
let report: Report | null = null;
function runCheck(): Report {
  report = checkAll(E.cur);
  E.path = report.path;
  const b = $('edCheck'),
    e = report.issues.filter(i => i.level === 'error').length,
    w = report.issues.length - e;
  b.textContent = !e && !w ? '✔ Jouable' : (e ? '❌ ' + e : '') + (e && w ? ' · ' : '') + (w ? '⚠ ' + w : '');
  b.className = e ? 'bad' : w ? 'warn' : 'good';
  redraw();
  return report;
}
/** Montre une case : change d'étage, la centre et pose un repère rouge */
function goTo(at: [number, number, number]) {
  closePanel();
  E.floor = Math.min(at[0], E.cur.floors.length - 1);
  E.mark = at;
  const cv = $('edCv');
  E.view.x = at[1] + 0.5 - cv.clientWidth / E.view.z / 2;
  E.view.y = at[2] + 0.5 - cv.clientHeight / E.view.z / 2;
  actKey = floorsKey = '';
  refresh();
  redraw();
}
/** Panneau du contrôle : bilan, remarques (chacune mène à son endroit), chemin du départ à la sortie */
function showCheck() {
  const r = runCheck();
  panel('🔍 Contrôle de la carte', b => {
    b.append(el('p', playable(r) && !r.issues.length ? 'edhint ok' : 'edhint', summary(r)));
    const floors = new Set(r.path.map(c => c[0])).size;
    b.append(
      el(
        'p',
        'edhint',
        'Départs : ' +
          r.starts +
          ' · Sorties : ' +
          r.exits +
          (r.path.length
            ? ' · chemin de ' + r.path.length + ' cases' + (floors > 1 ? ' sur ' + floors + ' étages' : '')
            : '')
      )
    );
    r.issues.forEach((i: Issue, n) => {
      const row = btn(
        (i.level === 'error' ? '❌ ' : '⚠ ') + i.text,
        () => i.at && goTo(i.at),
        'edIssue' + n,
        'edb edwide edissue'
      );
      b.append(row);
    });
    if (r.path.length)
      b.append(
        btn(
          E.showPath ? 'Masquer le chemin du départ à la sortie' : 'Montrer le chemin du départ à la sortie',
          () => {
            E.showPath = !E.showPath;
            closePanel();
            redraw();
            msg(E.showPath ? 'Chemin en vert : départ en vert, sortie en jaune.' : '');
          },
          'edPathToggle',
          'edb edwide'
        )
      );
    b.append(btn('↻ Revérifier', showCheck, 'edCheckAgain', 'edb edwide'));
  });
}
/** Lance la carte dans le jeu : contrôle, taille, copie de jeu puis rechargement de la page */
function playMap() {
  flush();
  const r = runCheck();
  if (!playable(r)) {
    showCheck();
    msg('Corrigez les erreurs ❌ avant de jouer la carte.');
    return;
  }
  const big = tooBig(E.cur);
  if (big) {
    panel('▶ Jouer cette carte', b => b.append(el('p', 'edhint warn', big)));
    return;
  }
  const go = () => {
    if (!savePlayCopy(E.cur)) {
      msg('Impossible de préparer la carte : stockage du navigateur indisponible.');
      return;
    }
    try {
      sessionStorage.setItem('plansocial.custom', PLAY_ID);
    } catch {
      msg('Impossible de lancer la carte : stockage de session indisponible.');
      return;
    }
    location.hash = '#novid';
    location.reload();
  };
  if (r.issues.length) {
    panel('▶ Jouer cette carte', b => {
      b.append(el('p', 'edhint warn', summary(r)));
      b.append(btn('▶ Jouer quand même', go, 'edPlayAnyway', 'edb edwide'));
      b.append(btn('🔍 Voir les remarques', showCheck, 'edPlayCheck', 'edb edwide'));
    });
    return;
  }
  go();
}
/** Date courte d'une version */
const when = (t: number) =>
  new Date(t).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
/** Panneau des versions : enregistrer, restaurer, supprimer */
function showVersions() {
  panel('🕘 Versions de la carte', b => {
    if (E.cur.builtin) {
      b.append(el('p', 'edhint', 'Modèle livré : modifiez-le d’abord, votre copie aura son historique.'));
      return;
    }
    b.append(
      el(
        'p',
        'edhint',
        'Une version automatique est gardée toutes les 10 minutes de travail, huit versions au plus : les automatiques les plus anciennes partent d’abord.'
      )
    );
    const lab = input('text', '', 'edVerLabel');
    lab.maxLength = 40;
    lab.placeholder = 'Nom (facultatif)';
    b.append(
      labelled('Nom de la version', lab),
      btn(
        '💾 Enregistrer la version actuelle',
        () => {
          flush();
          const v = addVersion(E.cur, lab.value.trim(), false);
          msg(v ? 'Version enregistrée.' : 'Identique à la dernière version.');
          showVersions();
        },
        'edVerSave',
        'edb edwide'
      )
    );
    const list = listVersions(E.cur.id);
    if (!list.length) b.append(el('p', 'edhint', 'Aucune version pour l’instant.'));
    list.forEach((v, i) => {
      const row = el('div', 'edrow edver'),
        txt = el('div', '', v.label || (v.auto ? 'Sauvegarde automatique' : 'Version')),
        sm = el(
          'small',
          '',
          when(v.t) + ' · ' + meta(v.map.w, v.map.h, v.map.floors.length) + ' · ' + v.map.npcs.length + ' PNJ'
        );
      txt.append(sm);
      row.append(
        txt,
        btn('Restaurer', () => restoreVersion(v.id), 'edVerRestore' + i),
        btn(
          '🗑',
          () => {
            deleteVersion(E.cur.id, v.id);
            showVersions();
          },
          'edVerDel' + i,
          'edb danger'
        )
      );
      b.append(row);
    });
  });
}
/** Remplace la carte par une version (l'état actuel est gardé comme version, et l'annulation reste possible) */
function restoreVersion(vid: string) {
  const v = getVersion(E.cur.id, vid);
  if (!v) return;
  flush();
  addVersion(E.cur, 'Avant la restauration', false);
  const same = v.map.w === E.cur.w && v.map.h === E.cur.h;
  mutate(
    m => ({ ...cloneMap(v.map), id: m.id, name: m.name, builtin: false, updated: Date.now() }),
    'Version restaurée.'
  );
  closePanel();
  if (!same) fitView();
  queueCheck(true);
}

/* Barre d'état, étages, palette */
let floorsKey = '',
  palKey = '',
  actKey = '';
/** Met à jour les textes et les boutons d'après l'état (appelé très souvent : ne reconstruit que si nécessaire) */
function refresh() {
  const m = E.cur;
  /* un PNJ supprimé (annulation) ou d'un autre étage n'est plus choisi */
  if (E.npcSel) {
    const q = m.npcs.find(n => n.id === E.npcSel);
    if (!q || q.f !== E.floor) {
      E.npcSel = null;
      E.npcRoute = false;
      E.rpSel = -1;
      E.preview = false;
    }
  }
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
  bn.classList.toggle('show', !!m.builtin || !!E.pickFrom);
  if (E.pickFrom) {
    if (bn.dataset.k !== 'pick') {
      bn.dataset.k = 'pick';
      bn.innerHTML = '';
      bn.append(
        document.createTextNode('Touchez l’autre extrémité (changez d’étage si besoin) '),
        btn('Annuler', cancelPick, 'edPickCancel', 'edb edsmall')
      );
    }
  } else if (bn.dataset.k !== 'tpl') {
    bn.dataset.k = 'tpl';
    bn.textContent = m.builtin ? 'Modèle livré : toute modification crée votre copie.' : '';
  }
  queueCheck();
  const fk = m.floors.map(f => f.name).join('|') + '#' + E.floor;
  if (fk !== floorsKey) {
    floorsKey = fk;
    buildFloors();
  }
  const pk = E.tool + '|' + E.tile + '|' + E.npcKind;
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
      E.mat +
      '|' +
      (E.selCell ? E.selCell.join(',') + '#' + E.selIdx : '') +
      '|' +
      putKey() +
      '|' +
      E.npcKind +
      '|' +
      npcKey() +
      '|' +
      E.undo.length +
      '/' +
      E.redo.length;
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
/** Objets libres que l'outil Poser sait poser : clé, type, propriétés de départ, icône, libellé */
const PUTS: [string, string, Record<string, PropValue>, string, string][] = [
  ['switch', 'switch', {}, '⚡', 'Interrupteur'],
  ['camera', 'camera', {}, '📷', 'Caméra'],
  ['poi-cafe', 'poi', { kind: 'cafe', name: 'Cafétéria' }, '☕', 'Cafétéria'],
  ['poi-smoke', 'poi', { kind: 'smoke', name: 'Fumoir' }, '🚬', 'Fumoir'],
  ['poi-print', 'poi', { kind: 'print', name: 'Imprimante' }, '🖨', 'Imprimante'],
  ['poi-meeting', 'poi', { kind: 'meeting', name: 'Salle de réunion' }, '🗣', 'Salle de réunion'],
  ['spawn', 'spawn', {}, '🚩', 'Départ'],
  ['item-cle', 'item', { name: 'Clé', icon: '🔑' }, '🔑', 'Objet : clé'],
  ['item-badge', 'item', { name: 'Badge', icon: '🪪' }, '🪪', 'Objet : badge'],
  ['item-dossier', 'item', { name: 'Dossier', icon: '📁' }, '📁', 'Objet : dossier'],
  ['item-usb', 'item', { name: 'Clé USB', icon: '💾' }, '💾', 'Objet : clé USB']
];
/** Clé de l'objet à poser (PUTS) d'après E.putType */
const putKey = () =>
  E.putType
    ? E.putType.type === 'poi'
      ? 'poi-' + E.putType.props.kind
      : E.putType.type === 'item'
        ? PUTS.find(p => p[1] === 'item' && p[2].icon === E.putType!.props.icon)?.[0] || 'item'
        : E.putType.type
    : '';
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
  ['obj', '👆', 'Objet'],
  ['npc', '🧍', 'PNJ'],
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
  box.append(el('h4', '', 'Objets à poser'));
  for (const [k, , , ic, n] of PUTS) {
    const on = E.tool === 'put' && putKey() === k,
      b = el('button', 'edt tool' + (on ? ' on' : ''), ic + ' ' + n);
    b.dataset.put = k;
    b.onclick = () => {
      const p = PUTS.find(x => x[0] === k)!;
      E.tool = 'put';
      E.putType = { type: p[1], props: { ...p[2] } };
      msg('Touchez la carte pour poser : ' + n);
      refresh();
      redraw();
    };
    box.append(b);
  }
  box.append(el('h4', '', 'PNJ à poser'));
  for (const k of NPC_KINDS) {
    const on = E.tool === 'npcput' && E.npcKind === k.key,
      b = el('button', 'edt tool' + (on ? ' on' : ''), k.icon + ' ' + k.label);
    b.dataset.npc = k.key;
    b.onclick = () => {
      E.tool = 'npcput';
      E.npcKind = k.key;
      msg('Touchez la carte pour poser : ' + k.label);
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
  const on =
    E.tool === 'sel' ||
    (E.tool === 'paste' && E.clip.length > 0) ||
    E.tool === 'zone' ||
    E.tool === 'obj' ||
    E.tool === 'put' ||
    E.tool === 'npc' ||
    E.tool === 'npcput';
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
  if (E.tool === 'npcput') {
    const k = kindOf(E.npcKind);
    act.append(el('span', 'edhint', 'Touchez la carte pour poser : ' + k.icon + ' ' + k.label));
    return;
  }
  if (E.tool === 'npc') {
    buildNpcAct(act);
    return;
  }
  if (E.tool === 'obj' || E.tool === 'put') {
    const sl = currentSel();
    if (E.tool === 'put') act.append(el('span', 'edhint', 'Touchez la carte pour poser.'));
    else if (!sl)
      act.append(
        el(
          'span',
          'edhint',
          'Touchez un objet : caméra, interrupteur, lieu, escalier, PC, coffre, porte, mobilier.'
        )
      );
    if (sl) {
      const t = TYPE_BY[sl.type],
        nm = sl.o?.props?.name;
      act.append(
        el(
          'span',
          'edhint',
          (sl.o ? iconOf(sl.o) : t.icon) +
            ' ' +
            (typeof nm === 'string' && nm ? nm : t.label) +
            ' (' +
            sl.x +
            ', ' +
            sl.y +
            ')'
        ),
        btn('⚙ Régler', showProps, 'edProps'),
        btn(
          '🗑',
          () => {
            if (deleteSel()) msg('Objet supprimé.');
            refresh();
          },
          'edObjDel',
          'edb danger'
        )
      );
    }
    return;
  }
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
/** Empreinte du PNJ choisi : change quand son réglage, sa ronde ou le point choisi changent */
const npcKey = () => {
  const n = curNpc();
  return n ? JSON.stringify(n) + '#' + E.rpSel + E.npcRoute + E.preview + E.previewSpeed : '';
};
/** Phrase de bilan de la ronde du PNJ choisi : points, durée d'un tour */
function routeSummary(n: MapNpc): string {
  if (!n.route.length) return 'sans ronde';
  const info = analyzeRoute(E.cur, n),
    k = n.route.length;
  return (
    k + (k > 1 ? ' points' : ' point') + (info.cycle ? ' · tour ' + dur(info.cycle) : ' · ' + dur(info.total))
  );
}
/** Barre d'actions de l'outil PNJ : PNJ choisi, ronde, aperçu */
function buildNpcAct(act: HTMLElement) {
  const n = curNpc();
  if (!n) {
    act.append(
      el('span', 'edhint', 'Touchez un PNJ pour le régler ou le glisser. Posez-en depuis « PNJ à poser ».')
    );
    return;
  }
  const k = kindOf(n.kind),
    info = analyzeRoute(E.cur, n);
  act.append(
    el('span', 'edhint', k.icon + ' ' + n.name + ' · ' + routeSummary(n)),
    btn('⚙ Régler', showNpc, 'edNpcProps'),
    btn(
      E.npcRoute ? '✔ Ronde' : '✏️ Ronde',
      () => {
        E.npcRoute = !E.npcRoute;
        E.rpSel = -1;
        msg(E.npcRoute ? 'Touchez la carte pour ajouter des points, un point pour le régler.' : '');
        refresh();
        redraw();
      },
      'edNpcRoute',
      'edb' + (E.npcRoute ? ' on' : '')
    ),
    btn(
      E.preview ? '⏹ Stop' : '▶ Aperçu',
      () => {
        if (E.preview) stopPreview();
        else startPreview();
        refresh();
      },
      'edNpcPlay',
      'edb' + (E.preview ? ' on' : '')
    )
  );
  if (E.preview)
    act.append(
      btn(
        '× ' + E.previewSpeed,
        () => {
          E.previewSpeed = E.previewSpeed >= 8 ? 1 : E.previewSpeed * 2;
          startPreview();
          refresh();
        },
        'edNpcSpeed'
      )
    );
  act.append(
    btn(
      '🗑',
      () => {
        if (deleteNpc()) msg('PNJ supprimé.');
        refresh();
      },
      'edNpcDel',
      'edb danger'
    )
  );
  const warn: string[] = [];
  if (info.badStart) warn.push('départ dans un mur');
  for (const i of info.bad) warn.push('point ' + (i + 1) + ' inaccessible');
  if (warn.length) act.append(el('span', 'edhint warn', '⚠ ' + warn.join(', ')));
  if (!E.npcRoute) return;
  const i = E.rpSel,
    p = n.route[i];
  if (p) {
    act.append(
      el('span', 'edhint', 'Point ' + (i + 1) + ' · attente ' + (p.wait || 0) + ' s'),
      btn('−', () => setPointWait(i, (p.wait || 0) - 0.5) && refresh(), 'edPtWaitLess'),
      btn('+', () => setPointWait(i, (p.wait || 0) + 0.5) && refresh(), 'edPtWaitMore'),
      btn('+ Insérer', () => splitAfter(i) && refresh(), 'edPtSplit'),
      btn('🗑 Point', () => deletePoint(i) && refresh(), 'edPtDel', 'edb danger')
    );
  } else act.append(el('span', 'edhint', 'Touchez la carte : un point de plus.'));
  if (n.route.length)
    act.append(
      btn('↩ Dernier point', () => popPoint() && refresh(), 'edRouteUndo'),
      btn('Vider', () => clearRoute() && refresh(), 'edRouteClear')
    );
}
/** Panneau de réglage du PNJ choisi : identité, vision, vitesse, ronde, pauses, points */
function showNpc() {
  const n = curNpc();
  if (!n) return;
  const k = kindOf(n.kind);
  panel(k.icon + ' ' + n.name, b => {
    const info = analyzeRoute(E.cur, n),
      again = () => showNpc(),
      num = (
        label: string,
        id: string,
        v: number,
        a: number,
        c: number,
        key: 'fov' | 'range' | 'speed' | 'delay' | 'face' | 'sweep' | 'period',
        step = 1
      ) => {
        const i = input('number', v, id, a, c);
        i.step = String(step);
        i.onchange = () => {
          setNpcNum(key, Number(i.value), a, c);
          again();
        };
        return labelled(label, i);
      },
      chk = (label: string, id: string, on: boolean, key: 'cafe' | 'smoke') => {
        const c = input('checkbox', '', id);
        c.checked = on;
        c.onchange = () => setNpcFlag(key, c.checked);
        const l = el('label', '', '');
        l.style.flexDirection = 'row';
        l.style.alignItems = 'center';
        l.append(c, document.createTextNode(' ' + label));
        return l;
      };
    b.append(
      el('p', 'edhint', E.cur.floors[n.f].name + ' · départ ' + Math.floor(n.x) + ', ' + Math.floor(n.y))
    );
    const nm = input('text', n.name, 'edN-name');
    nm.maxLength = 30;
    nm.onchange = () => {
      setNpcName(nm.value);
      again();
    };
    b.append(labelled('Nom', nm));
    const kind = el('select');
    kind.id = 'edN-kind';
    for (const q of NPC_KINDS) {
      const o = el('option', '', q.icon + ' ' + q.label);
      o.value = q.key;
      kind.append(o);
    }
    kind.value = n.kind;
    kind.onchange = () => {
      setKind(kind.value);
      again();
    };
    b.append(
      labelled('Type (change aussi la vision et la vitesse)', kind),
      num('Ouverture du champ de vision (°)', 'edN-fov', n.fov, 20, 180, 'fov', 5),
      num('Portée de la vue (cases)', 'edN-range', n.range, 1, 20, 'range'),
      num('Vitesse de marche (cases par seconde)', 'edN-speed', n.speed, 0.3, 3, 'speed', 0.1)
    );
    b.append(el('h3', '', 'Ronde'));
    const mode = el('select');
    mode.id = 'edN-mode';
    for (const [key, name] of NPC_MODES) {
      const o = el('option', '', name);
      o.value = key;
      mode.append(o);
    }
    mode.value = modeOf(n);
    mode.onchange = () => {
      setNpcMode(mode.value);
      again();
    };
    b.append(
      labelled('Parcours', mode),
      num('Départ différé (secondes)', 'edN-delay', n.delay || 0, 0, 300, 'delay'),
      chk('Pause café à la cafétéria', 'edN-cafe', !!n.cafe, 'cafe'),
      chk('Pause cigarette au fumoir', 'edN-smoke', !!n.smoke, 'smoke')
    );
    b.append(
      el('p', 'edhint', routeSummary(n) + (n.route.length ? ' · parcours complet ' + dur(info.total) : ''))
    );
    if (info.badStart) b.append(el('p', 'edhint warn', '⚠ Le départ est dans un mur.'));
    for (const i of info.bad)
      b.append(
        el('p', 'edhint warn', '⚠ Le point ' + (i + 1) + ' est inaccessible : aucun chemin à pied n’y mène.')
      );
    if (!n.route.length)
      b.append(
        el(
          'p',
          'edhint',
          'Sans ronde, le PNJ reste en place et regarde dans une direction (0 = vers la droite, 90 = vers le bas).'
        ),
        num('Direction du regard (°)', 'edN-face', Math.round(n.face ?? 0), -360, 360, 'face', 15),
        num('Balayage de part et d’autre (°)', 'edN-sweep', n.sweep || 0, 0, 180, 'sweep', 5),
        num('Durée d’un balayage (secondes)', 'edN-period', n.period || 8, 3, 60, 'period')
      );
    n.route.forEach((p, i) => {
      const w = input('number', p.wait || 0, 'edN-wait' + i, 0, 60);
      w.step = '0.5';
      w.onchange = () => {
        setPointWait(i, Number(w.value));
        again();
      };
      b.append(
        labelled('Point ' + (i + 1) + ' (' + Math.floor(p.x) + ', ' + Math.floor(p.y) + ') · attente (s)', w)
      );
    });
    b.append(
      btn(
        '✏️ Tracer la ronde sur la carte',
        () => {
          E.npcRoute = true;
          E.rpSel = -1;
          closePanel();
          refresh();
          redraw();
        },
        'edNpcDraw',
        'edb edwide'
      ),
      btn(
        'Dupliquer ce PNJ',
        () => {
          duplicateNpc();
          closePanel();
          refresh();
        },
        'edNpcDup',
        'edb edwide'
      ),
      btn(
        '🗑 Supprimer',
        () => {
          deleteNpc();
          closePanel();
          refresh();
        },
        'edNpcDel2',
        'edb edwide danger'
      )
    );
  });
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
/** Annule la recherche de l'autre extrémité d'un lien */
function cancelPick() {
  E.pickFrom = null;
  actKey = '';
  msg('');
  refresh();
}
/** Un champ de réglage d'après sa définition */
function propField(cur: Record<string, PropValue> | undefined, d: PropDef): HTMLElement {
  const v = cur && d.key in cur ? cur[d.key] : d.def;
  if (d.kind === 'bool') {
    const c = input('checkbox', '', 'edP-' + d.key);
    c.checked = !!v;
    c.onchange = () => {
      setProp(d.key, c.checked);
    };
    const l = el('label', '', '');
    l.style.flexDirection = 'row';
    l.style.alignItems = 'center';
    l.append(c, document.createTextNode(' ' + d.label));
    return l;
  }
  if (d.kind === 'choice') {
    const sel = el('select');
    sel.id = 'edP-' + d.key;
    for (const [k, n] of d.choices || []) {
      const o = el('option', '', n);
      o.value = k;
      sel.append(o);
    }
    sel.value = String(v);
    sel.onchange = () => {
      setProp(d.key, sel.value);
      showProps();
    };
    return labelled(d.label, sel);
  }
  const i = input(d.kind === 'int' ? 'number' : 'text', String(v), 'edP-' + d.key, d.min, d.max);
  if (d.step) i.step = String(d.step);
  if (d.kind === 'text') i.maxLength = d.max ?? 40;
  i.onchange = () => {
    if (d.kind === 'int') {
      const n = Math.max(d.min ?? -999, Math.min(d.max ?? 999, Math.round(Number(i.value) || 0)));
      i.value = String(n);
      setProp(d.key, n);
    } else setProp(d.key, i.value.trim());
  };
  return labelled(d.label + (d.unit ? ' (' + d.unit.trim() + ')' : ''), i);
}
/** Panneau de réglage de l'objet choisi : propriétés, liens, type de porte, orientation, suppression */
function showProps() {
  const s = currentSel();
  if (!s) return;
  const t = TYPE_BY[s.type];
  panel((s.o ? iconOf(s.o) : t.icon) + ' ' + t.label, b => {
    b.append(el('p', 'edhint', E.cur.floors[s.f].name + ' · case ' + s.x + ', ' + s.y));
    for (const d of t.props) b.append(propField(s.o?.props, d));
    if (s.type === 'switch') {
      b.append(
        btn(
          'Prendre la zone sélectionnée',
          () => {
            const r = selRect();
            if (!r) {
              msg('Sélectionnez d’abord une zone avec l’outil Sélection.');
              return;
            }
            setProp('x0', r[0]);
            setProp('y0', r[1]);
            setProp('x1', r[2]);
            setProp('y1', r[3]);
            showProps();
          },
          'edSwSel',
          'edb edwide'
        ),
        btn(
          'Tout l’étage',
          () => {
            for (const k of ['x0', 'y0', 'x1', 'y1']) setProp(k, -1);
            showProps();
          },
          'edSwAll',
          'edb edwide'
        )
      );
    }
    if (s.o && (s.type === 'stairs' || s.type === 'vent')) {
      const p = partnerOf(E.cur, s.o);
      b.append(
        el('h3', '', 'Liaison'),
        el(
          'p',
          'edhint',
          p ? 'Relié à : ' + describe(E.cur, p) : 'Non relié : le passage ne mène nulle part.'
        )
      );
      b.append(
        btn(
          '🎯 Choisir sur la carte',
          () => {
            E.pickFrom = s.o!.id;
            closePanel();
            msg('');
            refresh();
            redraw();
          },
          'edLinkPick',
          'edb edwide'
        ),
        btn(
          '✨ Relier automatiquement',
          () => {
            msg(autoLinkSel() ? 'Relié.' : 'Aucun partenaire libre trouvé.');
            showProps();
          },
          'edLinkAuto',
          'edb edwide'
        )
      );
      if (p) {
        b.append(
          btn(
            'Aller à l’autre extrémité',
            () => {
              E.floor = p.f;
              E.selCell = [p.f, p.x, p.y];
              E.selIdx = Math.max(0, objectsAt(E.cur, p.f, p.x, p.y).indexOf(p));
              closePanel();
              E.view.x = p.x + 0.5 - $('edCv').clientWidth / E.view.z / 2;
              E.view.y = p.y + 0.5 - $('edCv').clientHeight / E.view.z / 2;
              actKey = floorsKey = '';
              refresh();
              redraw();
            },
            'edLinkGo',
            'edb edwide'
          ),
          btn(
            'Délier',
            () => {
              unlinkSel();
              showProps();
            },
            'edLinkCut',
            'edb edwide'
          )
        );
      }
    }
    if (s.type === 'door') {
      const sel = el('select');
      sel.id = 'edDoorKind';
      for (const [c, n] of DOOR_KINDS) {
        const o = el('option', '', n);
        o.value = c;
        sel.append(o);
      }
      sel.value = s.ch;
      sel.onchange = () => {
        setDoorKind(sel.value);
        showProps();
      };
      b.append(labelled('Niveau d’accès', sel));
    }
    if (s.type === 'furniture') {
      b.append(el('h3', '', 'Orientation'));
      const row = el('div', 'edrow'),
        cur = s.o?.r;
      row.append(
        btn(
          'Aucune',
          () => setOrientation(undefined) && showProps(),
          'edDirNone',
          'edb' + (cur === undefined ? ' on' : '')
        )
      );
      DIRS.forEach((n, i) =>
        row.append(
          btn(
            ['↑ ', '→ ', '↓ ', '← '][i] + n,
            () => setOrientation(i) && showProps(),
            'edDir' + i,
            'edb' + (cur === i ? ' on' : '')
          )
        )
      );
      b.append(row);
    }
    b.append(
      btn(
        '🗑 Supprimer',
        () => {
          deleteSel();
          closePanel();
          refresh();
        },
        'edPropDel',
        'edb edwide danger'
      )
    );
  });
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
  syncObjects(m);
  E.selCell = null;
  E.selIdx = 0;
  E.pickFrom = null;
  E.npcSel = null;
  E.npcRoute = false;
  E.rpSel = -1;
  E.preview = false;
  E.cur = m;
  E.floor = 0;
  E.undo = [];
  E.redo = [];
  E.selA = E.selB = null;
  floorsKey = palKey = actKey = '';
  if (!m.builtin) setLastMap(m.id);
  else setLastMap('');
  E.mark = null;
  E.showPath = false;
  /* version d'ouverture : l'état d'avant le travail de la séance */
  E.lastAuto = Date.now();
  if (!m.builtin) addVersion(m, 'À l’ouverture', true, Date.now(), false);
  resizeCv();
  fitView();
  queueCheck(true);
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
    act('▶ Jouer cette carte', playMap, 'edMorePlay');
    act('🎯 Mission : briefing, objectifs, messages', showMission, 'edMoreMission');
    act('🔍 Contrôler la carte', showCheck, 'edMoreCheck');
    act('🕘 Versions', showVersions, 'edMoreHist');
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
        clearVersions(E.cur.id);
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

/** Modifie la mission de la carte (avec annulation) ; la mission disparaît quand tout est vide */
function setMission(fn: (m: Mission) => void, note: string): boolean {
  return mutate(m => {
    const mi: Mission = m.mission ? (JSON.parse(JSON.stringify(m.mission)) as Mission) : blankMission();
    fn(mi);
    if (!mi.title && !mi.briefing && !mi.outro && !mi.limit && !mi.msgs.length) delete m.mission;
    else m.mission = mi;
    return m;
  }, note);
}
/** Panneau Mission : titre, briefing, fin, durée, objectifs déduits des objets posés, messages minutés */
function showMission() {
  const mi = E.cur.mission || blankMission(),
    L = MISSION_LIMITS;
  panel('🎯 Mission', b => {
    b.append(
      el(
        'p',
        'edhint',
        'Une mission donne un but à la carte. Sans mission, il suffit de rejoindre la sortie ⬆ avec les héros encore en jeu.'
      )
    );
    const title = input('text', mi.title, 'edMisTitle');
    title.maxLength = L.title;
    title.placeholder = E.cur.name;
    title.onchange = () =>
      setMission(q => void (q.title = title.value.trim()), 'Titre de la mission modifié.');
    const area = (id: string, v: string, max: number, rows: number, set: (q: Mission, s: string) => void) => {
      const t = el('textarea');
      t.id = id;
      t.value = v;
      t.maxLength = max;
      t.rows = rows;
      t.style.font = 'inherit';
      t.style.minHeight = '90px';
      t.onchange = () => setMission(q => set(q, t.value.trim()), 'Texte modifié.');
      return t;
    };
    const brief = area('edMisBrief', mi.briefing, L.briefing, 5, (q, s) => void (q.briefing = s)),
      outro = area('edMisOutro', mi.outro, L.outro, 3, (q, s) => void (q.outro = s));
    const lim = input('number', mi.limit, 'edMisLimit', 0, L.maxTime);
    lim.step = '30';
    lim.onchange = () => {
      let n = Math.max(0, Math.min(L.maxTime, Math.round(Number(lim.value) || 0)));
      if (n && n < L.minTime) n = L.minTime;
      lim.value = String(n);
      setMission(q => void (q.limit = n), n ? 'Durée : ' + n + ' s.' : 'Durée selon la difficulté.');
    };
    b.append(
      labelled('Titre de la mission (sinon le nom de la carte)', title),
      labelled('Briefing affiché avant la partie (une ligne vide sépare les paragraphes)', brief),
      labelled('Texte de fin, affiché à la victoire', outro),
      labelled('Durée en secondes (0 : selon la difficulté, 600 s au réglage Cadre)', lim)
    );
    /* objectifs : déduits des objets */
    b.append(el('h3', '', 'Objectifs'));
    const goals = goalsOf(E.cur);
    if (!goals.length)
      b.append(
        el(
          'p',
          'edhint',
          'Aucun objectif. Posez un objet à récupérer (outil Poser, 🗝) ou cochez « Télécharger un fichier » sur un ordinateur.'
        )
      );
    goals.forEach((g, i) =>
      b.append(
        btn(
          g.icon + ' ' + g.label + (g.req ? '' : ' (bonus)') + ' · ' + E.cur.floors[g.f].name,
          () => goTo([g.f, g.x, g.y]),
          'edMisGoal' + i,
          'edb edwide'
        )
      )
    );
    if (goals.some(g => g.kind === 'dl'))
      b.append(
        el('p', 'edhint', 'Le téléchargement est fait par Nadia : si elle est prise, la mission est perdue.')
      );
    /* messages minutés */
    b.append(el('h3', '', 'Messages minutés'));
    b.append(
      el(
        'p',
        'edhint',
        'Un message apparaît à l’instant choisi (secondes de jeu), en bandeau ou dans la bulle d’un héros.'
      )
    );
    mi.msgs.forEach((q, i) => {
      const row = el('div', 'edrow'),
        t = input('number', q.t, 'edMisT' + i, 0, L.maxTime),
        who = el('select'),
        txt = input('text', q.text, 'edMisX' + i);
      who.id = 'edMisW' + i;
      for (const [k, n] of [['', 'Bandeau'], ...HEROES]) {
        const o = el('option', '', n);
        o.value = k;
        who.append(o);
      }
      who.value = q.who;
      txt.maxLength = L.msg;
      t.style.width = '90px';
      const upd = () =>
        setMission(m => {
          m.msgs[i] = {
            t: Math.max(0, Math.min(L.maxTime, Math.round(Number(t.value) || 0))),
            who: who.value,
            text: txt.value.trim()
          };
        }, 'Message modifié.');
      t.onchange = who.onchange = txt.onchange = upd;
      row.append(
        labelled('Seconde', t),
        labelled('Qui parle', who),
        labelled('Texte', txt),
        btn(
          '✕',
          () => {
            setMission(m => void m.msgs.splice(i, 1), 'Message supprimé.');
            showMission();
          },
          'edMisDel' + i
        )
      );
      b.append(row);
    });
    if (mi.msgs.length < L.msgs)
      b.append(
        btn(
          '➕ Ajouter un message',
          () => {
            const last = mi.msgs.length ? mi.msgs[mi.msgs.length - 1].t : 0;
            setMission(
              m => void m.msgs.push({ t: last + 30, who: '', text: 'Nouveau message' }),
              'Message ajouté.'
            );
            showMission();
          },
          'edMisAdd',
          'edb edwide'
        )
      );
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
  E.preview = false;
  $('edBox').classList.remove('show');
}

hooks.redraw = redraw;
hooks.msg = msg;
hooks.changed = refresh;
hooks.pickAt = (x, y) => {
  const from = objectById(E.cur, E.pickFrom),
    cand = from && objectsAt(E.cur, E.floor, x, y).find(o => canLink(from, o));
  if (!from || !cand) {
    msg('Rien à relier ici : touchez un autre escalier ou une autre gaine.');
    return;
  }
  const done = linkTo(cand.id);
  E.pickFrom = null;
  actKey = '';
  msg(done ? 'Relié à ' + describe(E.cur, cand) : 'Lien impossible.');
  refresh();
  redraw();
  showProps();
};
hooks.detached = () => {
  msg('Copie créée : ' + E.cur.name);
  ($('edName') as HTMLInputElement).value = E.cur.name;
};
$('bEditor').onclick = openEditor;
$('edClose').onclick = closeEditor;
$('edLibBtn').onclick = showLibrary;
$('edCheck').onclick = showCheck;
$('edMoreBtn').onclick = showMore;
$('edPlay').onclick = playMap;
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
      if (E.pickFrom) cancelPick();
      else if ($('edPanel').classList.contains('show')) closePanel();
      else closeEditor();
      e.stopPropagation();
    } else if (!typing && e.key === 'Delete' && E.tool === 'obj') {
      if (deleteSel()) msg('Objet supprimé.');
      refresh();
    } else if (!typing && e.key === 'Delete' && E.tool === 'npc') {
      if (E.npcRoute && E.rpSel >= 0) deletePoint(E.rpSel);
      else if (deleteNpc()) msg('PNJ supprimé.');
      refresh();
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
