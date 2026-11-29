# Backlog

Deux parties : le bilan de ce qui est en place, puis la liste des fonctionnalités attendues. La version courante est la 2.0.

## 1. Bilan : ce qui est en place

### Le jeu
- 4 personnages aux pouvoirs distincts : Kévin (gobelet, gaine d'aération, course), Nadia (PC, clope, SMS), Djibril (tenue, baratin), Max (KO, chariot, flaque)
- 3 étages : rez-de-chaussée, étage 1 (open space, salle serveur), étage 2 (direction, coffre du DG)
- Objectif : récupérer la clé du coffre du DG et sortir par l'ascenseur de service avant 18h
- Durée de partie selon la difficulté : Stagiaire 12 min, Cadre 10 min, Directeur 8 min
- Une solution complète est rejouée automatiquement par le test 18 : le jeu est gagnable (victoire vers 425 s)

### Les gardes et les employés
- Vue en cône, jauge de repérage, enquête sur un bruit, poursuite puis recherche
- Bruits visualisés par un cercle orange
- Corps découverts, caméras (étage 2 seulement), lumière coupée
- Réactions variées : café, imprimante, SMS, clope, gobelet
- Répliques d'ambiance selon l'heure de la soirée

### Les actions de Nadia sur un PC
- Portillon bleu (RDC), imprimante, lumière coupée 60 s (partout)
- Étage 1 : café, réunion, notification, salle serveur (code du coffre, caméras de l'étage 2)
- Étage 2 : entretien d'évaluation de la DRH, « 12 copies » pour Brigitte, avancer la réunion du DG
- Le menu n'affiche que les actions utiles à l'étage
- Hiérarchie des ordres : serveur, puis réunion, lumière, imprimante, gobelet, café ; un ordre moins prioritaire n'écrase pas un ordre en cours
- Interrupteur de chaque étage visible sur la carte
- Étapes indispensables : liste lisible en touchant l'objectif (fait, en cours, qui doit agir)
- Deux voies pour le code du coffre : Djibril fait parler la manageuse en chef puis Nadia pirate le serveur (plus vite), ou Max assomme le DG à sa sortie et lui prend le code
- Double appui : le personnage court jusqu'à sa destination, puis reprend la marche (sauf Djibril déguisé)
- Dialogues : retour à la réplique précédente par clic droit, flèche gauche ou bouton ◀ Retour sur mobile

### Interface
- Écran d accueil léger (titre, résumé, difficulté)
- Vidéo d'introduction avec musique de suspense puis d'action, et un temps d'arrêt avant chaque changement de scène pour lire
- Aide (❓), bulles d'astuces au premier usage, première minute guidée
- Fin de partie mise en scène, défaites expliquées (qui a vu, où)
- Mobile : portrait et paysage, boutons de 44 px, boutons secondaires regroupés sous le bouton chapeau ⚙
- Musique d'ambiance adaptative (calme, tension, poursuite), volumes musique et effets

### Fait récemment (1.18 à 2.0)
- Version 2.0 : enchaînement de la démo vers la Démo bis, retour à la démo en fin de carte, bilan dans la page d'analyse
- Démo bis « La Liste » (1.44) : carte livrée sur trois étages avec mission, trois objectifs, trois bonus, plusieurs routes (Max, Nadia, Kévin, Djibril), générateur scripts/gen-demo-bis.ts, accessible depuis le choix du niveau
- Missions (1.42 et 1.43) : objets à récupérer, téléchargement de fichier par Nadia, objectifs obligatoires et bonus, briefing et texte de fin, durée, messages minutés, records par carte ; panneau Mission dans l'éditeur avec annulation
- Qualité (1.41) : lint à zéro avertissement, affichage allégé hors écran sur les cartes jouées, page d'analyse du jeu
- Menu Administration protégé par le code 1234 : « Choix du niveau » et « Éditeur de cartes » en sont des sous-menus, les cartes de bureaux n'ont plus de second code
- Dix cartes de bureaux livrées (cinq plans, avec et sans PNJ) derrière le menu Administration (code 1234), moquettes de neuf couleurs, six nouveaux éléments de décor (cloison vitrée, table de réunion, fontaine à eau, armoire, canapé, pouf)
- Éditeur de cartes, jalon 5 (deuxième partie) : « Jouer cette carte » en un clic (moteur à grille dynamique, héros aux départs, PNJ et rondes, caméras, escaliers, PC, victoire à la sortie, limite de taille de jeu)
- Éditeur de cartes, jalon 5 (première partie) : contrôle de la carte (départs, sortie, passages, PNJ, chemin du départ à la sortie) et historique des versions
- Éditeur de cartes, jalon 4 : PNJ et rondes (pose, réglages, ronde point par point, durée du tour, alerte point inaccessible, cônes de vision, aperçu animé, démo livrée avec ses PNJ)
- Éditeur de cartes, jalon 3 : objets et propriétés (interrupteurs, caméras, lieux, départs, ordinateurs, coffre, portes, mobilier orienté, escaliers et gaines reliés), liaison sur la carte, démo livrée avec ses objets
- Éditeur de cartes, jalon 2 : ligne, rectangles, matières de sol par zone, miroir et rotation, tout sélectionner, aperçu isométrique, annulation sur 1000 pas
- Éditeur de cartes, jalon 1 : bibliothèque locale (créer, copier un modèle, renommer, dupliquer, supprimer, import et export JSON, commit GitHub), taille de 8 à 100 cases, 1 à 5 étages, zoom et pincement, annuler sur 200 pas, copier, couper, coller
- Bouton chapeau ⚙ (boutons secondaires regroupés), pouvoirs allégés, mode god avec portes ouvertes et bouton des pouvoirs à condition
- Page « Niveaux » de la documentation et revue générale des dialogues (dont la terrasse de l'étage 14)
- Mini jeux de la démo : combat contre le DG (Max), digicode de la porte du serveur (Nadia), caméra à l'entrée du serveur
- Mise à jour graphique générale (sols, murs, meubles, personnages, lumière, fond, interface)
- Étage 14 (pot de départ de Sam) : carte 60 x 40, 25 invités, 4 actes (managers saouls, beer pong, feuilles et pétard, terrasse), code d'accès 0504, mini-jeu de beer pong, ivresse, mise à pied, événement bonus de Nico
- Choix du niveau : démo (parking) + 20 niveaux verrouillés (4 sous-sols, RDC, 15 étages), écran de paramètres avec difficulté et fond de carte
- Éditeur : rattacher un fond de carte à un niveau du jeu
- Éditeur : sélection, copier, coller
- Menu « Envoyer un retour » : texte, contexte et état de la partie à copier, ou issue GitHub préremplie
- Tests automatiques de l'IA des gardes (patrouille, détection, poursuite, god, bruit, cigarette, café, assommé et réveil)
- Ordre de groupe (👥, touche F) : les autres suivent le personnage actif
- Sous-titres visuels des sons importants (option du menu)
- Danger lisible sans la couleur : motif du contour des cônes (pointillés, tirets, plein)
- Éditeur : annuler, rétablir, remplir
- Éditeur de niveau : choix du niveau, peinture des cases des 3 étages, déplacement des interrupteurs, copies locales, commit GitHub
- Les cartes sont dans des fichiers de données (src/levels/*.json) au lieu du code
- Pouvoirs inutiles : 📸 Photo de groupe de Kévin (3 s) et 📨 Message misérable de Djibril (fou rire des employés et discussion scénarisée, 25 s)
- Score de fin sur 1000 (temps, discrétion, équipe), note S à D, classement local des 5 meilleurs
- Accessibilité : taille du texte, contraste élevé, animations et flashs réduits (menu ☰, mémorisés)
- Rotation de la vue par quarts de tour
- Mode god (bouton ou touche G) : personne n'est repéré
- Vidéo en 2 parties avec un bouton Passer chacune (le faux gameplay a été supprimé en 1.31) ; notification de réception de l'email ; Djibril tient son téléphone avec le bras
- Son dès la première image : écran « Touchez pour commencer », bruit de clavier pendant la convocation
- Profils de la vidéo : 5 s de pause chacun, bandeau sans clignotement, personnages animés (gobelet, cigarette, téléphone, balai)
- Repos en jeu : Nadia fume, Kévin jongle, Djibril téléphone, Max balaie
- Disco : 10 s en tout, musique disco et lumières colorées (option du menu PC de Nadia depuis la 1.31)
- Interrupteur : confirmation avant d'éteindre ou rallumer, noir moins prononcé, le même employé retourne rallumer après une interruption
- Résultats de la recette 1 conservés dans la documentation (page Résultats recette)
- Écran de démarrage allégé, bouton ☰ Menu en jeu (reprendre, sauvegarder, charger, commandes, écran titre)
- Vidéo d'intro refaite : convocation DRH longue et lisible, bandeaux de personnages plus percutants, course finale en vrai gameplay : le moteur du jeu rejoue 6 actions réelles en vue isométrique, 3 s de pause sur chaque bandeau de personnage, texte de fin lisible, vidéo plus fluide
- Interrupteur utilisable par tous ; si le préposé est pris, un autre rallume
- Course : un appui revient à la marche ; animation de repos ; Max nettoie au repos
- Caméras coupées 120 s, garde appelé à pied, caméra R+2 adoucie
- Baratin de Djibril : plus de barre bleue, il court au PNJ, dialogues par catégorie, choix du corps pour le déguisement
- Pouvoir inutile de Nadia (disco) ; animations de repos plus marquées (balancement, inclinaison, regard qui balaie)
- Icône des indices clés
- Page Recette dans la documentation

### Sauvegarde et réglages
- Sauvegarde manuelle et automatique à chaque nouvel étage, conservée au rechargement
- Réglages mémorisés : difficulté, cônes, son, volumes
- Installation comme application et mode hors connexion

### Qualité et livraison
- TypeScript strict sans `any`, lint, 8 tests unitaires, 41 scénarios de bout en bout
- Publication automatique sur GitHub Pages après vérifications
- Documentation en ligne : MCO, architecture, conception, changelog
- Releases GitHub à chaque tag de version, mises à jour automatiques des dépendances

## 2. Fonctionnalités attendues

### Prochaine étape
- Valider ou corriger les propositions de la page Niveaux (sous-sols, RDC, étages 1 à 13, étage 15) avant de les écrire
- Déboguer chaque niveau l'un après l'autre : RDC, puis étage 1, puis étage 2

### Mini jeux, suites
- Autres mini jeux sur le même modèle (surimpression, accès de test) : coffre du DG, pirater une imprimante, déguisement de Djibril
- Difficulté réglable des mini jeux (temps par coup, longueur de la séquence, nombre d'essais)
- Sons dédiés (coups, touches du digicode, alarme) et vibration sur mobile
- Faire gagner un bonus de score au combat du DG réussi sans perdre de vie

### Graphismes, suites
- Textures de sol et de murs en images (atlas) plutôt que tracées par le code
- Animations de marche à quatre directions, vêtements et accessoires par personnage
- Éclairage dynamique avec ombres portées des personnages
- Mode « performance » qui coupe poussière et halos sur les téléphones modestes

### Étage 14 : pot de départ de Sam, suites
- Dialogue de la terrasse : écrit en 1.30, à relire avec l'ensemble de l'histoire (réactions de Sam à chaque acte restent à ajouter)
- Étage 15 (direction générale) : la porte de la terrasse mène aujourd'hui à l'écran de fin de l'étage 14
- Titubement visible des héros et des invités saouls, musique et sons de soirée (beer pong, santé, vomi)
- Plus de répliques propres à chaque invité (aujourd'hui des listes par rôle) et réactions de Sam à chaque acte
- Réglage de difficulté du pot (seuil d'ivresse des managers, adresse au beer pong, durée de la mise à pied)
- Sauvegarde automatique à chaque acte
- Code d'accès : contrôle côté navigateur seulement (à déplacer côté serveur si le niveau doit rester secret)
- Cartes de l'éditeur jouées : taille limitée par la mémoire (un canevas de sol par étage, environ 60 x 40 sur 3 étages ou 80 x 60 sur 1 étage) ; sans histoire de la démo, sans noms d'ordinateurs, un interrupteur lu par étage ; évaluation et copies demandent un PNJ DRH ou assistante

### Pouvoirs inutiles (un par personnage)
- Djibril : message misérable, les employés éclatent de rire et en discutent 25 s (en place, bouton 📨)
- Kévin : photo de groupe, PNJ figés 3 s (en place, bouton 📸)
- Nadia : disco, 10 s de musique, de lumières et de danse pour tout l'étage (en place, option 🪩 du menu PC)
- Max : nettoie un rayon d'une case autour de lui quand il ne fait rien (en place)

### À faire ensuite
- Revue des dialogues : relecture à voix haute des textes des niveaux à venir au fur et à mesure de leur écriture ; réactions de Sam à chaque acte de l'étage 14
- Le mode god pourrait lever aussi la condition « corps assommé » du déguisement et du chariot (non fait : à décider)
- Niveaux : créer les 20 niveaux (4 sous-sols, RDC, 15 étages) et les débloquer un par un ; aujourd'hui seule la démo est jouable
- Navigation complète au clavier et libellés pour lecteur d'écran
- Employés qui réagissent aux cris et objets qui tombent
- Sprites et animations plus soignés
- Sortir aussi les rondes, les zones et les escaliers dans les fichiers de niveau (les cartes y sont déjà)
- Indices révélés par les dialogues : icône cliquable (texte au clic, retiré au second clic) ; voyant 🔑 avec les deux voies (Piratage serveur, Neutralisation DG)
- Clic sur un PC avec Nadia : elle va le pirater directement
- Passer les tests de bout en bout en TypeScript pour un simple `npm test`
