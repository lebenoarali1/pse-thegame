# PLAN SOCIAL : les niveaux

Cette page décrit chaque niveau du jeu : synopsis, conditions de déclenchement, sortie, événements scriptés, actions obligatoires et facultatives, conditions de défaite. Elle sert de référence pour écrire, tester et enchaîner les niveaux.

Légende des statuts :
- **Jouable** : décrit d'après le code actuel, vérifié par les tests automatiques
- **Fixé** : élément décidé (par exemple le code de passage), le reste est à écrire
- **Proposition** : idée de travail, à valider avant d'écrire le niveau

## Vue d'ensemble

Le jeu se déroule dans une tour de bureaux : une démo sur le parking, quatre sous-sols, un rez-de-chaussée et quinze étages. Les quatre collègues (Kévin, Nadia, Djibril, Max) montent de niveau en niveau jusqu'à la direction générale. Chaque niveau se termine par une sortie qui ouvre le suivant.

| Niveau | Nom | Statut | Entrée | Sortie |
|---|---|---|---|---|
| `demo` | Démo : le parking | Jouable | Choix du niveau (par défaut) | Ascenseur de service, clé du coffre en poche |
| `bis` | Démo bis : La Liste | Jouable | Choix du niveau, ou fin de la démo | Quai de livraison, trois objectifs faits |
| `b4` à `b1` | Sous-sols -4 à -1 | Proposition | Sortie du niveau précédent | À définir |
| `rdc` | Rez-de-chaussée | Proposition | Sortie du sous-sol -1 | À définir |
| `e1` à `e12` | Étages 1 à 12 | Proposition | Sortie du niveau précédent | À définir |
| `e13` | Étage 13 | Fixé (sortie) | Sortie de l'étage 12 | **Code 0504** : il ouvre l'étage 14 |
| `e14` | Étage 14 : le pot de départ de Sam | Jouable | Saisie du code **0504** | Porte de la terrasse, validation des quatre actes |
| `e15` | Étage 15 : direction générale | Proposition | Sortie de l'étage 14 | Fin du jeu |

Chaîne d'accès : la sortie du niveau 13 est un code à quatre chiffres, **0504**. Ce même code est demandé sur l'écran de choix du niveau pour lancer l'étage 14 (contrôle côté navigateur, voir le backlog). Les autres niveaux jouables n'ont pas de code.

Durée de référence : la démo dure 600 s de jeu au réglage Cadre, soit 15 minutes d'horloge de 17h45 à 18h00 (une minute d'horloge vaut 40 s de jeu). Les réglages Stagiaire (720 s) et Directeur (480 s) allongent ou raccourcissent le temps et rendent les gardes moins ou plus vigilants.

## Fiche type d'un niveau

Chaque niveau doit répondre à ces rubriques avant d'être codé :
- Synopsis : ce qui s'y passe, en trois phrases, avec le ton du jeu
- Déclenchement : comment on y arrive (sortie du niveau précédent, code, menu)
- Équipe : qui est présent au départ, qui se recrute en route
- Carte : étages, zones, points clés (coordonnées en cases)
- Gardes et obstacles : qui surveille quoi, avec quelle règle de détection
- Actions obligatoires : la chaîne minimale pour sortir
- Actions facultatives : raccourcis, bonus, pouvoirs inutiles
- Événements scriptés : ce qui se déclenche à heure fixe ou sur condition
- Sortie : ce qu'il faut accomplir, et qui doit être présent
- Défaite : les conditions d'échec
- Dialogues : intro, recrutements, scène de fin
- Tests : scénario automatique qui prouve que le niveau est finissable

## Démo : le parking (`demo`)

Statut : jouable (versions 0.x à 1.29)

### Synopsis
17h45, vendredi. À 18h, la direction annonce un plan social et les quatre collègues sont sur la liste. Dans le coffre du DG Vasseur, au deuxième étage, il y a de quoi lui faire très mal et donc de quoi garder leurs postes. Il faut récupérer la clé, puis sortir tous ensemble par l'ascenseur de service avant la réunion.

### Déclenchement
- Bouton Commencer de l'écran titre, ou Administration (code 1234), Choix du niveau puis Démo
- Vidéo d'introduction (passable), puis dialogue d'intro entre Nadia et Kévin
- Le dialogue pose une question à Kévin sur son âge (secret, 7 ans ou 77 ans) : ce choix ne change que les répliques
- Difficulté réglable avant le départ : Stagiaire (720 s, gardes plus distraits), Cadre (600 s, référence), Directeur (480 s, gardes plus vigilants)

### Équipe
- Au départ : Kévin et Nadia, au rez-de-chaussée
- Djibril : à recruter en salle de réunion (étage 1, est), il pleure en répétant son pitch
- Max : à recruter aux toilettes (étage 1, ouest), téléphone en main
- Chaque recrutement est une scène à choix : le choix change la réplique, pas le résultat

### Carte
Trois niveaux de 24 x 14 cases : rez-de-chaussée, étage 1, étage 2. Escaliers aux extrémités, portes bleues (accès 1), rouge (accès 2), porte du DG (accès 3, jamais piratable) et porte sécurisée du serveur (accès 4, digicode).
- Rez-de-chaussée : hall, Roger (scan lent), Dédé (patrouille est), portillon bleu en (17,5), fumoir au nord-ouest, ascenseur de service en (21,5 / 12,5)
- Étage 1 : salle de réunion au sud-est, open space central, toilettes au sud-ouest (gardées par Dylan), cafétéria au nord-est, salle serveur au nord-ouest (porte sécurisée en (6,3), caméra en (7,6)), porte rouge en (21,7) et escalier montant en (22,7)
- Étage 2 : couloir, DRH en ronde, Brigitte à l'accueil, deux caméras, bureau du DG, gaine d'aération en (16,8), coffre en (22,1)

### Actions obligatoires (chaîne minimale)
1. Rez-de-chaussée : Kévin lance un gobelet (Roger nettoie 10 s) et Nadia envoie Dédé au fumoir (60 s), puis Nadia pirate le portillon bleu et tout le monde monte
2. Étage 1 : recruter Djibril et Max (Kévin détourne Dylan avec un gobelet près de la plante pour libérer les toilettes)
3. Passer la porte rouge : Nadia la pirate (8 s) ou Djibril, déguisé en manager, l'ouvre pour les autres
4. Obtenir le code du coffre, par l'une des deux voies :
   - voie technique : Nadia coupe la caméra du serveur depuis n'importe quel PC de l'étage, craque la porte sécurisée (digicode de 5 touches, 3 essais), puis pirate le serveur
   - voie physique : Max attend le DG à sa sortie de bureau et le met KO (mini-jeu de 5 coups, 3 vies)
5. Étage 2 : Nadia coupe les caméras, Kévin entre par la gaine, attend que le bureau soit libre (le DG est parti) et ouvre le coffre avec le code : la clé est dans le coffre
6. Tout le monde descend au rez-de-chaussée et se retrouve autour de l'ascenseur de service

### Actions facultatives
- Djibril, déguisé, fait parler la manageuse en chef : elle donne l'emplacement du code et accélère Nadia
- Max assomme un manager pour fournir le costume de Djibril, puis le cache dans le chariot (2 corps maximum)
- Max pose une flaque : le premier garde qui glisse dort 20 s
- Nadia déclenche un bug sur le PC de Gaëtan (support, aveugle 35 s)
- Actions des PC : porte, notification (managers et techniciens en salle serveur, 45 s), pause café (managers à la cafétéria, 45 s), réunion urgente, imprimante, évaluation de Mme Lambert, copies du DG, extinction des caméras (2 min)
- Pouvoirs inutiles : message misérable (Djibril), disco (Nadia), photo de groupe (Kévin)

### Événements scriptés
| Instant | Événement |
|---|---|
| 0 s | Dialogue d'intro, puis Kévin et Nadia au rez-de-chaussée |
| 320 s | Le DG quitte son bureau pour se rendre en salle de réunion de l'étage 1 : le bureau et le coffre sont libres, mais le DG croise des gens sur son trajet |
| 555 s | Dernière minute : alerte sonore, il faut être dehors à 18h pile |
| Fin du temps | 600 s au réglage Cadre : défaite (sauf en mode debug illimité) |

### Conditions de défaite
- Temps écoulé (600 s au réglage Cadre)
- Kévin repéré avant d'avoir la clé (lui seul peut passer par la gaine)
- Un corps assommé vu par un garde et non planqué
- Équipe décimée (tous les personnages éliminés)
- Un personnage capturé est éliminé mais la partie continue avec les autres

### Notes de conception
- Le niveau est solvable en furtivité totale sans debug (test 18, victoire vers 425 s)
- La porte du serveur ne reste pas ouverte : on en sort librement, mais on n'y entre que par piratage ou derrière un employé
- Le mode god (bouton Triche du panneau ⚙) ouvre toutes les portes et masque la détection ; un bouton au dessus des pouvoirs lève ou rétablit les conditions des pouvoirs (costume, ordinateur)

## Démo bis : La Liste (`bis`)

Une carte livrée avec le jeu (`src/maps/demo-bis.json`, produite par `scripts/gen-demo-bis.ts`) et une mission : le moteur de missions et l'éditeur décrits dans le backlog servent ici de vitrine. Elle se joue comme un niveau, au même réglage de difficulté (douze minutes de jeu au réglage Cadre).

### Synopsis
À 18h00, le DG envoie par courriel la liste des départs à toute l'entreprise. L'équipe a douze minutes pour récupérer le badge de la DRH, le fichier de la liste sur le serveur RH et le dossier « Plan social » du DG, puis sortir par le quai de livraison.

### Carte
Trois étages de 40 × 26 cases, même ossature (trois salles en haut, un couloir, trois salles en bas) :
- RDC, accueil : départ des quatre héros, portillon bleu, cafétéria (clé USB du stagiaire, bonus), open space, local technique (gaine vers le R+1), terrasse fumeurs, quai de livraison (sortie)
- R+1, ressources humaines : bureau de la DRH Corinne (porte bleue, badge), salle serveur RH (digicode, fichier à télécharger, deux gaines), salle du conseil, coin café, imprimante, caméras dans le couloir
- R+2, direction : secrétariat (assistante, ordinateur, primes à télécharger en bonus), bureau du DG (porte de la direction, dossier, gaine), comité de direction, salon, terrasse (note de frais, bonus)

### Objectifs
- Obligatoires : badge de Corinne (réservé à Max), fichier « liste_des_departs.xlsx » (téléchargé par Nadia, 10 s), dossier « Plan social »
- Bonus : clé USB du stagiaire, fichier « primes_direction.xlsx », note de frais du DG
- Sortie : tous les héros encore en jeu au quai de livraison

### Routes
- Max passe inaperçu aux deux premiers niveaux et ouvre les portes bleues : le badge lui revient
- Nadia pirate le serveur RH (digicode, caméras coupées depuis le poste) puis, au R+2, lance « Réunion urgente » depuis le secrétariat : le DG et l'assistante filent en salle du comité, la porte de la direction s'ouvre devant le DG et reste ouverte
- Kévin passe par les gaines : local technique, salle serveur, bureau du DG, sans croiser personne
- Djibril baratine et se déguise ; l'interrupteur du R+2 et le poste du secrétariat coupent la lumière pour les passages délicats
- Messages minutés : consignes à 4, 60, 180 et 300 s, rappels à 420 s (cinq minutes restantes) et 600 s

### Conditions de défaite
Mêmes règles que la démo : Kévin repéré, plus aucun héros, ou temps écoulé

### Notes de conception
- Carte contrôlée par l'éditeur (aucune remarque), par un test unitaire et par le test 60, qui fait marcher Max jusqu'au badge, vide le bureau du DG par la réunion urgente, télécharge la liste et gagne au quai
- Aucun PNJ ni caméra ne voit un départ à l'instant initial

## Étages 1 à 12 et sous-sols (propositions)

Aucun de ces niveaux n'est écrit. Les pistes ci-dessous donnent un fil narratif et un obstacle signature par palier. Elles gardent les règles de la démo (détection par cône de vision, quatre pouvoirs) et ajoutent chaque fois un obstacle nouveau.

| Niveau | Thème proposé | Obstacle signature | Clé de sortie |
|---|---|---|---|
| Sous-sol -4 | Le parking : les quatre se retrouvent, le badge ne marche plus | Barrière de parking et rondes en voiturette | Badge de dépannage chez le gardien |
| Sous-sol -3 | Les archives : les dossiers du plan social existent déjà | Rayonnages mobiles et détecteurs de mouvement | Le dossier « Liste » |
| Sous-sol -2 | La salle des machines et la chaufferie | Bruit : tout ce qui est lancé s'entend moins | Vanne à tourner dans le bon ordre |
| Sous-sol -1 | Le local sécurité et ses écrans | Mur d'écrans de surveillance (caméras à couper en série) | Code de l'ascenseur de service |
| Rez-de-chaussée | L'accueil et le portillon | Hôtesse, portillon à badge, visiteurs | Ticket visiteur imprimé à distance |
| Étages 1 à 4 | Open spaces par métier (compta, achats, juridique, support) | Chaque service a sa routine et son manager | Mot de passe laissé sur un post-it |
| Étages 5 à 8 | Services support (RH, formation, communication, qualité) | PNJ qui bavardent par groupes, à disperser | Invitation de réunion à signer |
| Étages 9 à 12 | Directions métiers et salles de comité | Réunions qui commencent à heure fixe, cônes de vision larges | Fragments du code final |

Règle de rythme proposée : un nouveau pouvoir utile ou un nouveau décor par palier, et un pouvoir inutile (disco, photo, message misérable) rendu utile par un détail de niveau.

## Étage 13 (`e13`)

Statut : fixé pour la sortie, le reste est à écrire

### Synopsis proposé
Le dernier étage avant la fête : l'étage de la communication interne, qui prépare déjà le message de 18h. Les héros y découvrent que le pot de départ de Sam se tient au-dessus et que la porte de l'étage 14 est verrouillée par un code.

### Déclenchement
Sortie de l'étage 12

### Sortie : le code 0504
- La sortie du niveau est un code à quatre chiffres : **0504**
- Ce code est à trouver dans le niveau (indices répartis, par exemple un post-it, un agenda, une affiche) et sert de laissez-passer vers l'étage 14
- Dans le jeu actuel, ce même code se tape sur l'écran de choix du niveau pour lancer l'étage 14 (pavé numérique, quatre chiffres)
- Le code est un indice de lecture : 05 et 04 peuvent être un jour et un mois (le 5 avril) pour donner une explication dans le niveau

### À définir
Obstacle signature, gardes, chaîne obligatoire, dialogues

## Étage 14 : le pot de départ de Sam (`e14`)

Statut : jouable (version 1.28 et suivantes)

### Synopsis
Étage 14, l'avant-dernier. Sam, collègue adoré, fête son départ. Les managers sont là, la porte du dernier étage est sur la terrasse, verrouillée par une chaîne de validation : faire boire les managers, gagner le tournoi de beer pong, rouler un pétard sans se faire mettre à pied, et rejoindre tout le monde sur la terrasse. Une soirée de bureau, avec des chips.

### Déclenchement
- Administration (code 1234), Choix du niveau, Étage 14, puis saisie du code **0504**
- La page se recharge avec une grille de 60 x 40 cases (mémorisée pour la session) et le niveau démarre sur une courte scène d'introduction
- Pas de vidéo ni de limite de temps : le niveau se joue par actes

### Équipe
Les quatre héros sont ensemble au départ (coin ouest, vers (3,11)). Chacun a sa tolérance à l'alcool (Kévin supporte mal, Max bien) et son adresse au beer pong.

### Carte
Un étage de 60 x 40 cases, 25 invités (8 managers dont Nico, 17 collègues dont Sam et Léa) :
- Salle de danse, bar et buffet (nord-ouest), toilettes (centre), salle de beer pong (sud-ouest, table en (9,30))
- Terrasse à l'est (point de rassemblement en (47,20)), coin fumeur de Nico au sud-est
- Escalier de descente en (0,11), porte de l'étage 15 en (55,5)

### Actions obligatoires (les quatre actes)
1. **Acte 1 : les managers**. Parler à chaque manager puis trinquer avec lui (il refuse tant qu'on ne lui a pas parlé). Quand tous les managers qui boivent sont saouls (Nico ne boit pas), les quatre plus saouls rentrent chez eux. Les héros boivent aussi : trop d'alcool et Kévin s'endort 25 s, les autres vomissent
2. **Acte 2 : le beer pong**. Gagner trois manches à la table, en tirant au bon moment (zone verte plus étroite quand on a bu)
3. **Acte 3 : les feuilles**. Trouver des feuilles à rouler. Les managers ne se reconnaissent plus à la tenue : en demander à un manager vaut une mise à pied de 90 s. Léa et Nico en ont
4. **Acte 4 : la terrasse**. Tout le monde monte, dialogue de Sam, la porte du dernier étage s'ouvre. Il faut que les quatre héros franchissent la porte ensemble

### Actions facultatives
- Événement bonus de Nico : sobre et froid au départ, il se débride quand on lui demande des feuilles et file fumer sur la terrasse
- Mettre un invité saoul pour obtenir ses confidences
- Mini-jeu de beer pong rejoué à volonté après une manche perdue

### Événements scriptés
| Déclencheur | Événement |
|---|---|
| Début | Introduction : Kévin, Nadia, Djibril, Sam, Max annoncent l'acte 1 |
| Tous les managers qui boivent sont saouls | Les quatre plus saouls rentrent, annonce du tournoi, dialogue de Sam |
| Trois manches gagnées | Les cravates tombent (managers indiscernables), annonce de l'acte 3 |
| Feuilles trouvées | Le pétard est roulé en 4 s, tout le monde monte sur la terrasse |
| 70 % des invités et tous les héros sur la terrasse | Dialogue de la terrasse (texte provisoire, voir le backlog) puis porte déverrouillée |
| Quatre héros sur la porte | Écran de fin de l'étage 14 |

### Conditions de défaite
Le niveau n'a pas de défaite sèche : les erreurs coûtent du temps (mise à pied de 90 s, malaise, manche à rejouer)

### Notes de conception
- L'étage 14 est joué sans gardes : les invités ne guettent personne
- Le mode god est sans effet sur le scénario (il n'y a pas de détection)

## Étage 15 : la direction générale (`e15`)

Statut : proposition

### Synopsis proposé
Le dernier étage. Le DG Vasseur prépare son annonce de 18h dans son bureau d'angle, entouré de la DRH et de l'assistante. Les quatre collègues y arrivent sans badge, avec ce qu'ils ont ramassé en route.

### Déclenchement
Porte de la terrasse de l'étage 14 (aujourd'hui, la porte mène à l'écran de fin de l'étage 14)

### Sortie proposée
Ouvrir le coffre du DG et sortir avec la clé, ou saboter l'annonce de 18h : à choisir

### À définir
Chaîne obligatoire, scène finale, dialogues, tests

## Suivi

- Le backlog (BACKLOG.md) porte les travaux restants : dialogue définitif de la terrasse, étage 15, contrôle du code côté serveur
- La recette (RECETTE.md) donne les tests manuels de chaque version
- Les dialogues de tous les niveaux sont dans `src/game/texts.ts`, `src/game/dialogues.ts` et `src/game/party/`
