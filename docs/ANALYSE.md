# PLAN SOCIAL : analyse du jeu et feuille de route vers la 2.0

Analyse faite sur la version 1.40 (hors vidéo d'introduction) : code, parties jouées sur ordinateur et mobile, cartes livrées, éditeur, tests. Elle fixe ce que la version 2.0 corrige et ajoute.

## 1. Ce qui fonctionne

- Identité forte : humour de bureau, quatre héros aux pouvoirs bien distincts (gobelet, piratage, déguisement, KO), vue isométrique lisible, cônes de vision et jauge de repérage compréhensibles
- Boucle de jeu claire : observer les rondes, détourner, passer, avec une conséquence nette (un perso repéré est éliminé, la partie continue)
- Démo gagnable et prouvée gagnable : une solution complète est rejouée par un test (victoire vers 425 s sur 600 s)
- Finition de l'interface : écran titre vivant, aide, astuces contextuelles, accessibilité (taille du texte, contraste, animations réduites), mobile portrait et paysage, sauvegarde, score sur 1000
- Qualité d'ingénierie : TypeScript strict, 157 tests unitaires, 56 scénarios de bout en bout, publication automatique, documentation en ligne
- Éditeur de cartes complet : cartes jusqu'à 100 x 100 sur 5 étages, matières, objets, PNJ et rondes, contrôle de la carte, versions, essai en un clic, import et export

## 2. Constats et écarts

### Gameplay
- La démo est une chaîne unique et guidée : le panneau d'objectif donne la solution mot pour mot (« Kévin jette un gobelet, Nadia lance une clope »). Le joueur exécute plus qu'il ne cherche : peu de découverte, peu de rejouabilité
- Une seule fin et un seul chemin dominant : deux voies pour le code du coffre, pas de choix qui change l'issue
- Pas de pression progressive : une détection est soit sans effet, soit éliminatoire. Aucune alerte générale qui monte, aucun risque intermédiaire
- Pas de récompense de l'exploration : aucun objet à trouver, aucun objectif facultatif, aucun dossier ni badge

### Level design
- La démo tient en trois étages de 24 x 14 : dense mais courte, le temps (600 s) est un chronomètre plus qu'une tension
- Les dix cartes de bureaux livrées n'ont qu'un objectif : rejoindre la sortie. Ce sont des terrains de jeu, pas des niveaux. Elles n'exploitent ni les ordinateurs, ni les coffres, ni les objets
- Aucune progression entre les cartes : pas d'enchaînement, pas de record par carte, pas de briefing ni de fin

### Éditeur
- Il sait dessiner et peupler une carte, mais pas écrire un scénario : pas d'objectif, pas de texte de briefing, pas de conditions de victoire autres que la sortie, pas de messages minutés
- Le contrôle de la carte vérifie le terrain (départ, sortie, passages, rondes), pas la mission

### Qualité
- Performance : le dessin des cartes jouées ne limite pas les cases à l'écran (seul l'étage 14 le fait) ; mesure indicative en navigateur sans carte graphique (49, 36 puis 28 images par seconde de la démo au grand plateau), non reproductible sur un vrai téléphone : à vérifier sur l'appareil
- Lint : 19 avertissements (variables et imports inutilisés, échappements inutiles), donc un lint qui ne protège plus rien
- Mobile portrait : l'astuce de la première minute recouvre le panneau d'objectif
- Tests : tout est en scénarios de bout en bout (10 minutes de suite) ; peu de tests unitaires sur la logique de jeu elle-même

## 3. Décisions pour la 2.0

| Axe | Décision |
|---|---|
| Missions | Une carte porte désormais une mission : titre, briefing, objectifs (objets à récupérer, fichiers à télécharger, sortie), objectifs bonus, temps limite réglable, messages minutés, texte de fin |
| Éditeur | Panneau « Mission », objet « À récupérer », action d'ordinateur « Télécharger un fichier », contrôle de faisabilité de la mission |
| Contenu | Nouvelle mission « Démo bis » : un scénario en trois étages avec plusieurs voies, des objectifs bonus et une vraie fin |
| Progression | La fin de la démo propose la mission suivante ; record (score et note) par mission |
| Qualité | Lint à zéro et bloquant, affichage limité aux cases visibles sur les cartes jouées, correction du panneau mobile |
| Documentation | Cette analyse, page Niveaux, architecture, recette et backlog mis à jour |

Hors périmètre de la 2.0 : réécriture des 20 niveaux de la tour, nouveaux sprites, vidéo d'introduction.

## 4. Mesures de réussite

- Une mission créée dans l'éditeur se joue de bout en bout avec ses objectifs, sans toucher au code
- La Démo bis est prouvée gagnable par un test automatique et exige au moins deux types d'actions différents (furtivité et piratage)
- Les grandes cartes ne dessinent plus que les cases visibles ; la fluidité reste à confirmer sur un vrai téléphone, la mesure sans carte graphique ne le permet pas
- Lint à zéro avertissement, suite complète au vert

## 5. Bilan de la 2.0

| Mesure | Résultat |
|---|---|
| Mission créée dans l'éditeur | Faite : panneau Mission, objets à récupérer, téléchargement, messages minutés ; testé par le scénario 59 puis joué de bout en bout (scénario 58) |
| Démo bis gagnable, deux types d'actions | Faite : le test 60 fait marcher Max jusqu'au badge, vide le bureau du DG par la réunion urgente de Nadia, télécharge la liste et gagne au quai ; trois routes différentes existent (Max, Nadia, Kévin par les gaines) |
| Grandes cartes fluides | Affichage limité à l'écran en place ; mesure à refaire sur un vrai appareil |
| Lint à zéro, suite au vert | Fait : lint bloquant sans avertissement, tests unitaires et scénarios complets |

Restes à traiter après la 2.0 :
- Progression : la Démo bis suit la démo mais les vingt niveaux de la tour restent à écrire (le moteur de mission et l'éditeur permettent désormais de les composer carte par carte)
- Difficulté : la Démo bis n'a pas fait l'objet d'une séance de jeu à la main ; ses durées de messages et ses rondes sont à régler avec des joueurs
- Mobile : tester le panneau Mission de l'éditeur et l'écran de briefing sur téléphone
- Alerte : une montée d'alerte par mission (renforts après une défaite ou un bruit) reste une piste
