/** Fichier : Textes du jeu : dialogues, bandeaux de la vidéo, répliques des personnages et des ennemis */
import { ST } from './store';
import type { DlgStep, Point } from './types';
/* Textes du jeu : humour, dialogues, bavardages. Modifiable sans toucher aux règles */
export const BRK_SAY = [
  'Une clope ? Allez, cinq minutes. Mon burn-out attendra.',
  'Chut, le DG ne doit pas savoir que je prends ma pause légale.',
  'Ça fait du bien, un plan social, ça vide les bureaux.',
  'Tu crois que je suis sur la liste ? Moi aussi, je suis un coût.',
  'Sur mon contrat, il est écrit \"vigilance\". Pas \"loyauté\".'
];

export const BAR = [
  'Disruptons votre verticale, ensemble.',
  "Je vous offre une opportunité d'engagement.",
  "Votre silo est un écosystème qui s'ignore.",
  "Le churn, c'est de l'amour qui s'en va.",
  'Pensons out of the box, dans le budget.',
  'Soyons transparents : je ne sais plus.',
  'Votre ROI, le Retour sur Ma Parole.',
  'Un point rapide ? Quarante minutes.',
  'Pas un problème : une opportunité de problème.',
  "Confiance : j'ai lu un livre sur le sujet.",
  "L'agilité, c'est pareil, mais en sprint."
];

export const BAR_R = [
  'Hum. Oui. Je note.',
  'Rien compris, mais passionnant.',
  'Vous avez un support ?',
  'Mmh. Mmh. Mmh.',
  "À mon manager. Qui ne m'écoute pas.",
  'En français, peut-être ?',
  "D'accord. Et concrètement ?",
  'Je fais semblant de réfléchir.'
];

/** Répliques d'ambiance selon l'avancement de la soirée et les événements (E7-5) */
export const CHAT_DEBUT = [
  '17h50, la journée est presque finie.',
  'Encore dix minutes et je pars. Ou pas.',
  "On dirait qu'il y a une annonce, ce soir.",
  'Le café est froid et le Wi-Fi aussi.',
  'Vendredi 17h45 : le moment où on ouvre ses mails avec une boule au ventre.'
];
export const CHAT_SOIR = [
  "Tu as vu l'invitation de 18h ? Sans ordre du jour.",
  'Les RH sont dans les couloirs. Mauvais signe.',
  'Je range mon bureau, au cas où.',
  'On parle de réorganisation. Ça veut dire quoi, déjà ?',
  "Quand un manager dit « on se voit à 18h », ce n'est jamais pour un pot."
];
export const CHAT_PLAN = [
  '18h approche. Personne ne regarde son téléphone, tout le monde le regarde.',
  'Les cartons arrivent demain, paraît-il.',
  'Si je suis dans la liste, je veux au moins mon pot de départ.',
  "Respire, c'est juste un plan social.",
  "J'ai déjà réservé ma place à Pôle emploi. Il paraît que la salle d'attente est mieux chauffée."
];
export const CHAT_NOIR = [
  'Encore une coupure de courant. Ça sent le plan social.',
  "Qui a éteint ? Les économies d'énergie, déjà ?",
  "Je n'y vois rien. C'est nouveau, ce management.",
  'Dans le noir, tout le monde a la même valeur ajoutée.'
];
export const CHAT: Record<string, string[]> = {
  vigile: [
    'Rien à signaler. Comme toujours.',
    'On m\'a dit \"sécurité renforcée\". Pas \"effectifs\".',
    'Mon badge fonctionne encore. Pour combien de temps ?',
    "Si j'entends un bruit, je vais voir. Si j'en entends deux, je vais voir un peu plus vite."
  ],
  manager: [
    'On va réorganiser tout ça.',
    "Pas de budget, mais beaucoup d'attentes.",
    "Je ne vous mets pas la pression, je vous l'explique.",
    "Ce n'est pas un licenciement, c'est une opportunité."
  ],
  beaugosse: ['Je ne suis pas payé pour réfléchir.', 'Je fais de la sécurité. Et du sport.'],
  drh: ["Je ne licencie pas, j'accompagne.", "Le bien-être au travail, c'est ma priorité. Après le chiffre."],
  assistante: [
    'Tout est sous contrôle. Et sous mon bureau.',
    "Le DG n'est pas là. Il est en réunion, comme toujours."
  ],
  dg: ["Les effectifs sont ma variable d'ajustement.", "Mon coffre est un coffre. Il n'y a rien dedans."]
};

/** Étapes d'introduction du dialogue de recrutement */
export function introSteps() {
  return [
    { w: 'nadege', t: 'Tiens, le petit. Toi aussi, tu as reçu le mail ?' },
    {
      w: 'kevin',
      t: "« Point d'étape sur l'évolution des effectifs », 18h, salle de réunion. C'est une bonne nouvelle ?"
    },
    {
      w: 'nadege',
      t: "« Évolution des effectifs » : les effectifs évoluent vers la sortie. Dans un quart d'heure, plus de badge ni de mutuelle."
    },
    { w: 'nadege', t: "Au fait, tu as quel âge, déjà ? Je n'ai jamais osé demander." },
    {
      w: 'kevin',
      t: 'Que répond Kévin ?',
      ch: [
        {
          t: 'Ça ne se demande pas à un stagiaire.',
          fx: () => {
            ST.S.age = 0;
          },
          r: [{ w: 'nadege', t: "Un mystère. J'adore. On le gardera pour le générique." }]
        },
        {
          t: 'Sept ans.',
          fx: () => {
            ST.S.age = 7;
          },
          r: [
            {
              w: 'nadege',
              t: "Sept ans. Ça explique la gratification : en argent de poche, c'est presque correct."
            }
          ]
        },
        {
          t: 'Soixante-dix-sept ans.',
          fx: () => {
            ST.S.age = 77;
          },
          r: [
            {
              w: 'nadege',
              t: "Un stagiaire senior ! Tu as connu la disquette. Et le mot de passe sur post-it, c'était toi."
            }
          ]
        }
      ]
    },
    {
      w: 'nadege',
      t: "Au 2e étage, le coffre du DG. Vasseur y planque un dossier qui peut le couler. C'est notre assurance emploi. Moi, l'informatique. Toi, tu te faufiles."
    },
    { w: 'kevin', t: "On n'est que deux ?" },
    {
      w: 'nadege',
      t: 'Djibril pleure en salle de réunion au 1er, en faisant semblant de répéter un pitch. Max, notre homme de ménage, est aux toilettes du 1er, téléphone en main. À quatre, une équipe. À deux, un pot de départ.'
    },
    {
      w: 'nadege',
      t: "Les vigiles ne doivent pas nous voir. Toi, tu jettes un gobelet : un vigile qui nettoie ne surveille rien. Moi, une clope à l'autre : un vigile qui fume non plus. Ensuite, je pirate le portillon bleu. Tu cours."
    },
    {
      w: 'nadege',
      t: "Le plan. Un : chercher Djibril et Max au 1er. Deux : le code du coffre, sur le serveur ou dans la poche du DG. Trois : tu passes par la gaine ouvrir le coffre. Quatre : sortie par l'ascenseur de service. Les étapes sont en haut à gauche. Il est 17h45, on a quinze minutes."
    }
  ];
}

export const RECRUIT: Record<string, () => DlgStep[]> = {
  marc: () => [
    {
      w: 'marc',
      t: "*renifle* Ne regardez pas ! Je répétais mon discours de départ. Il est si beau que j'en pleure. Enfin, le mascara."
    },
    { w: '$', t: 'On est virés à 18h, Djibril.' },
    {
      w: 'marc',
      t: 'Je sais. Moi, je dis « opportunité de rebond », mais mon corps dit « cinq mouchoirs en dix minutes ».'
    },
    {
      w: '$',
      t: 'Que lui dire ?',
      ch: [
        {
          t: 'On a besoin de ton baratin pour piquer un truc au DG.',
          r: [{ w: 'marc', t: "Un coup de force ? J'adore, ça fait start-up. Je suis des vôtres." }]
        },
        {
          t: 'Il y a un buffet gratuit au 2e étage.',
          r: [
            {
              w: 'marc',
              t: 'Un buffet ?! Il fallait commencer par là. Je prends la cravate des buffets, celle qui résiste au houmous.'
            }
          ]
        },
        {
          t: "Tu peux te faire passer pour n'importe qui ?",
          r: [
            { w: 'marc', t: "Manager, vigile, ce que tu veux, si on me prête la tenue. C'est ma spécialité." }
          ]
        }
      ]
    },
    {
      w: 'marc',
      t: 'Deux conseils : je ne cours jamais, ça froisse le costume. Et je ne baratine pas la DRH, elle a lu mon CV.'
    },
    {
      w: 'marc',
      t: "Pour le code : la tenue d'un manager assommé, puis je fais parler la manageuse en chef. Personne ne l'écoute depuis 2017."
    }
  ],
  jordan: () => [
    {
      w: 'jordan',
      t: "Hein ? Ah, c'est vous. Je finis mon niveau. Oui, aux toilettes : le seul endroit calme de l'immeuble."
    },
    { w: '$', t: 'On est virés à 18h, Max.' },
    {
      w: 'jordan',
      t: 'Cool, je ne nettoierai plus les toilettes du 2. Ils devront le faire eux-mêmes. Ça, je veux voir.'
    },
    {
      w: '$',
      t: 'Que lui dire ?',
      ch: [
        {
          t: "Tu as les clés de l'immeuble, non ?",
          r: [
            {
              w: 'jordan',
              t: "Celles des étages 0 et 1. Au-dessus, personne ne m'a rien confié. Par principe."
            }
          ]
        },
        {
          t: 'On va se venger du DG.',
          r: [
            { w: 'jordan', t: "Se venger, c'est fatigant. Mais pour Vasseur, je veux bien faire un effort." }
          ]
        },
        {
          t: 'Il y a un canapé tout neuf au rez-de-chaussée.',
          r: [{ w: 'jordan', t: "Un canapé ? J'arrive. Enfin, j'arrive, c'est un grand mot." }]
        }
      ]
    },
    {
      w: 'jordan',
      t: 'Personne ne regarde un mec à la serpillère. Aux étages 0 et 1, je suis invisible. Sauf devant la machine à café.'
    },
    {
      w: 'jordan',
      t: 'Autre option : le DG sort pour sa visite hebdomadaire. Je lui tombe dessus et je prends le post-it. Il se défend : cinq coups à enchaîner sans se tromper.'
    }
  ]
};

export const VCAP = [
  [2.4, 5.2, 'Dans un monde en guerre.'],
  [5.2, 8, "Quatre héros d'élite."],
  [8, 10.4, 'Un seul objectif : la victoire, brique par brique.']
];

export const VCARD = [
  {
    id: 'kevin',
    n: 'KÉVIN',
    r: 'Stagiaire',
    q: 'Stagiaire depuis trois ans, payé en exposition.',
    p: ["Gaine d'aération", "Lancer d'objets"],
    f: 'Repéré, il est viré sur-le-champ.',
    c: '#ffa23a'
  },
  {
    id: 'nadege',
    n: 'NADIA',
    r: 'Technicienne SI',
    q: 'Connaît tous les mots de passe, le vôtre compris.',
    p: ['Piratage', 'Pause clope'],
    f: 'Perd ses moyens devant un beau gosse en polo.',
    c: '#b57bff'
  },
  {
    id: 'marc',
    n: 'DJIBRIL',
    r: 'Commercial',
    q: 'Vend du vent depuis douze ans, avec slides.',
    p: ['Déguisement', 'Baratin'],
    f: 'Ne court jamais : ça froisse le costume.',
    c: '#4c8dff'
  },
  {
    id: 'jordan',
    n: 'MAX',
    r: 'Entretien',
    q: 'Invisible : personne ne regarde celui qui passe la serpillère.',
    p: ['Assommer', 'Planquer au chariot'],
    f: "Une machine à café, et il s'arrête net.",
    c: '#4fd1c5'
  }
];

export const CLEAN_SAY = [
  'Encore un gobelet ! Ces stagiaires, je vous jure.',
  'Qui jette ça par terre ? Une gratification, ça ne se mérite pas ?',
  'Je suis vigile, pas femme de ménage. Mais bon.',
  'Un gobelet. Voilà ce qui arrive sans plan de formation.'
];
export const COF_SAY = [
  'Le café de la cafétéria est le seul avantage du contrat.',
  'Un expresso, ça fait oublier le plan social.',
  'Tu as vu la liste ? Moi non. Je préfère ne pas savoir.',
  "Ce café n'a pas de nom, comme nos postes.",
  'Un café. Un gobelet. Je commence à voir un schéma.',
  "Il paraît qu'un stagiaire se promène avec des gobelets. Moi, je dis que c'est un syndicat."
];
export const SMS_SAY = [
  "Le serveur est en panne ? Moi, je n'ai touché à rien.",
  'Qui a écrit ce SMS ? Le numéro est interne.',
  "On a tous reçu le même message. C'est louche, ou c'est la DSI.",
  'Je redémarre tout. Ça marche une fois sur deux.',
  "Un SMS de la DSI à 17h50 un vendredi. Je préfère ne pas l'ouvrir."
];
export const TALK: Record<string, string[]> = {
  lucie: [
    "Chut, je fais semblant de travailler. C'est épuisant.",
    "Les licenciements ? Je n'ai rien entendu. Je ne suis pas payée pour entendre.",
    "Prenez un café, ici c'est la seule chose que la direction ne compte pas."
  ],
  hugo: [
    'Je suis technicien. Je répare des choses que personne ne comprend, y compris moi.',
    'Le serveur ? Ne le touchez pas, il est fragile. Comme moi le lundi.',
    'Si vous cherchez la sortie, elle est à droite de ma démission.'
  ],
  karim: [
    "Mon PC met 12 minutes à démarrer. Je l'allume en arrivant et je déjeune.",
    'Vous avez un badge ? Moi, plus pour longtemps, apparemment.',
    "Je ne dirai rien, mais je note tout. Pour mes prud'hommes."
  ]
};
export const TALK_R: Record<string, string[]> = {
  kevin: [
    'Euh, bonjour. Je suis le stagiaire.',
    'Vous avez déjà vu un stagiaire embauché ?',
    'Je cherche mon tuteur. Il est parti en 2019.'
  ],
  nadege: [
    'Joli écran. Dommage pour le mot de passe.',
    'Je ne suis pas de la DSI, je suis de la bonne DSI.',
    'Votre WiFi est pourri, je dis ça pour vous.'
  ],
  marc: [
    "Écoutez, j'ai une offre irrésistible.",
    'Entre nous, vous méritez mieux que cette entreprise.',
    'Je vous vends du rêve, à crédit.'
  ],
  jordan: [
    'Ouais. Je passe nettoyer. Enfin, je passe.',
    "Pas de souci, je n'ai rien vu.",
    "Je suis là pour le ménage. Les corbeilles, c'est mon pouvoir."
  ]
};
export const PC_SAY = [
  'Mot de passe : Azerty123. Le DG est un visionnaire.',
  'Quarante mails non lus, dont « Plan social : rien à signaler ».',
  'Dossier « Stratégie 2026 » : un tableau Excel de trois cellules.',
  'Historique : « comment se faire licencier avec la prime ». Pas le premier.',
  "Fond d'écran : le DG au ski. Casque de ski, sourire de requin.",
  'Corbeille : « Liste_effectifs_V12_FINALE_vraiment.xlsx ». La V13 sort à 18h.'
];

/** Astuces affichées une seule fois, au premier usage (clé = id de pouvoir ou événement). */
export const HINTS: Record<string, string> = {
  disco:
    "Disco : tout l'étage danse 10 secondes, les danseurs ne patrouillent plus. Option du menu PC de Nadia.",
  photo: "Photo de groupe : tout l'étage pose 3 secondes et ne vous surveille plus.",
  misery:
    "Message misérable : les employés éclatent de rire et en discutent un long moment. Les vigiles ne rient pas, le DG s'agace.",
  cone: "Le cône coloré est le champ de vision d'un garde. Restez hors du cône, ou derrière un mur : le jaune devient orange puis rouge quand il vous remarque.",
  jauge:
    "La jauge au-dessus d'un garde monte quand il vous voit. Reculez ou mettez un obstacle entre vous avant qu'elle soit pleine.",
  cacher:
    'Pas de cachette : les murs et les angles sont vos abris. Kévin prend la gaine, Max cache les corps.',
  move: 'Touchez le sol pour déplacer le perso choisi. Les boutons du bas lancent ses pouvoirs, ❓ rappelle les commandes.',
  ko: "Max : touchez un garde pour l'assommer, de près. Un corps vu, c'est perdu : planquez-le. Le DG se défend : mini jeu.",
  hide: 'Max : le corps assommé le plus proche va dans le chariot (2 au maximum) et ne se réveille plus.',
  puddle: 'Max : touchez une case, il y va et pose une flaque. Le premier qui glisse dort 20 s.',
  uniform:
    "Djibril : près d'un corps assommé, il prend la tenue. Déguisé, il passe presque partout. Ne le faites pas courir.",
  talk: "Djibril : déguisé, touchez un PNJ en vue pour l'attirer et le retenir. Rappuyez sur le bouton pour le relâcher.",
  hack: 'Nadia : touchez un PC, elle y va seule. Ou le bouton Pirater, puis une porte. Quelques secondes de piratage.',
  clope: 'Nadia : touchez un vigile, il part fumer 1 minute. Le pouvoir recharge en 90 s.',
  vent: "Kévin : la gaine d'aération est à l'étage 2. Lui seul peut s'y glisser.",
  throw: 'Kévin : touchez un point. Le gobelet fait du bruit, les gardes vont voir. Stock limité.'
};

/** Message misérable de Djibril : l'objet du mail, que tout l'étage lit (affiché à l'écran) */
export const MISERY_MAIL =
  "📨 À tous : « Objet : Le chat est mort. Corps : Il pleut dans l'open space. Cordialement, Djibril »";
/**
 * Discussion des employés après le message misérable : [voix, délai en s, réplique].
 * {0} à {3} sont les prénoms des voix ; avec moins de voix, elles se répètent (voix % nombre d'employés).
 */
export const MISERY_TALK: Record<string, [number, number, string][]> = {
  etage1: [
    [0, 0, "Vous avez lu le mail de Djibril ? « Il pleut dans l'open space. »"],
    [1, 3, 'Et il est parti à toute la société, DG compris. Haha !'],
    [2, 6, 'Le plafond fuit depuis mars. Premier texte honnête de la boîte.'],
    [3, 9, "{2}, arrête, j'ai mal aux côtes. Et le chat, en plus !"],
    [1, 12, "Six mois qu'on n'avait pas ri à cet étage. Merci, qui que tu sois."],
    [0, 15, 'Il est qui, ce Djibril ? Celui qui pleure en salle de réunion ?'],
    [2, 18, "Lui-même. Si c'est lui, l'évolution des effectifs de 18h, je signe."],
    [3, 21, 'Rions encore une minute. Après, on retourne avoir peur.']
  ],
  etage2: [
    [0, 0, "« Il pleut dans l'open space. » Vous avez reçu le message de Djibril ?"],
    [1, 3, 'Oui. Je devrais sévir, mail à toute la société. Mais je me tiens les côtes.'],
    [0, 6, "Le chat est mort, et il l'a mis dans l'objet !"],
    [1, 9, "J'ai vu son CV : « disrupteur de verticales ». Je comprends mieux."],
    [0, 12, "Vous croyez que c'est lui, l'évolution des effectifs de 18h ?"],
    [1, 15, "Si c'est lui, la soirée sera longue. Et la première drôle depuis des mois."]
  ],
  solo: [
    [0, 0, "Le chat est mort ? « Il pleut dans l'open space » ? Haha !"],
    [0, 3.4, 'Je transfère à toute ma famille.'],
    [0, 6.8, "Six mois que je n'avais pas ri au bureau."]
  ]
};
/** Le DG, lui, ne rit pas : il s'agace (réplique, délai) */
export const MISERY_DG: [number, string][] = [
  [5, "Quelqu'un peut me dire qui est ce Djibril ?"],
  [13, 'Et pourquoi tout le monde rit ?']
];

/** Baratin adapté à la catégorie du PNJ (Djibril) */
export const BAR_CAT: Record<string, string[]> = {
  vigile: [
    'Votre ronde manque de leadership.',
    'Profils sécurité à fort impact : vous ?',
    "Votre badge vaut de l'or."
  ],
  beaugosse: [
    'Votre présence sécurise nos synergies.',
    'Une carrière de mentor ?',
    "Ce regard, c'est de la gouvernance."
  ],
  manager: [
    "Votre équipe a besoin d'agilité, donc de vous.",
    'Un point de recadrage stratégique ?',
    'Un copil sur votre copil ?'
  ],
  employe: [
    'Votre poste se transforme, félicitations.',
    'Parlons de vos soft skills.',
    'Formation de dix minutes, obligatoire.'
  ],
  tech: [
    'Votre stack est très prometteuse.',
    'On cherche un référent cloud souverain.',
    "Vos tickets sont une mine d'or."
  ],
  assistante: [
    'Vous êtes le centre névralgique.',
    'Votre agenda mérite une refonte.',
    "On m'a dit que vous saviez tout."
  ]
};
export const BAR_R_CAT: Record<string, string[]> = {
  vigile: ['Vous avez un badge ?', 'Je ronde, là.', 'Une arnaque, mais gentille.'],
  beaugosse: ['Je suis flatté, je crois.', 'Continuez, je prends des notes.', 'Mon casier est vierge.'],
  manager: ['Envoyez une invite, on cadrera.', 'Ça résonne avec mes OKR.', "J'en parle à mon N+1."],
  employe: ['Personne ne me dit rien.', 'Où est la pause café ?', "C'est dans mon périmètre ?"],
  tech: ['Vous avez un ticket ?', 'Redémarrez, ça marchera.', 'Oui, mais en prod ?'],
  assistante: ['Je regarde son agenda.', 'Vous avez rendez-vous ?', 'Je vous case jeudi.']
};
