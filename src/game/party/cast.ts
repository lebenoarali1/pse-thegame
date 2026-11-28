/** Fichier : Invités du pot de départ de Sam : 8 managers (dont Nico) et 17 collègues (dont Sam et Léa), leur coin de départ et leur répliques */
import type { Enemy, EnemyFactory } from '../types';

/** Un invité : id, nom, manager ou non, coin de départ, rayon d'errance et rôle particulier */
export interface GuestDef {
  id: string;
  name: string;
  mgr: boolean;
  x: number;
  y: number;
  roam: number;
  role?: 'sam' | 'lea' | 'nico';
  /** Tolérance à l'alcool : plus c'est haut, plus il boit avant d'être saoul */
  tol: number;
}

export const GUESTS: GuestDef[] = [
  /* managers : le rôle se lit sur la tenue et sur l'étiquette jusqu'à l'acte 3 */
  { id: 'nico', name: 'Nico', mgr: true, x: 31.5, y: 35.5, roam: 0, role: 'nico', tol: 1 },
  { id: 'patrick', name: 'Patrick', mgr: true, x: 7.5, y: 5.5, roam: 3, tol: 1 },
  { id: 'sandrine', name: 'Sandrine', mgr: true, x: 30.5, y: 12.5, roam: 4, tol: 1.1 },
  { id: 'thierry', name: 'Thierry', mgr: true, x: 4.5, y: 16.5, roam: 3, tol: 0.9 },
  { id: 'valerie', name: 'Valérie', mgr: true, x: 33.5, y: 25.5, roam: 3, tol: 1 },
  { id: 'gerard', name: 'Gérard', mgr: true, x: 45.5, y: 10.5, roam: 4, tol: 1.2 },
  { id: 'evelyne', name: 'Évelyne', mgr: true, x: 22.5, y: 37.5, roam: 2, tol: 1 },
  { id: 'bertrand', name: 'Bertrand', mgr: true, x: 36.5, y: 35.5, roam: 2, tol: 0.9 },
  /* collègues */
  { id: 'sam', name: 'Sam', mgr: false, x: 20.5, y: 12.5, roam: 4, role: 'sam', tol: 1.5 },
  { id: 'lea', name: 'Léa', mgr: false, x: 14.5, y: 29.5, roam: 3, role: 'lea', tol: 1 },
  { id: 'lucie', name: 'Lucie', mgr: false, x: 18.5, y: 10.5, roam: 4, tol: 1 },
  { id: 'hugo', name: 'Hugo', mgr: false, x: 23.5, y: 14.5, roam: 4, tol: 1 },
  { id: 'karim', name: 'Karim', mgr: false, x: 6.5, y: 12.5, roam: 4, tol: 1 },
  { id: 'dylan', name: 'Dylan', mgr: false, x: 12.5, y: 5.5, roam: 3, tol: 1.2 },
  { id: 'nadine', name: 'Nadine', mgr: false, x: 28.5, y: 6.5, roam: 3, tol: 1 },
  { id: 'yanis', name: 'Yanis', mgr: false, x: 33.5, y: 8.5, roam: 3, tol: 1 },
  { id: 'chloe', name: 'Chloé', mgr: false, x: 5.5, y: 22.5, roam: 3, tol: 1 },
  { id: 'antoine', name: 'Antoine', mgr: false, x: 12.5, y: 27.5, roam: 3, tol: 1 },
  { id: 'ines', name: 'Inès', mgr: false, x: 24.5, y: 27.5, roam: 2, tol: 1 },
  { id: 'malik', name: 'Malik', mgr: false, x: 35.5, y: 25.5, roam: 3, tol: 1 },
  { id: 'julie', name: 'Julie', mgr: false, x: 46.5, y: 28.5, roam: 4, tol: 1 },
  { id: 'theo', name: 'Théo', mgr: false, x: 49.5, y: 8.5, roam: 4, tol: 1 },
  { id: 'sofia', name: 'Sofia', mgr: false, x: 43.5, y: 20.5, roam: 4, tol: 1 },
  { id: 'romain', name: 'Romain', mgr: false, x: 6.5, y: 35.5, roam: 3, tol: 1 },
  { id: 'anais', name: 'Anaïs', mgr: false, x: 26.5, y: 36.5, roam: 2, tol: 1 }
];

/** Crée les invités avec la fabrique d'ennemis du moteur : ils ne guettent personne (champ de vision nul) */
export function makeGuests(E: EnemyFactory): Enemy[] {
  return GUESTS.map(g =>
    E(g.id, g.name, g.mgr ? 'manager' : 'employe', 0, g.x, g.y, {
      calm: true,
      fov: 1,
      range: 0.1,
      sp: 1.1,
      guest: {
        mgr: g.mgr,
        role: g.role || '',
        drunk: 0,
        rapport: 0,
        leaving: false,
        roamAt: 2 + Math.random() * 6,
        roam: g.roam,
        go: ''
      }
    })
  );
}

/** Sensibilité des héros à l'alcool (Kévin supporte mal, Max bien) */
export const HTOL: Record<string, number> = { kevin: 1.6, nadege: 1, marc: 0.9, jordan: 0.7 };
/** Habileté au beer pong (largeur de la zone verte) */
export const HSKILL: Record<string, number> = { kevin: 0.9, nadege: 1.05, marc: 1, jordan: 1.1 };

/** Coefficient de tolérance d'un invité (1 par défaut) */
export const tolOf = (id: string) => GUESTS.find(g => g.id === id)?.tol ?? 1;

/** Réponses des héros qui parlent : une par héros, tirées au sort */
export const HERO_SAY: Record<string, string[]> = {
  kevin: ['Salut ! Je suis le stagiaire. Enfin, un stagiaire.', 'Vous avez vu Sam ? Il a du charisme.'],
  nadege: ['Il paraît que ça va dégénérer. Je prends des notes.', 'Je ne dis rien. Je regarde.'],
  marc: ['Vous permettez que je vous fasse un toast ?', 'La soirée est réussie, non ? Dites oui.'],
  jordan: [
    'Je vous ressers ? Je suis de la maison.',
    "Ne bougez pas, j'essuie après vous.",
    "Je nettoie ici depuis six ans. Vous ne vous souvenez pas de moi, c'est normal."
  ]
};

/** Répliques des managers avant d'avoir parlé (refus) et après (ils trinquent) */
export const MGR_REFUSE = [
  'Je ne bois pas en service. Ça se voit, non ?',
  'Pas maintenant. Je suis en pleine réflexion stratégique.',
  "Boire avec les subordonnés ? C'est contraire à mon plan de carrière.",
  'On se connaît ? Présentez-vous avant de me tendre un verre.'
];
export const MGR_ACCEPT = [
  'Bon. Un seul. Pour Sam.',
  'Allez, à la santé de ceux qui restent.',
  'Vous êtes sympathique, vous. Servez-moi.',
  "Je ne dirai pas non. Je ne dirai rien non plus, c'est off."
];
export const MGR_TALK = [
  'Sam va nous manquer. Moi, un peu moins que le budget.',
  "Quinze ans dans la maison. Ça ne s'arrose pas, ça se noie.",
  "Tout le monde me croit froid. En fait, c'est la clim.",
  'Je vais être clair : je ne suis pas clair.',
  "Un pot de départ, c'est un comité de pilotage avec des chips.",
  "Je suis venu pour l'ambiance. Je repars avec un plan d'action."
];
export const STAFF_TALK = [
  'Sam nous quitte pour une boîte avec un baby-foot. Traître.',
  'Il y a des chips ? Il y a des chips. Tout va bien.',
  "J'ai dit à mon manager ce que je pensais. Dans ma tête.",
  'On joue au beer pong plus tard. Je suis excellent. Sobre, moins.',
  "Le gâteau est au rayon « surgelés » depuis mardi. C'est le charme de la maison.",
  "J'ai vérifié : le pot de départ est dans le budget. La vodka, c'est « fournitures »."
];
export const DRUNK_SAY = [
  'Hips !',
  "Je t'aime bien, toi. Tu ressembles à quelqu'un.",
  'Le sol bouge. Ou alors, le bureau.',
  'Encore un ? Encore un.',
  'Je dirige. Je dirige très bien.',
  'Je vais être transparent : je vois deux Sam, et ils sont tous les deux mieux payés.',
  'Si on faisait un point ? Là. Sur la table. Avec les gobelets.'
];
