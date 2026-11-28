/** Fichier : Magasin d'état partagé entre tous les modules (ST) */
// État partagé modifiable depuis plusieurs modules.
import type { Store } from './types';

export const ST: Store = {} as Store;
/** Mode god avec conditions des pouvoirs levées : costume et connexion à un PC ne sont plus exigés */
export const condFree = () => !!ST.god && !!ST.godCond;
