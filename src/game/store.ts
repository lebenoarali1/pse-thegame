/** Fichier : Magasin d'état partagé entre tous les modules (ST) */
// État partagé modifiable depuis plusieurs modules.
import type { Store } from './types';

export const ST: Store = {} as Store;
