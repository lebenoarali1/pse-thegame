/** Fichier : Sauvegarde et chargement de la partie dans le navigateur (localStorage, versionnée) */
// Sauvegarde persistante (localStorage) : une seule partie rapide, versionnée.
const KEY = 'plansocial.save';
/** À incrémenter si le format de GameState change de façon incompatible. */
export const SAVE_FORMAT = 2;

interface Saved {
  v: number;
  at: number;
  json: string;
}

/** Écrit la sauvegarde dans le navigateur */
export function writeSave(json: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: SAVE_FORMAT, at: Date.now(), json } satisfies Saved));
  } catch {
    /* stockage indisponible : la sauvegarde reste en mémoire */
  }
}

/** Renvoie la sauvegarde si elle existe et si son format est compatible. */
export function readSave(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as Saved;
    return o.v === SAVE_FORMAT && typeof o.json === 'string' ? o : null;
  } catch {
    return null;
  }
}

/** Efface la sauvegarde */
export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* sans effet */
  }
}

const HKEY = 'plansocial.hints';
/** Lit les indices déjà vus */
function readHints(): string[] {
  try {
    const a = JSON.parse(localStorage.getItem(HKEY) || '[]') as unknown;
    return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
/** Vrai si l'astuce a déjà été montrée à ce joueur. */
export const hintSeen = (id: string): boolean => readHints().includes(id);
/** Marque un indice comme vu */
export function markHint(id: string): void {
  try {
    localStorage.setItem(HKEY, JSON.stringify([...new Set([...readHints(), id])]));
  } catch {
    /* sans effet */
  }
}
/** Réinitialise les indices vus */
export function resetHints(): void {
  try {
    localStorage.removeItem(HKEY);
  } catch {
    /* sans effet */
  }
}
