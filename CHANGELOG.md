# Changelog

## 2.0
- Le jeu devient une plate-forme de missions : moteur de missions (1.42), éditeur de missions (1.43), scénario « Démo bis : La Liste » (1.44), le tout testé de bout en bout
- La fin de la démo propose la Démo bis ; la fin d'une carte jouée propose « Retour à la démo » ; un record est conservé par carte
- Documentation : analyse et bilan de la 2.0, niveaux, architecture, recette (sections 27 à 29), backlog, README
- Qualité : lint à zéro bloquant, affichage limité à l'écran sur les cartes jouées, boutons d'étage au nom court, suite de 61 scénarios et 171 tests unitaires

## 1.44
- Nouveau scénario « Démo bis : La Liste » : carte livrée sur trois étages (accueil, ressources humaines, direction) avec mission, trois objectifs obligatoires (badge de la DRH réservé à Max, liste des départs téléchargée par Nadia, dossier « Plan social »), trois bonus, quinze personnages, caméras, gaines reliant les trois étages et messages minutés
- Plusieurs routes : Max inaperçu aux deux premiers niveaux, Nadia et « Réunion urgente » qui vide le bureau du DG, Kévin par les gaines, interrupteur et lumière au R+2
- Lancement depuis Administration, Choix du niveau ; la carte est aussi un modèle livré de l'éditeur
- Boutons d'étage : nom court (RDC, R+1, R+2) quand le nom de l'étage est long, nom complet au survol
- Générateur scripts/gen-demo-bis.ts ; contrôles de carte factorisés dans scripts/maps-lib.ts
- Test unitaire de la carte, test 60 de bout en bout (marche réelle de Max, réunion urgente, téléchargement, bonus, victoire)

## 1.43
- Éditeur : bouton « 🎯 Mission » dans le menu ⋯ (titre, briefing, texte de fin, durée, objectifs déduits des objets, messages minutés), annulation et rétablissement compris
- Palette : quatre objets à récupérer (clé, badge, dossier, clé USB) ; la mission d'une carte vidée disparaît de la carte
- Test 59 : mission de bout en bout dans l'éditeur (objet posé, saisie, annulation, mission vide, jeu de la carte)

## 1.42
- Missions : une carte peut porter une mission (titre, briefing, texte de fin, durée de référence, messages minutés) ; format de carte inchangé (champ facultatif `mission`)
- Nouvel objet « Objet à récupérer » (icône au choix, obligatoire ou bonus, réservé à un héros ou non, indice) : un héros le ramasse en passant dessus, il le porte ; si le porteur est pris, l'objet retourne à sa place
- Nouvelle action d'ordinateur « Télécharger un fichier » (10 s de piratage par Nadia), obligatoire ou bonus
- Objectifs de la mission dans le panneau en haut et sur l'écran titre ; la sortie est refusée tant qu'un objectif obligatoire manque (« Pas encore : ... »)
- Messages minutés (bandeau ou bulle d'un héros) ; la durée de la mission suit la difficulté (Stagiaire plus long, Directeur plus court)
- Fin de mission : texte de fin, bonus au score (150 points au prorata des objectifs bonus), record par carte conservé dans le navigateur
- Corrections : les cartes de bureaux se lancent même si le code Administration n'a pas été saisi dans la session

## 1.41
- Lint à zéro avertissement et bloquant (`--max-warnings 0`) : imports, paramètres et échappements inutiles retirés
- Affichage : le sol, les cônes de vision et les cases ne sont plus dessinés hors de l'écran sur les cartes jouées
- Mobile : les messages s'affichent sous le panneau d'objectif, même quand son texte est long
- Nouvelle page de documentation « Analyse du jeu » (constats et feuille de route vers la 2.0)

## 1.40
- Menu « 🔑 Administration » sur l'écran titre, protégé par le code 1234 (retenu pour la session) ; « Choix du niveau » et « Éditeur de cartes » en sont des sous-menus, le retour d'un sous-menu ramène à l'Administration
- Les cartes de bureaux n'ont plus de second code : l'Administration les débloque (liste des niveaux et bibliothèque de l'éditeur) ; le code 0504 de l'étage 14 reste demandé
- Sur une carte jouée, le bouton « Quitter cette carte » reste sur l'écran titre ; il ne partage plus la place de « Choix du niveau »

## 1.39
- Dix cartes de bureaux livrées, inspirées de plans d'étages : cinq plans (petit plateau avec terrasse, plateau parquet en trapèze, grand plateau ouvert avec atrium, rez-de-chaussée du siège, siège sur deux étages avec escalier et gaine), chacun sans puis avec PNJ (vigiles, manager, DRH, assistante, employés, caméras)
- Menu « Choix du niveau » : « Cartes de bureaux (10 plans) » (le code 1234 est devenu celui du menu Administration en 1.40) ; une fois le code saisi, les dix cartes se jouent d'un toucher et apparaissent aussi dans la bibliothèque de l'éditeur (modèles livrés, à dupliquer pour les modifier)
- Moquette en neuf couleurs au choix (bleue, grise, rouge, verte, orange, violette, beige, turquoise, jaune) ; la terrasse et la pelouse existaient déjà dans les matières
- Six nouveaux éléments de case : cloison vitrée (solide, on voit à travers), table de réunion (les cases voisines se raccordent), fontaine à eau, armoire, canapé, pouf
- Cartes jouées : étiquette « SORTIE ⬆ » sur la sortie, défaite de Kévin sans la fin de la démo (l'équipe continue sans lui)
- Générateur des cartes livrées (scripts/gen-maps.ts) avec contrôle automatique : jouable, rondes sans point inaccessible, aucun PNJ ni caméra ne voit un départ
## 1.38
- Éditeur de cartes (jalon 5, deuxième partie) : bouton ▶ « Jouer cette carte » (barre du haut et menu ⋯) ; la carte est contrôlée (erreurs : le contrôle s'ouvre, avertissements : on peut jouer quand même), copiée à part puis le jeu se recharge dessus
- Moteur à grille dynamique : taille et nombre d'étages de la carte, héros posés sur les départs 🚩 (ceux qui portent un héros d'abord), PNJ avec leur ronde, leur regard, leur départ différé, caméras, escaliers et gaines reliés, interrupteur, lieux, ordinateurs et leurs actions de menu
- Victoire quand les héros encore en jeu sont à moins de trois cases d'une sortie ⬆, avec le score habituel ; pas de vidéo, pas d'introduction, pas de reprise de sauvegarde sur une carte de l'éditeur
- Les PNJ à pause café ou cigarette y vont environ toutes les 90 à 150 secondes
- Bouton « Quitter cette carte » pour revenir à la démo ; les modèles livrés (démo, pot de départ) se jouent aussi
- Limite de taille pour jouer : le sol de chaque étage est une image, soit environ 60 × 40 sur 3 étages ou 80 × 60 sur 1 étage ; au-delà l'éditeur l'explique
## 1.37
- Éditeur de cartes (jalon 5, première partie) : contrôle de la carte ; pastille d'état (jouable, erreurs, avertissements), remarques qui mènent à l'endroit concerné avec un repère rouge
- Contrôles : départ et sortie présents, départ dans un mur, sortie inaccessible (escaliers et gaines reliés pris en compte, portes verrouillées signalées), escaliers sans lien, ordinateurs, coffres et lieux inaccessibles, PNJ dans un mur ou point de ronde inaccessible
- Chemin du départ à la sortie affichable en vert sur tous les étages
- Historique des versions : version à l'ouverture, version automatique toutes les 10 minutes de travail, enregistrement nommé, restauration annulable, huit versions par carte
- Les départs 🚩 portent un héros (Kévin, Nadia, Djibril, Max) ; la démo livre ses quatre départs

## 1.36
- Éditeur de cartes (jalon 4 sur 5) : PNJ et rondes ; outil 🧍 PNJ, sept types de PNJ à poser, déplacement par glissement, panneau de réglage (nom, type, vision, portée, vitesse, parcours, départ différé, pauses café et cigarette, regard et balayage des PNJ sans ronde)
- Ronde tracée point par point (attentes, insertion, suppression, dernier point), tronçons calculés en suivant les murs, circuit, aller-retour ou parcours unique, durée d'un tour
- Alerte rouge quand un départ ou un point est dans un mur ou inaccessible, cônes de vision arrêtés par les murs, aperçu animé de toutes les rondes (vitesse × 1 à × 8)
- La démo livre ses PNJ et leurs rondes ; copier, coller, miroir, rotation et effacement emportent les PNJ avec leur ronde

## 1.35
- Éditeur de cartes (jalon 3 sur 5) : objets posés sur la carte avec leurs propriétés ; outil 👆 Objet (choisir, déplacer, régler, supprimer) et outil de pose pour interrupteur, caméra, lieux (cafétéria, fumoir, imprimante, salle de réunion) et départ
- Escaliers et gaines : objets créés avec la case, reliés deux à deux (choix sur la carte, liaison automatique, aller à l'autre extrémité, délier), point vert ou rouge selon l'état
- Ordinateur (nom, actions du menu), coffre, porte (niveau d'accès), mobilier orienté, caméra (direction, balayage, champ, portée, cône dessiné), interrupteur (zone éclairée)
- La démo livre tous ses objets (interrupteurs, caméras, lieux, ordinateurs, escaliers et gaines reliés) ; miroir, rotation, copier, couper, coller et effacer emportent les objets
- Plus aucune case protégée dans l'éditeur

## 1.34
- Éditeur de cartes (jalon 2 sur 5) : nouveaux outils ╱ Ligne, ▭ Rectangle, ▮ Rectangle plein (aperçu pendant le tracé, une seule étape d'annulation) et 🎨 Matière (zones de sol par rectangle, matière au choix parmi 12, liste des zones de l'étage avec ordre et suppression)
- Sélection : Tout sélectionner, miroir gauche droite, miroir haut bas et quart de tour (centré), aussi sur le motif copié avant de le coller
- Aperçu isométrique de l'étage affiché (murs, mobilier et portes en volume, matières de sol), avec étages, rotation de la vue, zoom et déplacement
- Annuler et rétablir sur 1000 étapes ; la barre d'actions passe dans le bandeau d'outils (elle ne recouvre plus la carte)

## 1.33
- Éditeur de cartes (jalon 1 sur 5) : l'éditeur n'est plus relié aux niveaux du jeu, il édite des cartes autonomes ; bibliothèque locale (nouvelle carte vierge ou copie d'un modèle, renommer, dupliquer, supprimer avec confirmation, export et import JSON, commit GitHub dans src/maps)
- Taille libre de 8 à 100 cases, 1 à 5 étages (ajouter, copier, renommer, ordonner, supprimer) ; redimensionner une carte garde le contenu selon un ancrage 3 x 3 et annonce les objets qui sortiront
- Plein écran, zoom (boutons, molette, pincement), déplacement, annuler et rétablir sur 200 pas, copier, couper, coller, remplir, pipette, 27 types de cases groupés ; modèles livrés (démo, pot de départ) copiés à la première modification
- Les niveaux créés avec l'ancien éditeur sont repris dans la bibliothèque (une seule fois)
- Le moteur du jeu garde sa grille actuelle : « Jouer cette carte » arrive au jalon 5

## 1.32
- Clé 🔑 du panneau du chrono : deux voies nommées, « Piratage serveur » et « Neutralisation DG » (dorée quand l'indice est reçu, verte avec ✔ quand elle a servi) ; les icônes d'indice portent le même nom
- Misère : le mail de Djibril s'affiche, puis les employés en discutent (huit répliques à l'étage 1, six à l'étage 2, un monologue si un seul employé), citent leurs prénoms, évoquent le plan social de 18h ; le DG s'agace sans rire ; durée 25 s, recharge 50 s
- Bulles de parole à retour à la ligne pour les répliques longues

## 1.31
- Vidéo d'introduction : notification de réception de l'email (bruit, bandeau « Nouveau message », boîte à 38) ; la partie 3 (faux gameplay) est supprimée, la vidéo n'a plus que deux parties
- Textes allégés : lettre, SMS, fiches de présentation, dialogues, objectifs et astuces plus courts
- Indices révélés par les dialogues : une icône pulsante sous l'objectif, un clic affiche le texte, un second clic le retire ; le journal de texte du baratin est supprimé
- Baratin de Djibril : répliques plus courtes, bulles plus brèves et plus espacées
- Disco : option du menu qui s'ouvre quand Nadia pirate un PC, plus un pouvoir de la barre
- Un clic sur un PC avec Nadia sélectionnée l'envoie le pirater directement (le bouton Pirater reste pour les portes)
- Misère : les employés éclatent de rire (😂, secousses, répliques) au lieu de se lamenter
## 1.30
- Interface allégée : un bouton chapeau ⚙ regroupe les boutons secondaires (jeu, vue, partie, triche) ; seuls Pause et Vitesse restent visibles en haut à droite
- Pouvoirs allégés : icône et nom seulement, description en infobulle, pastille du nombre de gobelets, « Courir » en icône sur petit écran ; l'objectif se résume sur trois lignes sur téléphone
- Mode god : toutes les portes ouvertes ; un bouton au dessus des pouvoirs lève ou rétablit les conditions (baratin sans costume, piratage d'un PC à distance, portée de la clope)
- Docs : nouvelle page « Niveaux » (synopsis, déclenchement, sortie, événements scriptés, actions obligatoires de la démo, de l'étage 14 et des niveaux à venir ; le code 0504 sort du niveau 13)
- Revue des dialogues : intro, recrutements, répliques d'ambiance, entrées aux étages 1 et 2, équipe au complet, pot de l'étage 14 (intro, actes, vrai dialogue de la terrasse), écran de victoire
- Correction : l'heure du DG affichée (17h53) correspond à l'horloge

## 1.29
- Mini jeu du DG : Max affronte M. Vasseur au contact (5 coups à enchaîner sur les flèches, 3 vies). Défaite : Max sonné 5 s, bruit, le DG reste sur ses gardes 30 s. Victoire : le DG est assommé et Max prend le code
- Salle serveur plus difficile pour Nadia : porte sécurisée (digicode, mini jeu de mémoire de 5 touches, 3 essais, alarme et verrou bloqué 25 s en cas d'échec ; ouverte 30 s puis refermée) et caméra qui surveille l'entrée (coupée par un PC de l'étage)
- Mise à jour graphique générale : tranche et ombre portée du bâtiment, fond de ville nocturne, matières de sol par zone, ombres au pied des murs, plinthes et fenêtres à meneau, meubles détaillés et ombrés, personnages à contour et relief, ambiance de lumière propre à chaque étage, poussière, panneaux en verre et boutons en relief
- Barre d'actions mobile : libellés courts et défilement horizontal de secours
- Format de sauvegarde passé à 2 (la sauvegarde d'une version précédente n'est plus reprise)

## 1.28
- Nouveau niveau jouable : l'étage 14, le pot de départ de Sam (carte de 60 x 40 cases : salle, bar, piste, beer pong, toilettes, cuisine, bureaux, toit terrasse), protégé par le code 0504 depuis le choix du niveau
- 25 invités (8 managers dont Nico, 17 collègues dont Sam et Léa), jauge d'ivresse des invités et des héros
- Acte 1 : parler puis trinquer avec les managers, les plus saouls rentrent ; acte 2 : tournoi de beer pong (mini-jeu d'adresse qui dépend de l'ivresse, raclée = un invité part) ; acte 3 : feuilles à rouler, mise à pied si on les demande à un manager, Nico et son événement bonus ; acte 4 : rassemblement sur la terrasse et porte de l'étage 15
- Kévin s'endort s'il boit trop, les autres vomissent ; toilettes pour décuver
- La taille de la grille est fixée par session : le niveau se charge par rechargement de la page
## 1.27
- Choix du niveau : démo (parking) et 20 niveaux à venir (4 sous-sols, RDC, 15 étages), écran de paramètres avec difficulté et fond de carte
- Éditeur : rattachement d'un fond de carte à un niveau du jeu

## 1.26
- Éditeur : sélection, copier et coller de cases
- Menu « Envoyer un retour » (copie avec l'état de la partie, ou issue GitHub préremplie)
- Tests automatiques de l'IA des gardes, état par état

## 1.25
- Ordre de groupe 👥 (touche F) : les autres personnages suivent le personnage actif
- Sous-titres visuels des sons (option du menu)
- Danger lisible sans la couleur : motif du contour des cônes de vision
- Éditeur : annuler, rétablir, remplir

## 1.24
- Éditeur de niveau : sélection du niveau, peinture des 3 étages, interrupteurs, copies locales, export JSON, commit GitHub
- Les cartes passent dans src/levels/demo.json (plus de code par étage)

## 1.23
- Pouvoirs inutiles : 📸 Photo de groupe (Kévin) et 📨 Message misérable (Djibril)
- Score de fin sur 1000 avec note et classement local des 5 meilleurs
- Accessibilité : taille du texte, contraste élevé, animations et flashs réduits (menu ☰)

## 1.22
- Rotation de la vue par quarts de tour : boutons ⟲ ⟳ ou touches , et . (sol, murs, personnages, cônes et clics suivent)

## 1.21
- Code indenté avec Prettier (npm run format) et commenté : une ligne d'en-tête par fichier et un commentaire par fonction
- Murs, cloisons et baies : transparents près des personnages au lieu de se baisser
- Escalier mis en avant : zone jaune pulsante au sol et pastille ▲ ▼ qui flotte
- Mode god : les personnages se déplacent sans être repérés (bouton à côté de Debug, touche G)
- Vidéo découpée en 3 parties (mail, personnages, faux gameplay), chacune avec son bouton Passer
- Faux gameplay sur 4 niveaux imaginaires (salle serveur, garage, toit terrasse, archives) avec le vrai moteur d'affichage
- Djibril tient son téléphone avec le bras

## 1.20
- Son dès le départ : écran « Touchez l'écran pour commencer » (le navigateur exige un geste), puis musique dès la première image ; bruit de clavier pendant la frappe de la convocation
- Vidéo : 5 s de pause sur chaque profil, bandeaux sans clignotement, personnages animés pendant leur présentation (Kévin jongle avec un gobelet, Nadia fume, Djibril au téléphone, Max balaie)
- Repos en jeu : mêmes animations (cigarette, gobelet, téléphone, balai)
- Disco de Nadia : 10 s en tout, musique disco et lumières colorées
- Interrupteur : confirmation avant d'agir, noir moins prononcé, le même employé retourne rallumer après une interruption
- Documentation : recette 2, page Résultats recette qui conserve la recette 1

## 1.19
- Vidéo : pause de 3 s sur la dernière image de chaque personnage ; la course finale est du vrai gameplay : le moteur du jeu rejoue 6 actions réelles en vue isométrique sur les 3 étages
- Pouvoir inutile de Nadia : 🪩 Disco, tout l'étage danse dans les 10 s pendant 25 s ; animations de repos plus marquées
- Bouton ☰ Menu en jeu : reprendre, sauvegarder, charger, commandes, retour à l'écran titre
- Interrupteur : si l'employé parti rallumer est assommé ou lance une poursuite, un autre prend le relais
- Vidéo d'intro refaite : convocation DRH grande, longue et lisible avec pause de lecture, bandeaux de personnages plus percutants (nom géant, rôle, pouvoirs, faiblesse, pause par personnage), faux éléments de gameplay pendant la course finale, texte de fin sur bandeau opaque
- Page Recette dans la documentation (tableau Oui ou Non avec commentaires, export texte), backlog mis à jour

## 1.18
- Écran de démarrage allégé (titre, résumé, Commencer, difficulté) ; vidéo plus fluide (résolution plafonnée, taille mesurée une fois, image figée pas redessinée pendant les pauses)
- Interrupteur : tout le monde peut couper ou rallumer la lumière en le touchant
- Un simple appui pendant une course ramène à la marche ; animation de repos (idle) quand un personnage ne bouge pas ; Max nettoie au repos dans un rayon d'une case
- Caméras : coupées par Nadia, elles le restent 120 s (le support les réactive, constante CAM_OFF_S) ; une caméra qui repère quelqu'un appelle le garde le plus proche, qui marche (CAM_GUARD_SPEED) ; caméra du couloir R+2 plus lente avec une phase aveugle de 8 s toutes les 20 s
- Baratin de Djibril : plus de grande barre bleue (icône de bulle pendant la discussion), Djibril court rattraper le PNJ au lieu de le faire venir, répliques selon la catégorie du PNJ ; déguisement : on touche le corps à dépouiller
- Icône des indices clés (🔑 n/2) : code sur le serveur (manageuse) et sortie du DG seul à 18h (Brigitte)
- Backlog : pouvoirs inutiles de chaque personnage

## 1.17
- Double appui : le personnage choisi court jusqu'à sa destination puis reprend la marche (remplace l'accélération du temps de la 1.15) ; Djibril déguisé ne court pas
- Dialogues : retour à la réplique précédente par clic droit, touche flèche gauche ou retour arrière, ou bouton ◀ Retour (mobile)

## 1.16
- Vidéo d'introduction : musique de suspense puis d'action, et six temps d'arrêt (2,6 à 2,8 s) avant les changements de scène pour laisser lire les sous-titres
- Guidage : le dialogue d'introduction énonce le plan en quatre temps ; Djibril et Max annoncent leur rôle pour le code
- Objectif : touchez le cadre en haut à gauche pour voir toutes les étapes indispensables (✔ fait, ▶ en cours, ○ à venir) et qui doit agir
- Code du coffre, deux voies : Djibril (en tenue) retient la manageuse en chef et apprend où est le code, ce qui accélère Nadia (6 s au lieu de 10) ; ou Max assomme le DG et lui prend le code ; test 28

## 1.15
- Hiérarchie des ordres donnés au personnel : serveur (SMS) avant réunion, lumière, imprimante, gobelet puis café ; un gobelet ou un café ne détourne plus quelqu'un parti en salle serveur
- Interrupteur de chaque étage dessiné sur la carte (il s'éclaire quand la lumière est coupée)
- Double appui : l'action en cours (piratage, déplacement) passe à vitesse x4 jusqu'à sa fin, ou s'arrête si un garde s'en mêle ; test 27
- Texte d'objectif de l'étage 1 corrigé (plus de caméras)

## 1.14.1
- RDC : le menu du PC ne propose plus « Ouvrir la porte » (doublon du portillon bleu) ; les actions de porte ne s'affichent qu'aux étages 1 et 2
- Musique : notes remontées de deux octaves (la basse était inaudible sur un téléphone), reprise du son au premier appui
- Backlog réécrit : un bilan structuré de ce qui est en place et une liste simple de fonctionnalités attendues

## 1.14
- Musique d'ambiance procédurale adaptative : calme, tension (repéré, alerte ou dernière minute) et poursuite ; réglages de volume musique et effets dans l'aide (❓), mémorisés ; test 26 et tests unitaires du choix d'intensité

## 1.13
- Installation en application (PWA) : manifeste et service worker, le jeu se relance hors connexion une fois visité (en HTTPS)
- Tests unitaires Vitest (`npm run test:unit`) sur le pathing, la difficulté et les messages ; ajoutés à la CI avant les scénarios

## 1.12
- Bruits visualisés : un cercle orange s'étend autour de chaque bruit (course, gobelet) à la taille de sa portée
- Répliques d'ambiance selon l'avancement de la soirée (début, soirée, plan social qui approche) et lors d'une coupure de lumière ; test 25

## 1.11
- Première minute guidée : bulles contextuelles « cône », « jauge » et « se cacher », affichées une seule fois quand un garde est proche ; test 24
- Fins de partie mises en scène : courte séquence d'icônes animées (désactivée si l'animation est réduite) et réplique de clôture propres à la victoire et à chaque défaite

## 1.10
- Correctif : un appui tactile qui ouvre le menu du PC ne valide plus le premier bouton (l'imprimante se déclenchait seule) ; les boutons du menu ignorent les clics des 0,5 premières secondes
- Mobile : cibles tactiles d'au moins 44 px en portrait et en paysage, boutons rares (assistance, debug, état, sauvegarde, chargement) derrière « ⋯ » ; test 22
- Étage 2 : trois nouvelles actions de PC pour Nadia : entretien d'évaluation (la DRH quitte le couloir 25 s), « 12 copies » (Brigitte quitte son poste 25 s), avancer la réunion du comité (le DG part tout de suite, ce qui supprime l'attente) ; test 23

## 1.9
- Défaites expliquées : qui a vu et où (étage, côté, nord ou sud), y compris pour un corps découvert ; test 21
- Aperçu de partage (description, Open Graph) et couleur de thème
- Dependabot (npm hebdomadaire, actions mensuelles)
- Versions étiquetées : pousser un tag `vX.Y.Z` publie une release GitHub avec les notes du changelog

## 1.8
- Nadia : nouvelle action « Éteindre la lumière » (60 s, étage dans le noir, on n'est vu que de très près, les caméras sont aveugles) ; un employé va rallumer
- Le menu du PC ne propose plus les caméras aux étages qui n'en ont pas (RDC, étage 1)
- Difficulté : Stagiaire (12 min de jeu), Cadre (10 min, référence), Directeur (8 min, gardes plus vigilants), choisie sur l'écran d'accueil
- Durée de la partie portée à 10 min de jeu (marge de 2 min sur la solution automatique) ; le départ du DG reste à 320 s
- Réglages mémorisés : difficulté, cônes, son ; tableau unique dans `settings.ts`
- Sauvegarde automatique au premier passage à chaque étage
- Tests 19 (lumière) et 20 (difficulté, réglages, sauvegarde auto)

## 1.7
- Test 18 : une solution complète rejouée sans téléportation (RDC, code, Max, porte rouge, caméras, coffre du DG, ascenseur) gagne en moins de 8 minutes de jeu ; validé 3 fois sur 3
- Constats pour l'équilibrage (E1-2) : la fenêtre du DG (attente d'environ 60 s à l'étage 2) est longue, et la descente finale à découvert coûte deux personnages

## 1.6
- Astuces au premier usage : une bulle explique chaque pouvoir (Max, Djibril, Nadia, Kévin) et le déplacement ; chacune n'apparaît qu'une fois, mémorisée dans le navigateur
- Bouton « Revoir les astuces » dans l'écran des commandes
- Test 17 (astuces)

## 1.5
- Écran des commandes (bouton ❓ ou touche H) : tableau tactile et clavier, met le jeu en pause
- Bouton ◔ pour afficher ou masquer les cônes, et appui long sur la carte au toucher (équivalent du clic droit)
- Test 16 (aide et cônes)

## 1.4
- Sauvegarde rapide persistante (localStorage, format versionné) et bouton « Reprendre la sauvegarde » sur l'écran d'accueil
- Version et date de build affichées sur l'écran d'accueil
- CI : typecheck, lint et 15 scénarios de bout en bout avant tout déploiement
- ESLint (typescript-eslint) : `any` interdit
- Licence MIT
- Test 15 (sauvegarde persistante)

## 1.3
- Nouvelle page Backlog (docs/BACKLOG.md) : analyse 360, 10 épopées, user stories avec statut et priorité, ordre de travail proposé
- Documentation publiée sur GitHub Pages (/docs/), générée depuis les fichiers Markdown par `npm run build`
- Typage strict (strict et noImplicitAny) sur tous les modules ; zéro `any` explicite (de 200 à 0) : ordres, actions, dialogues, menu de piratage, particules et état de jeu typés dans types.ts
- Nouveau document docs/MCO.md : maintien en condition opérationnelle, paramétrage et mode opératoire du codage assisté
- Passage à Vite et TypeScript : 30 modules ES dans src/game, types du modèle (types.ts), variables partagées dans store.ts, vérification `npm run typecheck`
- Déploiement GitHub Pages automatique par GitHub Actions

## 1.2
- Horloge plus lente (8 min de jeu pour 15 min affichées)
- Menu de Nadia filtré par étage (portes, notification, café, réunion, imprimante selon ce qui existe)
- KO de Max fiable (le garde se fige), réveil après 50 s et jamais pendant qu'on prend sa tenue
- Clic droit : affiche ou masque les cônes de vision
- Cônes verts pour le support et les salariés ; le support cafte au manager, qui chasse ; les salariés ne cafent pas
- R+1 : 1 support (Hugo) et 2 salariés (Lucie, Karim)
- Le DG ne tient pas dans le seau ; Max peut vider son chariot (X)
- Imprimantes : l'impression à distance attire tout le personnel de l'étage
- Max se déplace pour poser une flaque

## 1.1
- Le menu de piratage s'affiche à chaque PC (y compris serveur : code du coffre, caméras R+2 ; accueil : portillon) et met le temps en pause
- Un PNJ planqué dans le chariot de Max ne se réveille plus ; le chariot contient 2 corps au maximum
- Djibril déguisé ne peut pas être repéré ni viré (en attendant les événements)

## 1.0
- Icône de chargement 📂 ; les portraits en bas fonctionnent toujours (liés à l'état courant) et amènent à l'étage du personnage
- Employés du support assis sur une chaise
- Menu de piratage d'un PC : ouvrir la porte, notification (salle serveur), pause café, réunion, éteindre les caméras, imprimer à distance
- Djibril peut retirer son déguisement (même bouton)
- Un PNJ baratiné a un cône de vision réduit
- Un assommé perd ses étoiles puis se réveille (30 s, plus long planqué)
- Max : 3e pouvoir Flaque (W), qui assomme 20 s le PNJ qui glisse
- Une porte ouverte reste ouverte
- Test 13 (13/13 OK)

## 0.9.2
- Déguisement : Djibril peut prendre la tenue d'un vigile, d'un agent de sécurité (Dylan) ou d'un manager assommé, même planqué (test 12)

## 0.9.1
- Vidéo d'intro deux fois plus lente (constante VSLOW dans 70_video.js)

## 0.9
- Vidéo d'intro refaite en vue à la première personne (bureau, mail de convocation, panorama des quatre collègues, SMS anonyme, course vers la porte du DG), jouée avant le menu Commencer
- #novid dans l'URL saute la vidéo

## 0.8.1
- Nadia peut pirater n'importe quel PC (T ou bureau avec écran), toujours de près ; sur R+1 le premier envoie le SMS, les autres donnent une réplique
- Employés placés devant un écran, face à lui
- Toucher le portrait d'un perso pas encore recruté ou licencié explique pourquoi et montre où il est
- Recrutement possible jusqu'à 2,6 cases

## 0.8
- Porte rouge de l'escalier R+2 : Nadia peut la pirater de près (8 s), en plus du costume de manager
- Un seul manager (Manon) à R+1 ; trois employés calmes devant leur PC (Lucie, Hugo, Karim), sans vision, avec qui on parle en les touchant
- Piratage d'un PC uniquement de près (plus à distance)
- Pirater le PC de l'open space envoie un SMS : manager et techniciens (Hugo, Karim) filent en salle serveur 45 s
- Tests 07 et 11 (11/11 OK)

## 0.7
- Clavier : les flèches déplacent le personnage sélectionné (haut = haut de l'écran, diagonales possibles), l'escalier se prend en marchant dessus. Le déplacement de la caméra passe au glisser ou au clic sur le personnage
- Boutons d'étage renommés RDC, R+1, R+2
- Test 10 ajouté (10/10 OK)

## 0.6
- Clope ciblée : Nadia la lance sur un vigile précis (Dédé au RDC), 60 s au fumoir, vue réduite
- Gobelet : le PNJ nettoie 10 s, puis va prendre un café si l'étage a une cafétéria (étage 1, nord-est)
- Nadia pirate l'ordinateur de l'open space : pause café des managers (45 s). Fini Gaëtan, le support est au téléphone
- Roger et Dylan font les cent pas, Kévin peut jeter son gobelet hors de leur vue
- Tests 02, 05, 07 réécrits (9/9 OK)

## 0.5 (refonte)
- Projet découpé en 30 fichiers sources, build en un seul HTML, 8 scénarios de test automatiques dont une chaîne complète jusqu'à la victoire.
- Export et import de l'état de la partie, mode debug avec timers et temps illimité.

## 0.4
- Baratin soutenu de Djibril (attire un PNJ, fil des bêtises), plus de brouillard.
- Étage 1 refait : Dylan devant les toilettes (gobelet vers la plante), Gaëtan au support (bug du PC par Nadia), Patrick et Manon mobiles.

## 0.3
- Pause clope : fumoir au RDC, 60 s, vue réduite. Éliminations individuelles. Vidéo d'intro (faux trailer en briques, quatre bandeaux de présentation).

## 0.2
- Départ avec Kévin et Nadia, recrutement progressif de Djibril et Max, dialogues avec choix.

## 0.1
- Première démo : quatre personnages, trois étages, détection, déguisements, piratage.
