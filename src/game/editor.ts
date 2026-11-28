/** Fichier : Éditeur de niveau : choix du niveau, peinture des cases de chaque étage, interrupteurs, enregistrement local, export et commit GitHub */
import { $, H, W } from './utils';
import {
  PROTECTED,
  allLevels,
  applyLevel,
  cloneLevel,
  STAGES,
  saveLocalLevel,
  selectedLevelId,
  selectedStageId,
  type LevelDef
} from './levels';

/** Cases que l'on peut peindre : caractère, libellé, couleur, symbole */
export const TOOLS: { c: string; n: string; col: string; g: string }[] = [
  { c: '.', n: 'Sol', col: '#3d4d69', g: '' },
  { c: '#', n: 'Mur', col: '#a9b4c4', g: '' },
  { c: 'c', n: 'Cloison', col: '#7a8a99', g: '' },
  { c: 'r', n: 'Baie serveur', col: '#27323f', g: '▤' },
  { c: 'd', n: 'Bureau', col: '#c9a46a', g: '🖥' },
  { c: 'p', n: 'Plante', col: '#2f9e57', g: '🌿' },
  { c: 'm', n: 'Machine à café', col: '#d9dde4', g: '☕' },
  { c: 'b', n: 'Banquette', col: '#c0504d', g: '' },
  { c: 'x', n: 'Copieur', col: '#e8eaee', g: '🖨' },
  { c: ' ', n: 'Vide', col: '#000', g: '' }
];
const FIXED: Record<string, { col: string; g: string }> = {
  '1': { col: '#3b82f6', g: '🚪' },
  '2': { col: '#ef4444', g: '🚪' },
  '3': { col: '#9aa3b0', g: '🚪' },
  '4': { col: '#34b8c4', g: '🔐' },
  U: { col: '#ffd166', g: '▲' },
  N: { col: '#ffd166', g: '▼' },
  V: { col: '#20252e', g: '🕳' },
  X: { col: '#2a2f3a', g: '⬆' },
  T: { col: '#4ee3f0', g: '💻' },
  S: { col: '#8e98a6', g: '🔒' }
};
const CELL = 28;
const SW = 'sw',
  SEL = 'sel',
  PASTE = 'paste';
/** Presse-papiers de l'éditeur : rectangle de cases (null pour une case protégée, jamais copiée) */
let clip: (string | null)[][] = [];
let selA: [number, number] | null = null,
  selB: [number, number] | null = null;

let undo: string[] = [],
  redo: string[] = [],
  fill = false,
  cur: LevelDef = allLevels()[0],
  floor = 0,
  tool = '.',
  painting = false;

const cv = $('edCv') as unknown as HTMLCanvasElement;
const g = cv.getContext('2d') as CanvasRenderingContext2D;
const msg = (t: string) => {
  $('edMsg').textContent = t;
};

/** Dessine la grille de l'étage affiché */
export function drawEditor() {
  g.clearRect(0, 0, cv.width, cv.height);
  g.font = '16px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = cur.floors[floor][y][x],
        t = TOOLS.find(q => q.c === c) || (FIXED[c] ? { ...FIXED[c], c, n: '' } : TOOLS[0]);
      g.fillStyle = c === '.' ? ((x + y) & 1 ? '#394965' : '#3d4d69') : t.col;
      g.fillRect(x * CELL, y * CELL, CELL, CELL);
      if (t.g) {
        g.fillStyle = '#fff';
        g.fillText(t.g, x * CELL + CELL / 2, y * CELL + CELL / 2 + 1);
      }
      g.strokeStyle = 'rgba(255,255,255,.08)';
      g.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL, CELL);
    }
  if (selA && selB) {
    const [x0, x1] = [Math.min(selA[0], selB[0]), Math.max(selA[0], selB[0])],
      [y0, y1] = [Math.min(selA[1], selB[1]), Math.max(selA[1], selB[1])];
    g.strokeStyle = '#4ee3f0';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(x0 * CELL + 1, y0 * CELL + 1, (x1 - x0 + 1) * CELL - 2, (y1 - y0 + 1) * CELL - 2);
    g.setLineDash([]);
  }
  const s = cur.switches[floor];
  g.fillStyle = '#ffd166';
  g.fillText('⚡', s.x * CELL, s.y * CELL);
}

/** Boutons de la palette et des étages */
function buildButtons() {
  $('edFloors').innerHTML = '';
  ['RDC', 'R+1', 'R+2'].forEach((n, i) => {
    const b = document.createElement('button');
    b.className = 'btn s' + (i === floor ? ' on' : '');
    b.textContent = n;
    b.onclick = () => {
      floor = i;
      buildButtons();
      drawEditor();
    };
    $('edFloors').appendChild(b);
  });
  $('edPal').innerHTML = '';
  for (const t of [
    ...TOOLS,
    { c: SW, n: 'Interrupteur ⚡', col: '', g: '' },
    { c: SEL, n: '⬚ Sélection', col: '', g: '' },
    { c: PASTE, n: '📋 Coller', col: '', g: '' }
  ]) {
    const b = document.createElement('button');
    b.className = 'btn s' + (t.c === tool ? ' on' : '');
    b.textContent = t.n;
    b.dataset.tool = t.c;
    b.onclick = () => {
      tool = t.c;
      buildButtons();
    };
    $('edPal').appendChild(b);
  }
}

/** Remplit la liste des niveaux */
function buildSelect(sel: string) {
  const el = $('edLevel') as unknown as HTMLSelectElement;
  el.innerHTML = '';
  for (const l of allLevels()) {
    const o = document.createElement('option');
    o.value = l.id;
    o.textContent = l.name;
    el.appendChild(o);
  }
  el.value = sel;
}

/** Liste des niveaux du jeu auxquels rattacher le fond de carte */
function buildStages() {
  const el = $('edStage') as unknown as HTMLSelectElement;
  el.innerHTML = '';
  for (const s of STAGES) {
    const o = document.createElement('option');
    o.value = s.id;
    o.textContent = s.name;
    el.appendChild(o);
  }
  el.value = cur.stage || 'demo';
  el.disabled = !cur.id.startsWith('local-');
}
function load(id: string) {
  cur = cloneLevel(allLevels().find(l => l.id === id) || allLevels()[0]);
  ($('edName') as unknown as HTMLInputElement).value = cur.name;
  floor = 0;
  undo = [];
  redo = [];
  buildSelect(cur.id);
  buildStages();
  buildButtons();
  drawEditor();
}

/** Instantané de l'état éditable (cartes et interrupteurs) */
const snap = () => JSON.stringify({ f: cur.floors, s: cur.switches });
/** Retour à un instantané */
function restore(s: string) {
  const o = JSON.parse(s) as { f: string[][]; s: LevelDef['switches'] };
  cur.floors = o.f;
  cur.switches = o.s;
  drawEditor();
}
/** Mémorise l'état avant une modification (annuler et rétablir) */
function remember() {
  undo.push(snap());
  if (undo.length > 60) undo.shift();
  redo = [];
}
/** Copie le rectangle sélectionné (les cases protégées ne sont pas copiées) */
export function copySelection() {
  if (!selA || !selB) return 0;
  const [x0, x1] = [Math.min(selA[0], selB[0]), Math.max(selA[0], selB[0])],
    [y0, y1] = [Math.min(selA[1], selB[1]), Math.max(selA[1], selB[1])];
  clip = [];
  for (let y = y0; y <= y1; y++) {
    const row: (string | null)[] = [];
    for (let x = x0; x <= x1; x++) {
      const c = cur.floors[floor][y][x];
      row.push(PROTECTED.has(c) ? null : c);
    }
    clip.push(row);
  }
  return clip.length * clip[0].length;
}
/** Colle le presse-papiers avec son coin haut gauche en (x, y), sans toucher aux cases protégées ni aux bords */
function pasteAt(x: number, y: number) {
  if (!clip.length) {
    msg('Rien à coller : sélectionnez puis copiez d\u2019abord.');
    return;
  }
  const rows = cur.floors[floor].map(r => r.split(''));
  clip.forEach((row, dy) =>
    row.forEach((c, dx) => {
      const tx = x + dx,
        ty = y + dy;
      if (c === null || tx <= 0 || ty <= 0 || tx >= W - 1 || ty >= H - 1 || PROTECTED.has(rows[ty][tx]))
        return;
      rows[ty][tx] = c;
    })
  );
  cur.floors[floor] = rows.map(r => r.join(''));
}
/** Remplit d'un coup la zone connexe de cases identiques (hors cases protégées) */
function floodFill(x: number, y: number) {
  const rows = cur.floors[floor].map(r => r.split('')),
    from = rows[y][x];
  if (from === tool || PROTECTED.has(from)) return;
  const q: [number, number][] = [[x, y]];
  while (q.length) {
    const [a, b] = q.pop() as [number, number];
    if (a <= 0 || b <= 0 || a >= W - 1 || b >= H - 1 || rows[b][a] !== from) continue;
    rows[b][a] = tool;
    q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  cur.floors[floor] = rows.map(r => r.join(''));
}
/** Applique l'outil à la case sous le pointeur */
function paint(ev: PointerEvent) {
  const r = cv.getBoundingClientRect(),
    x = Math.floor(((ev.clientX - r.left) / r.width) * W),
    y = Math.floor(((ev.clientY - r.top) / r.height) * H);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (tool === SEL) {
    if (!selA || ev.type === 'pointerdown') selA = [x, y];
    selB = [x, y];
  } else if (tool === PASTE) {
    pasteAt(x, y);
  } else if (tool === SW) {
    cur.switches[floor] = { x: x + 0.5, y: y + 0.5 };
  } else {
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) return;
    const old = cur.floors[floor][y][x];
    if (PROTECTED.has(old) || old === tool) return;
    if (fill) {
      floodFill(x, y);
      drawEditor();
      return;
    }
    cur.floors[floor][y] = cur.floors[floor][y].slice(0, x) + tool + cur.floors[floor][y].slice(x + 1);
  }
  drawEditor();
}

const asJson = () =>
  JSON.stringify({ ...cur, name: ($('edName') as unknown as HTMLInputElement).value || cur.name }, null, 1);
const stamp = () => {
  cur.name = ($('edName') as unknown as HTMLInputElement).value.trim() || cur.name;
};
/** Une copie locale a un identifiant propre : le niveau livré n'est jamais écrasé */
const isOwn = () => cur.id.startsWith('local-');

/** Ouvre l'éditeur sur le dernier niveau choisi */
export function openEditor() {
  $('edBox').classList.add('show');
  ($('edTok') as unknown as HTMLInputElement).value = localStorage.getItem('plansocial.ghtoken') || '';
  load(selectedLevelId());
  msg('');
}

cv.addEventListener('pointerdown', e => {
  painting = true;
  if (tool !== SEL) remember();
  cv.setPointerCapture(e.pointerId);
  paint(e);
});
cv.addEventListener('pointermove', e => {
  if (painting && (!fill || tool === SEL) && tool !== PASTE) paint(e);
});
cv.addEventListener('pointerup', () => {
  painting = false;
});
($('edLevel') as unknown as HTMLSelectElement).onchange = e => load((e.target as HTMLSelectElement).value);
$('edCopy').onclick = () => {
  const n = copySelection();
  msg(
    n
      ? n + ' cases copiées : choisissez 📋 Coller puis touchez le coin haut gauche.'
      : 'Sélectionnez d\u2019abord un rectangle avec ⬚ Sélection.'
  );
};
$('edUndo').onclick = () => {
  const s = undo.pop();
  if (s === undefined) return;
  redo.push(snap());
  restore(s);
};
$('edRedo').onclick = () => {
  const s = redo.pop();
  if (s === undefined) return;
  undo.push(snap());
  restore(s);
};
$('edFill').onclick = () => {
  fill = !fill;
  $('edFill').classList.toggle('on', fill);
};
($('edStage') as unknown as HTMLSelectElement).onchange = e => {
  cur.stage = (e.target as HTMLSelectElement).value;
};
$('edDup').onclick = () => {
  stamp();
  cur = cloneLevel(cur);
  cur.id = 'local-' + Date.now().toString(36);
  cur.stage = selectedStageId();
  cur.name = 'Copie de ' + cur.name;
  ($('edName') as unknown as HTMLInputElement).value = cur.name;
  saveLocalLevel(cur);
  buildSelect(cur.id);
  buildStages();
  msg('Copie créée et enregistrée dans ce navigateur : ' + cur.name);
};
$('edSave').onclick = () => {
  stamp();
  if (!isOwn()) {
    msg('Le niveau livré est protégé : faites d’abord « Nouvelle copie ».');
    return;
  }
  saveLocalLevel(cur);
  buildSelect(cur.id);
  msg('Enregistré dans ce navigateur.');
};
$('edUse').onclick = () => {
  stamp();
  if (isOwn()) saveLocalLevel(cur);
  applyLevel(cur);
  $('edBox').classList.remove('show');
  const l = $('edUsed');
  l.textContent = 'Niveau : ' + cur.name;
};
$('edExp').onclick = async () => {
  stamp();
  try {
    await navigator.clipboard.writeText(asJson());
    msg('JSON copié dans le presse-papiers.');
  } catch {
    msg('Copie impossible : autorisez le presse-papiers.');
  }
};
$('edClose').onclick = () => $('edBox').classList.remove('show');

/** Commit du niveau dans le dépôt GitHub (API contents) avec le jeton saisi */
export async function commitLevel(
  def: LevelDef,
  token: string,
  repo = 'lebenoarali1/pse-thegame',
  branch = 'main'
): Promise<string> {
  const path = 'src/levels/' + def.id.replace(/^local-/, 'niveau-') + '.json',
    url = 'https://api.github.com/repos/' + repo + '/contents/' + path,
    h = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
  const body = JSON.stringify({ ...def, id: def.id.replace(/^local-/, 'niveau-') }, null, 1) + '\n';
  const prev = await fetch(url + '?ref=' + branch, { headers: h });
  const sha = prev.ok ? ((await prev.json()) as { sha: string }).sha : undefined;
  const res = await fetch(url, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({
      message: 'Éditeur de niveau : ' + def.name,
      content: btoa(unescape(encodeURIComponent(body))),
      branch,
      sha
    })
  });
  if (!res.ok) throw new Error('GitHub a répondu ' + res.status);
  return path;
}
$('edGit').onclick = async () => {
  stamp();
  if (!isOwn()) {
    msg('Faites d’abord « Nouvelle copie » : le niveau livré ne se commite pas ici.');
    return;
  }
  const token = ($('edTok') as unknown as HTMLInputElement).value.trim();
  if (!token) {
    msg('Saisissez un jeton GitHub avec le droit d’écrire sur le dépôt.');
    return;
  }
  localStorage.setItem('plansocial.ghtoken', token);
  saveLocalLevel(cur);
  msg('Envoi en cours');
  try {
    const p = await commitLevel(cur, token);
    msg('Commit fait : ' + p + '. Faites un git pull.');
  } catch (e) {
    msg('Échec du commit : ' + (e as Error).message);
  }
};
$('bEditor').onclick = openEditor;
