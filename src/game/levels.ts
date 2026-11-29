/** Fichier : Niveaux : liste des niveaux (démo intégrée et copies locales), chargement d'un niveau dans le jeu, export JSON */
import demo from '../levels/demo.json';
import { MAP } from './levelData';
import { SWITCH } from './pcMenu';
import { rebuildFloors, rebuildLights } from './renderFloors';
/** Les cartes des fichiers de niveau font toujours 24 x 14 (la grille de l'étage 14 est générée par le code) */
const LW = 24,
  LH = 14;

/** Un niveau : trois étages de 14 lignes de 24 caractères, et la position des interrupteurs */
export interface LevelDef {
  id: string;
  name: string;
  /** Niveau du jeu auquel ce fond de carte appartient (par défaut : la démo) */
  stage?: string;
  floors: string[][];
  switches: { x: number; y: number }[];
}

const KEY = 'plansocial.levels',
  SEL = 'plansocial.level';
/** Niveaux livrés avec le jeu : tous les fichiers de src/levels, la démo en premier */
const FILES = import.meta.glob('../levels/*.json', { eager: true, import: 'default' }) as Record<
  string,
  LevelDef
>;
export const BUILTIN: LevelDef[] = Object.values(FILES)
  .filter(validLevel)
  .sort((a, b) => (a.id === demo.id ? -1 : b.id === demo.id ? 1 : a.name.localeCompare(b.name)));
/** Un niveau du jeu : la démo sur le parking, puis 20 niveaux (4 sous-sols, RDC, 15 étages) dont aucun n'est encore jouable */
export interface Stage {
  id: string;
  name: string;
  playable: boolean;
  /** Code à saisir pour accéder au niveau (protection légère, côté navigateur) */
  code?: string;
}
export const STAGES: Stage[] = [
  { id: 'demo', name: 'Démo : le parking', playable: true },
  { id: 'bis', name: 'Démo bis : La Liste', playable: true },
  { id: 'cartes', name: 'Cartes de bureaux (10 plans)', playable: true },
  ...[4, 3, 2, 1].map(n => ({ id: 'b' + n, name: 'Sous-sol -' + n, playable: false })),
  { id: 'rdc', name: 'Rez-de-chaussée', playable: false },
  ...Array.from({ length: 15 }, (_, i) => ({ id: 'e' + (i + 1), name: 'Étage ' + (i + 1), playable: false }))
];
/** L'étage 14 est jouable : le pot de départ de Sam, protégé par un code */
{
  const e14 = STAGES.find(s => s.id === 'e14') as Stage;
  e14.name = 'Étage 14 : le pot de départ de Sam';
  e14.playable = true;
  e14.code = '0504';
}
const STAGE_KEY = 'plansocial.stage';
/** Niveau choisi (la démo par défaut) */
export function selectedStageId(): string {
  try {
    const id = localStorage.getItem(STAGE_KEY);
    return STAGES.some(s => s.id === id && s.playable) ? (id as string) : STAGES[0].id;
  } catch {
    return STAGES[0].id;
  }
}
/** Mémorise le niveau choisi */
export function selectStage(id: string) {
  try {
    localStorage.setItem(STAGE_KEY, id);
  } catch {
    /* stockage indisponible */
  }
}
/** Fonds de carte disponibles pour un niveau : les cartes intégrées et les copies de l'éditeur qui lui sont rattachées */
export function mapsFor(stage: string): LevelDef[] {
  return allLevels().filter(m => (m.stage || 'demo') === stage);
}
/** Cases que l'éditeur ne modifie pas : leur position est liée au code (portes, escaliers, gaines, PC, coffre, sortie) */
export const PROTECTED = new Set(['1', '2', '3', '4', 'U', 'N', 'V', 'X', 'T', 'S']);

/** Vérifie qu'un niveau a la bonne forme (3 étages, 14 lignes de 24 caractères) */
export function validLevel(d: unknown): d is LevelDef {
  const l = d as LevelDef;
  return (
    !!l &&
    typeof l.id === 'string' &&
    typeof l.name === 'string' &&
    Array.isArray(l.floors) &&
    l.floors.length === 3 &&
    l.floors.every(
      f => Array.isArray(f) && f.length === LH && f.every(r => typeof r === 'string' && r.length === LW)
    ) &&
    Array.isArray(l.switches) &&
    l.switches.length === 3 &&
    l.switches.every(s => typeof s.x === 'number' && typeof s.y === 'number')
  );
}

/** Copies locales enregistrées dans le navigateur */
export function localLevels(): LevelDef[] {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter(validLevel) : [];
  } catch {
    return [];
  }
}

/** Tous les niveaux disponibles : intégrés puis copies locales */
export function allLevels(): LevelDef[] {
  return [...BUILTIN, ...localLevels()];
}

/** Enregistre ou remplace une copie locale (le niveau intégré n'est jamais écrasé) */
export function saveLocalLevel(d: LevelDef) {
  const rest = localLevels().filter(l => l.id !== d.id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...rest, d]));
  } catch {
    /* stockage indisponible */
  }
}

/** Copie profonde d'un niveau */
export function cloneLevel(d: LevelDef): LevelDef {
  return JSON.parse(JSON.stringify(d)) as LevelDef;
}

/** Charge un niveau dans le jeu : cartes, interrupteurs, sol et lumières */
export function applyLevel(d: LevelDef) {
  for (let f = 0; f < 3; f++)
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) MAP[f][y][x] = d.floors[f][y][x];
  for (let f = 0; f < 3; f++) {
    SWITCH[f].x = d.switches[f].x;
    SWITCH[f].y = d.switches[f].y;
  }
  rebuildLights();
  rebuildFloors();
  try {
    localStorage.setItem(SEL, d.id);
  } catch {
    /* stockage indisponible */
  }
}

/** Identifiant du dernier niveau choisi */
export function selectedLevelId(): string {
  try {
    return localStorage.getItem(SEL) || BUILTIN[0].id;
  } catch {
    return BUILTIN[0].id;
  }
}

/** Charge au démarrage le dernier niveau choisi, s'il existe encore */
export function applySelectedLevel() {
  const d = allLevels().find(l => l.id === selectedLevelId());
  if (d && d.id !== BUILTIN[0].id) applyLevel(d);
}

/** Niveau courant tel que dessiné dans la carte du jeu */
export function currentLevel(name: string, id: string): LevelDef {
  return {
    id,
    name,
    floors: MAP.map(f => f.map(r => r.join(''))),
    switches: SWITCH.map(s => ({ x: s.x, y: s.y }))
  };
}
