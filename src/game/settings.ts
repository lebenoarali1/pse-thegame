/** Fichier : Réglages du joueur (niveaux de difficulté, options) mémorisés dans le navigateur */
import { setTL } from './state';
import { CMAP } from './utils';

/** Tableau unique des réglages de difficulté (E1-3). Le niveau choisi est mémorisé dans le navigateur (E5-4). */
export interface Diff {
  n: string;
  TL: number;
  detect: number;
  desc: string;
}
export const DIFFS: Record<string, Diff> = {
  stagiaire: { n: 'Stagiaire', TL: 720, detect: 0.8, desc: '12 min de jeu, gardes plus distraits' },
  cadre: { n: 'Cadre', TL: 600, detect: 1, desc: '10 min de jeu, réglage de référence' },
  directeur: { n: 'Directeur', TL: 480, detect: 1.25, desc: '8 min de jeu, gardes plus vigilants' }
};
export const DIFF_ORDER = ['stagiaire', 'cadre', 'directeur'];

export interface Settings {
  diff: string;
  cones: boolean;
  muted: boolean;
  music: number;
  sfx: number;
  /** Taille du texte : 0 normal, 1 grand, 2 très grand */
  text: number;
  /** Contraste élevé */
  contrast: boolean;
  /** Animations et flashs réduits */
  calm: boolean;
  /** Sous-titres visuels des sons importants */
  captions: boolean;
}
const KEY = 'plansocial.settings';
const DEFAULTS: Settings = {
  diff: 'cadre',
  cones: true,
  muted: false,
  music: 0.6,
  sfx: 1,
  text: 0,
  contrast: false,
  calm: false,
  captions: false
};

/** Lit les réglages enregistrés */
function load(): Settings {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Settings>;
    return {
      diff: typeof o.diff === 'string' && o.diff in DIFFS ? o.diff : DEFAULTS.diff,
      cones: typeof o.cones === 'boolean' ? o.cones : DEFAULTS.cones,
      muted: typeof o.muted === 'boolean' ? o.muted : DEFAULTS.muted,
      music: typeof o.music === 'number' ? Math.min(1, Math.max(0, o.music)) : DEFAULTS.music,
      sfx: typeof o.sfx === 'number' ? Math.min(1, Math.max(0, o.sfx)) : DEFAULTS.sfx,
      captions: o.captions === true,
      text: o.text === 1 || o.text === 2 ? o.text : 0,
      contrast: o.contrast === true,
      calm:
        o.calm === true ||
        (typeof matchMedia === 'function' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches &&
          o.calm !== false)
    };
  } catch {
    return { ...DEFAULTS };
  }
}
export const SET: Settings = load();
/** Enregistre les réglages */
export function saveSettings(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(SET));
  } catch {
    /* stockage indisponible */
  }
}
/** Applique les réglages d'accessibilité (classes sur le corps de la page) et met à jour les libellés du menu */
export function applyA11y(): void {
  const b = document.body.classList;
  b.toggle('txt1', SET.text === 1);
  b.toggle('txt2', SET.text === 2);
  b.toggle('hc', SET.contrast);
  b.toggle('calm', SET.calm);
  b.toggle('caps', SET.captions);
  const set = (id: string, t: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t;
  };
  set('mText', 'Taille du texte : ' + ['normale', 'grande', 'très grande'][SET.text]);
  set('mContrast', 'Contraste élevé : ' + (SET.contrast ? 'oui' : 'non'));
  set('mCaps', 'Sous-titres des sons : ' + (SET.captions ? 'oui' : 'non'));
  set('mCalm', 'Animations et flashs réduits : ' + (SET.calm ? 'oui' : 'non'));
}
/** Difficulté courante */
export function curDiff(): Diff {
  return DIFFS[SET.diff];
}
/** Applique une difficulté */
export function applyDiff(): void {
  /* une mission peut fixer sa durée de référence (réglage Cadre) ; la difficulté l'allonge ou la raccourcit */
  const lim = CMAP?.mission?.limit || 0;
  setTL(lim ? Math.round((lim * curDiff().TL) / DIFFS.cadre.TL) : curDiff().TL);
}
/** Passe à la difficulté suivante */
export function nextDiff(): void {
  SET.diff = DIFF_ORDER[(DIFF_ORDER.indexOf(SET.diff) + 1) % DIFF_ORDER.length];
  applyDiff();
  saveSettings();
}
