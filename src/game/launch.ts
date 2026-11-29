/** Fichier : Lancement d'une carte livrée (Démo bis, cartes de bureaux) et retour à la démo : copie de jeu, drapeau de session, rechargement de la page */
import { PLAY_ID, savePlayCopy } from './maps';
import { shippedMaps } from './mapTemplates';
import { tooBig } from './customLevel';

/** Identifiant de la carte livrée de la Démo bis */
export const BIS_ID = 'file-scenario-demo-bis';
/** Lance une carte livrée : la page se recharge directement sur la carte ; renvoie la phrase d'explication si c'est impossible, sinon une chaîne vide */
export function launchShipped(id: string): string {
  const m = shippedMaps(true).find(x => x.id === id);
  if (!m) return 'Carte introuvable.';
  const big = tooBig(m);
  if (big) return big;
  if (!savePlayCopy(m)) return 'Enregistrement impossible : stockage plein.';
  try {
    sessionStorage.setItem('plansocial.custom', PLAY_ID);
  } catch {
    return 'Stockage de la session indisponible.';
  }
  location.hash = '#novid';
  location.reload();
  return '';
}
/** Quitte la carte jouée : la page se recharge sur la démo */
export function leaveMap() {
  try {
    sessionStorage.removeItem('plansocial.custom');
  } catch {
    /* stockage indisponible */
  }
  location.reload();
}
