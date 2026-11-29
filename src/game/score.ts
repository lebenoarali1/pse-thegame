/** Fichier : Score de fin de partie (temps, discrétion, équipe) et classement local des 5 meilleurs scores */
import { ST } from './store';
import { TL } from './state';
import { curDiff } from './settings';

const KEY = 'plansocial.scores';
export interface Score {
  total: number;
  time: number;
  discretion: number;
  team: number;
  /** Bonus de mission (objectifs facultatifs), 0 hors mission */
  bonus: number;
  grade: string;
  diff: string;
  at: number;
}

/**
 * Calcule le score : temps restant (500), discrétion (300, moins 60 par alerte et 15 par garde assommé), équipe (50 par personnage recruté).
 * Sur une carte à objectifs bonus : temps 400, discrétion 250, équipe (50 par héros encore en jeu), bonus 150 au prorata des objectifs faits.
 */
export function computeScore(bonus?: { done: number; total: number }): Score {
  const left = Math.max(0, TL - ST.S.t),
    st = ST.S.stats || { alerts: 0, ko: 0 },
    mission = !!bonus && bonus.total > 0;
  const time = Math.round((left / TL) * (mission ? 400 : 500)),
    discretion = Math.max(0, (mission ? 250 : 300) - 60 * st.alerts - 15 * st.ko),
    team = 50 * (bonus ? ST.S.chars.filter(c => !c.out) : ST.S.chars.filter(c => c.joined)).length,
    bon = mission ? Math.round((150 * bonus!.done) / bonus!.total) : 0,
    total = time + discretion + team + bon,
    grade = total >= 900 ? 'S' : total >= 750 ? 'A' : total >= 550 ? 'B' : total >= 350 ? 'C' : 'D';
  return { total, time, discretion, team, bonus: bon, grade, diff: curDiff().n, at: Date.now() };
}

/** Lit le classement enregistré dans le navigateur */
export function readScores(): Score[] {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

/** Ajoute un score, garde les 5 meilleurs et renvoie le rang obtenu (1 à 5, 0 si hors classement) */
export function saveScore(s: Score): number {
  const all = [...readScores(), s].sort((a, b) => b.total - a.total).slice(0, 5);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* stockage indisponible : le classement n'est pas conservé */
  }
  return all.indexOf(s) + 1;
}

/** Texte du score et du classement pour l'écran de fin */
export function scoreText(s: Score, rank: number): string {
  const top = readScores()
    .map((x, i) => i + 1 + '. ' + x.total + ' (' + x.grade + ', ' + x.diff + ')')
    .join(' · ');
  return (
    'Score ' +
    s.total +
    ' / 1000, note ' +
    s.grade +
    '. Temps ' +
    s.time +
    ' + discrétion ' +
    s.discretion +
    ' + équipe ' +
    s.team +
    (s.bonus ? ' + bonus ' + s.bonus : '') +
    '. ' +
    (rank ? 'Classement local : ' + rank + 'e. ' : '') +
    'Meilleurs : ' +
    top
  );
}

/** Meilleur score par carte jouée (identifiant de la carte), mémorisé dans le navigateur */
const REC = 'plansocial.records';
export interface BestScore {
  total: number;
  grade: string;
  at: number;
}
export function readRecords(): Record<string, BestScore> {
  try {
    const o = JSON.parse(localStorage.getItem(REC) || '{}');
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
}
/** Enregistre le score d'une carte si c'est le meilleur ; renvoie l'ancien record (null si c'est la première partie) et si le record est battu */
export function saveRecord(id: string, s: Score): { prev: BestScore | null; best: boolean } {
  const all = readRecords(),
    prev = all[id] || null,
    best = !prev || s.total > prev.total;
  if (best) {
    all[id] = { total: s.total, grade: s.grade, at: s.at };
    try {
      localStorage.setItem(REC, JSON.stringify(all));
    } catch {
      /* stockage indisponible : le record n'est pas conservé */
    }
  }
  return { prev, best };
}
