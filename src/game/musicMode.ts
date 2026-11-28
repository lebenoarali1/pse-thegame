/** Fichier : Choix de l'ambiance musicale selon la situation (logique pure, testée à part) */
/** Intensité de la musique selon la situation (E7-6). Logique pure, testée à part. */
export type Mode = 'calm' | 'tension' | 'chase' | 'disco';
export interface Situation {
  chase: boolean;
  maxDet: number;
  alert: boolean;
  left: number;
}
/** Choisit l'ambiance musicale (calme, tension, poursuite, disco) */
export function musicMode(s: Situation): Mode {
  if (s.chase) return 'chase';
  if (s.alert || s.maxDet > 0.12 || s.left < 60) return 'tension';
  return 'calm';
}
