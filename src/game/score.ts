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
  grade: string;
  diff: string;
  at: number;
}

/** Calcule le score : temps restant (500), discrétion (300, moins 60 par alerte et 15 par garde assommé), équipe (50 par personnage recruté) */
export function computeScore(): Score {
  const left = Math.max(0, TL - ST.S.t),
    st = ST.S.stats || { alerts: 0, ko: 0 };
  const time = Math.round((left / TL) * 500),
    discretion = Math.max(0, 300 - 60 * st.alerts - 15 * st.ko),
    team = 50 * ST.S.chars.filter(c => c.joined).length,
    total = time + discretion + team,
    grade = total >= 900 ? 'S' : total >= 750 ? 'A' : total >= 550 ? 'B' : total >= 350 ? 'C' : 'D';
  return { total, time, discretion, team, grade, diff: curDiff().n, at: Date.now() };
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
    '. ' +
    (rank ? 'Classement local : ' + rank + 'e. ' : '') +
    'Meilleurs : ' +
    top
  );
}
