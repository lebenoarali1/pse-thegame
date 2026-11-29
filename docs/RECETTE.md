# Recette 2 (version 1.40)

Pour chaque ligne, touchez le bouton de la colonne Résultat : — (non testé), puis Oui, puis Non. Ajoutez un commentaire si besoin. Tout est mémorisé dans ce navigateur. Les boutons « Copier » en bas donnent un texte à me coller. Les résultats de la recette 1 sont conservés dans la page [Résultats recette](recette-resultats.html).

Cette recette reprend ce qui a changé depuis la recette 1, et tout ce qui n'avait pas été testé. Ce qui était validé sans commentaire n'est pas repris.

<b id="rcount"></b>

## 1. Vidéo d'introduction

| N° | À vérifier |
|---|---|
| 1.1 | Au lancement du jeu, un écran « Touchez l'écran pour commencer » s'affiche, et la musique démarre dès la première image de la vidéo |
| 1.2 | Un bruit de clavier se fait entendre pendant que la convocation DRH est tapée |
| 1.3 | Chaque profil (Kévin, Nadia, Djibril, Max) reste affiché 5 s sur sa dernière image avant le suivant |
| 1.4 | Le bandeau de chaque personnage apparaît une seule fois, sans clignoter au début (Nadia, Djibril, Max) |
| 1.5 | Les personnages s'animent pendant leur présentation : Kévin jongle avec un gobelet, Nadia fume, Djibril est sur son téléphone, Max balaie |
| 1.6 | La vidéo est découpée en 2 parties : 1 mail et SMS, 2 présentation des personnages (le faux gameplay est supprimé) |
| 1.7 | Chaque partie a son bouton Passer (« Passer la vidéo n/2 ») qui saute à la suivante ; à la fin de la 2, retour à l'écran titre |
| 1.8 | Partie 1 : à la réception de l'email, une notification (bruit, bandeau « Nouveau message ») apparaît sur le bureau et la boîte passe de 37 à 38 messages |
| 1.9 | Djibril au repos regarde son téléphone en le tenant avec le bras plié |
| 1.11 | Près d'un personnage, les murs deviennent transparents (ils ne se baissent plus) |
| 1.12 | Les escaliers sont bien visibles : zone jaune qui pulse au sol et pastille ▲ ▼ au-dessus |
| 1.13 | Les boutons ⟲ ⟳ (ou , et .) tournent la vue d'un quart de tour sur les 3 étages ; sol, murs, personnages, cônes de vision, portes et escaliers restent cohérents |
| 1.14 | Après rotation, un clic ou un toucher envoie bien le personnage à l'endroit visé, et les actions (gobelet, piratage) ciblent le bon élément |
| 1.10 | Mode god (bouton à côté de Debug, ou touche G) : les personnages ne sont plus repérés par les gardes |

## 2. Repos (idle)

| N° | À vérifier |
|---|---|
| 2.1 | Après environ 1,5 s d'immobilité en jeu : Nadia fume, Kévin jongle avec un gobelet, Djibril regarde son téléphone, Max balaie (balai visible) |
| 2.2 | Max au repos nettoie les flaques dans un rayon d'une case |

## 3. Lumière et interrupteur

| N° | À vérifier |
|---|---|
| 3.1 | Toucher un interrupteur envoie le personnage, puis une confirmation s'affiche (Éteindre la lumière ou Rallumer, et Annuler), le temps est en pause |
| 3.2 | Le noir est moins prononcé qu'avant, on voit encore les décors |
| 3.3 | Si l'employé parti rallumer est interrompu (poursuite), c'est lui qui retourne rallumer ensuite, pas un autre |
| 3.4 | Nadia peut toujours couper la lumière depuis un PC, et un employé vient rallumer |

## 4. Caméras

| N° | À vérifier |
|---|---|
| 4.1 | Étage 2 uniquement : le menu de Nadia ne propose les caméras que là où il y en a |
| 4.2 | Des caméras coupées par Nadia restent éteintes 120 s, puis le support les réactive |
| 4.3 | Une caméra qui repère quelqu'un appelle le garde le plus proche, qui vient à pied (pas en courant) |
| 4.4 | Au R+2, Nadia peut traverser le premier couloir : la caméra est plus lente et aveugle 8 s toutes les 20 s |

## 5. Djibril

| N° | À vérifier |
|---|---|
| 5.1 | Pendant le baratin, plus de grande barre bleue qui traverse l'écran (une bulle 💬 s'affiche) |
| 5.2 | Djibril court rattraper le PNJ au lieu que le PNJ vienne à lui |
| 5.3 | Les répliques changent selon la catégorie du PNJ (vigile, manager, employé, technicien, assistante) |
| 5.4 | Pour se déguiser, on touche le corps à dépouiller au lieu que Djibril y aille tout seul |

## 6. Indices et objectifs

| N° | À vérifier |
|---|---|
| 6.1 | L'icône 🔑 n/2 en haut à gauche s'actualise (code sur le serveur, DG seul à 18h) |
| 6.2 | Parler trois fois à la manageuse donne l'indice 1, trois fois à Brigitte donne l'indice 2 |
| 6.3 | Toucher le cadre d'objectif liste les étapes indispensables |

## 7. Disco de Nadia

| N° | À vérifier |
|---|---|
| 7.1 | Disco est une option du menu qui s'ouvre quand Nadia pirate un PC (plus de bouton dans la barre des pouvoirs) : il dure 10 s en tout, les PNJ de l'étage dansent |
| 7.2 | Une musique disco joue pendant ces 10 s, puis la musique normale revient |
| 7.3 | Des lumières colorées balaient l'écran pendant ces 10 s, puis retour à l'éclairage normal |
| 7.4 | Les danseurs voient toujours Nadia et ses coéquipiers : un repérage reste possible |
| 7.5 | Le disco ne peut pas être relancé sur le même PC tout de suite (recharge de 45 s) |

## 10. Pouvoirs inutiles de Kévin et Djibril

| N° | À vérifier |
|---|---|
| 10.1 | Kévin a un bouton 📸 Photo : un flash blanc, tous les PNJ de l'étage se figent 3 s avec ✌️ au-dessus de la tête, puis repartent ; recharge 40 s |
| 10.2 | Djibril a un bouton 📨 Misère : les employés (pas les vigiles) se figent 8 s avec 😢 et une phrase accablée ; recharge 40 s |
| 10.3 | Une astuce s'affiche au premier usage de chacun des deux pouvoirs |

## 11. Score de fin et accessibilité

| N° | À vérifier |
|---|---|
| 11.1 | À la victoire, l'écran de fin montre un score sur 1000, une note S à D, le détail (temps, discrétion, équipe) et le classement local des 5 meilleurs |
| 11.2 | Le score baisse avec les alertes et les gardes assommés ; il est conservé après rechargement de la page |
| 11.3 | Menu ☰ : Taille du texte (normale, grande, très grande) agrandit le chrono, les dialogues, les boutons d'action et les fenêtres |
| 11.4 | Menu ☰ : Contraste élevé donne des panneaux noirs à bordure blanche et texte blanc |
| 11.5 | Menu ☰ : Animations et flashs réduits supprime le flash de la photo, les lumières colorées du disco et les transitions ; ces trois réglages sont conservés au rechargement |

## 12. Éditeur de niveau (remplacé par l'éditeur de cartes, voir la section 20)

| N° | À vérifier |
|---|---|
| 12.1 | L'écran titre a un bouton « 🔑 Administration » ; après le code 1234, le sous-menu « Éditeur de cartes » ouvre l'éditeur plein écran (section 20) |
| 12.2 | Commit sur GitHub, avec un jeton qui a le droit d'écrire sur le dépôt : un fichier src/maps/xxx.json apparaît dans le dépôt, puis dans les modèles livrés de tout le monde après `git pull` et déploiement |
| 12.3 | « Copier le JSON » met la carte dans le presse-papiers |

## 13. Ordre de groupe, sous-titres, danger sans couleur

| N° | À vérifier |
|---|---|
| 13.1 | Le bouton 👥 (ou touche F) active l'ordre de groupe : les autres personnages de l'étage rejoignent le personnage actif et se placent derrière lui ; un second appui l'arrête |
| 13.2 | Un personnage occupé (piratage, action) ou qui a reçu un ordre précis ne suit pas tant qu'il n'est pas libre |
| 13.3 | Menu ☰ : Sous-titres des sons affiche en bas de l'écran « 🔊 Bruit près de ... », « Alerte : ... vous a repéré », « Musique disco » pendant 2,5 s ; réglage conservé |
| 13.4 | Les cônes de vision se lisent sans la couleur : pointillés fins (calme), tirets épais (soupçon), trait plein très épais (poursuite) |
| 13.5 | Éditeur : ↶ Annuler et ↷ Rétablir reviennent sur les dernières modifications (1000 pas) ; 🪣 Remplir peint d'un coup toute la zone de cases identiques |

## 14. Copier-coller dans l'éditeur, retour joueur

| N° | À vérifier |
|---|---|
| 14.1 | Éditeur : ⬚ Sélection puis glisser le doigt trace un rectangle en pointillés ; « Copier » annonce le nombre de cases copiées et passe en collage ; « Couper » fait de même et vide la zone |
| 14.2 | 📋 Coller puis toucher une case pose le motif avec son coin haut gauche à cet endroit (aperçu au survol) ; ce qui dépasse de la carte est ignoré ; Annuler fonctionne |
| 14.3 | Menu ☰ : « Envoyer un retour » ouvre une fenêtre avec une zone de texte |
| 14.4 | « Copier le retour avec l'état de la partie » met dans le presse-papiers : ton texte, la version, l'appareil, les réglages, le moment de la partie et l'état complet (JSON) |
| 14.5 | « Créer une issue GitHub » ouvre une nouvelle issue préremplie (titre et contexte, sans l'état complet) |

## 15. Choix du niveau

| N° | À vérifier |
|---|---|
| 15.1 | Le menu Administration (code 1234, section 26) a un sous-menu « Choix du niveau » ; il affiche la démo (le parking) puis 20 niveaux : 4 sous-sols (-4 à -1), le rez-de-chaussée et 15 étages |
| 15.2 | Seule la démo est active ; les 20 autres sont grisés avec 🔒 et ne s'ouvrent pas |
| 15.3 | Toucher la démo ouvre l'écran de paramètres : difficulté (un appui change de niveau de difficulté) et fond de carte (liste déroulante : la carte livrée et les copies de l'éditeur rattachées à ce niveau) |
| 15.4 | « Commencer ce niveau » lance la partie avec la difficulté et le fond de carte choisis ; l'écran titre rappelle « Niveau : ... · carte : ... » |
| 15.5 | Les cartes de l'éditeur ne sont plus rattachées aux niveaux du jeu (jalon 5 : bouton « Jouer cette carte ») ; seuls les fonds de carte déjà enregistrés restent proposés |

## 16. Étage 14 : le pot de départ de Sam

| N° | À vérifier |
|---|---|
| 16.1 | Choix du niveau : « 🔑 Étage 14 : le pot de départ de Sam » est actif ; le toucher ouvre un pavé numérique |
| 16.2 | Un code faux (0000) affiche « Code incorrect » ; le code 0504 recharge la page sur l'étage 14 ; le code n'est plus redemandé dans la même session |
| 16.3 | L'écran titre annonce l'étage 14 ; « Choix du niveau » puis la démo et « Commencer ce niveau » ramènent à la démo |
| 16.4 | Les quatre héros sont réunis dans la grande salle (60 x 40 cases) ; le bandeau affiche « Acte 1 » et la chaîne Managers, Tournoi, Pétard, Terrasse |
| 16.5 | Les 25 invités circulent autour de leur coin (bar, piste, cuisine, bureaux, terrasse) ; les managers portent la mention « Manager » |
| 16.6 | Actions : 💬 Parler, 🍻 Trinquer, 🚽 Toilettes ; toucher un invité sans action choisie lui parle |
| 16.7 | Acte 1 : un manager refuse de trinquer avant qu'on lui ait parlé ; Nico ne boit jamais ; la jauge violette des invités et des héros monte à chaque santé |
| 16.8 | Acte 1 terminé quand les 7 managers qui boivent sont saouls : les 4 plus saouls rentrent par l'escalier, les autres restent (Nico reste toujours) |
| 16.9 | Un héros à 100 d'ivresse : Kévin s'endort 25 s (💤), les autres vomissent sur place ; 🚽 Toilettes ramène l'ivresse à 20 |
| 16.10 | Acte 2 : 🏓 Beer pong envoie le héros à la table de la salle sud-ouest et ouvre le mini-jeu ; arrêter le curseur dans la zone verte touche un gobelet ; la zone rétrécit et bouge quand l'ivresse monte |
| 16.11 | Chaque gobelet marqué par l'adversaire fait boire le héros ; trois manches gagnées terminent le tournoi ; une manche perdue se rejoue |
| 16.12 | Une défaite avec 3 gobelets ou plus restant à l'adversaire fait partir un collègue (jamais Sam ni Léa) |
| 16.13 | Acte 3 : les cravates tombent, plus aucun manager reconnaissable ; 📄 Feuilles à un manager ordinaire met le héros à pied 90 s (🚫, aucun ordre accepté) |
| 16.14 | Léa donne des feuilles : le héros roule le pétard en 4 s et l'acte 4 démarre |
| 16.15 | Nico donne des feuilles sans mise à pied, annonce « Événement bonus » (compté dans « événement(s) » du bandeau) et file fumer au coin fumeur de la terrasse |
| 16.16 | Acte 4 : tout le monde monte sur la terrasse ; une fois les quatre héros et la plupart des invités réunis, le dialogue (provisoire) se lance puis la porte « ÉTAGE 15 » passe au vert |
| 16.17 | Avec la porte ouverte, un héros seul ne passe pas : « Attendez les autres » ; tous à la porte, l'écran « Étage 14 terminé » s'affiche |
| 16.18 | La vue tourne (⟲ ⟳) sans défaut sur la grande carte ; l'animation reste fluide sur mobile |

## 17. Mini jeux de la démo et mise à jour graphique

| N° | À vérifier |
|---|---|
| 17.1 | Étage 1, nord-ouest : l'entrée de la salle serveur est fermée par une porte cyan « SRV » ; Kévin, Djibril et Max ne peuvent pas la franchir |
| 17.2 | Une caméra (étage 1, sud de la porte) balaie l'entrée du serveur ; se faire voir dans son cône remplit la jauge comme avec un garde ; un PC de l'étage la coupe (action « Éteindre les caméras », 2 min) |
| 17.3 | Nadia, près de la porte (3 cases), la touche : le digicode s'ouvre en surimpression, le temps de jeu est en pause |
| 17.4 | Digicode : une séquence de 5 touches s'allume, puis 9 s pour la rejouer (souris, tactile ou pavé numérique 1 à 9) ; une erreur ou le temps écoulé coûte un essai (3 en tout) et relance la séquence |
| 17.5 | Digicode réussi : « Porte du serveur ouverte 30 s » ; la porte se referme ensuite. On en sort toujours librement, on n'y rentre que par piratage ou derrière un employé qui l'ouvre (ex. après la notification de Nadia) |
| 17.6 | Digicode raté (3 essais) : alarme, bruit qui attire les gardes proches, verrou bloqué 25 s (« Verrou bloqué : encore N s ») ; Abandonner ne coûte rien |
| 17.7 | Max touche le DG de près : le combat s'ouvre en surimpression (au lieu d'un coup immédiat) ; les autres gardes s'assomment toujours en 0,7 s |
| 17.8 | Combat : 5 coups à placer en pressant la flèche affichée avant la fin de l'anneau (boutons, flèches du clavier ou ZQSD) ; une erreur ou un retard coûte une vie (3 vies), le temps par coup raccourcit |
| 17.9 | Combat gagné : le DG s'effondre, Max trouve le code du coffre (6969) ; combat perdu : Max est sonné 5 s (💫), le bruit attire du monde, le DG reste sur ses gardes 30 s (refus affiché avec le temps restant) ; Abandonner ne coûte rien |
| 17.10 | Les trois étages ont une ambiance propre (tons du sol, lumière chaude ou froide), les murs ont plinthe, ombres au sol et fenêtres à meneau, les bureaux portent clavier, tasse ou papiers, les personnages ont contour et relief |
| 17.11 | Fond de ville nocturne flou derrière le bâtiment, tranche du bâtiment visible sous le sol, poussière légère dans la lumière (désactivée par l'option d'animations réduites) |
| 17.12 | Sur téléphone (390 px), les quatre boutons d'action tiennent sur une ligne et le jeu reste fluide |

## 18. Bouton chapeau, pouvoirs allégés, mode god, dialogues

| N° | À vérifier |
|---|---|
| 18.1 | En haut à droite, seuls Pause, Vitesse et le bouton ⚙ restent visibles ; ⚙ déplie un panneau avec quatre groupes (Jeu, Vue, Partie, Triche) |
| 18.2 | Dans le panneau : Groupe, Cônes, Tactique, rotation gauche et droite, zoom + et -, Menu, Aide, Son, Sauver, Charger, État, God, Debug (le bouton Temps n'apparaît qu'en mode debug) |
| 18.3 | Un appui sur la carte, la touche Échap ou ⚙ referme le panneau, sans donner d'ordre de déplacement ; ouvrir le menu, l'aide, l'état ou une sauvegarde referme aussi le panneau |
| 18.4 | Sur téléphone (390 px et 844 x 390), le panneau tient à l'écran et tous ses boutons font au moins 44 px |
| 18.5 | Les touches G, D, F, V, H, virgule et point fonctionnent toujours, panneau fermé |
| 18.6 | La barre des pouvoirs affiche l'icône et le nom seulement ; la description passe en infobulle (survol) ; la pastille bleue de Kévin indique les gobelets restants ; « Courir » devient une icône sur petit écran |
| 18.7 | Sur téléphone (390 px), les quatre pouvoirs de Djibril ou Nadia tiennent sans défilement ou avec un défilement discret |
| 18.8 | Mode god : toutes les portes (bleues, rouge, DG, serveur) sont ouvertes et franchissables ; en le coupant, elles se referment (rien n'est resté déverrouillé) |
| 18.9 | Mode god : un bouton « Pouvoirs à condition : libres » apparaît au dessus de la barre des pouvoirs ; il bascule en « normaux » ; il disparaît quand le mode god est coupé |
| 18.10 | Conditions libres : Djibril baratine sans costume et à distance (11 cases, sans être de face), Nadia pirate un PC à distance, la clope de Nadia porte au delà de 9 cases ; une pastille 👼 marque les pouvoirs concernés |
| 18.11 | Conditions normales (bouton sur « normaux ») : le déguisement, la portée et la présence devant le PC sont de nouveau exigés |
| 18.12 | Docs : la page « Niveaux » est dans le menu du site de documentation (synopsis, déclenchement, sortie, événements, actions obligatoires ; le code 0504 comme sortie du niveau 13 et accès à l'étage 14) |
| 18.13 | Dialogues : intro, recrutements de Djibril et de Max, entrée aux étages 1 et 2, équipe au complet, pot de l'étage 14 (intro, passages d'acte, terrasse) sont réécrits ; aucun texte « à écrire » ne reste dans le jeu |
| 18.14 | L'événement du DG annonce 17h53 (heure de l'horloge à 320 s) |

## 19. Vidéo en 2 parties, indices en icône, clic sur PC, misère

| N° | À vérifier |
|---|---|
| 19.1 | Vidéo : seulement deux parties (mail et SMS, puis présentation des personnages) ; le faux gameplay a disparu, l'écran titre suit la présentation de Max |
| 19.2 | Vidéo, partie 1 : une notification d'email arrive avec un bruit, le bandeau « Nouveau message » reste lisible puis s'efface |
| 19.3 | Textes allégés : lettre de la DRH, SMS, fiches de présentation, dialogues, objectifs et astuces tiennent en une ou deux phrases courtes |
| 19.4 | Baratin de Djibril : plus de journal de texte en bas de l'écran ; seules de courtes bulles au dessus des têtes, une à la fois |
| 19.5 | Quand Brigitte ou Manon livre une information, une icône pulse sous l'objectif (🖥️ Piratage serveur ou 🥊 Neutralisation DG) ; un clic affiche le titre et le texte, un second clic le retire |
| 19.6 | Les icônes d'indice font au moins 44 px sur téléphone ; dans le panneau du chrono, la clé 🔑 affiche deux voies : « Piratage serveur » et « Neutralisation DG », en doré quand l'indice est reçu, en vert avec ✔ pour la voie utilisée, barrée pour l'autre une fois le code obtenu |
| 19.7 | Nadia sélectionnée : toucher un PC l'envoie le pirater directement, sans passer par le bouton Pirater ; le menu du PC s'ouvre à son arrivée |
| 19.8 | Le bouton Pirater reste utilisable pour une porte (bleue, rouge) ; toucher un PC avec un autre personnage le déplace simplement |
| 19.9 | Le menu du PC propose « Disco » ; le choisir lance 10 s de danse, de musique et de lumières |
| 19.10 | Misère de Djibril : l'objet du mail s'affiche (« Le chat est mort, il pleut dans l'open space ») ; les employés de l'étage rient (😂, secousses) et en discutent, personne ne se lamente ; les vigiles ne rient pas |
| 19.11 | Étage 1 : huit répliques enchaînées entre Manon, Lucie, Hugo et Karim (le plafond qui fuit, six mois sans rire, qui est Djibril, l'évolution des effectifs de 18h) ; les prénoms sont cités |
| 19.12 | Étage 2 : Brigitte et Mme Lambert en parlent (le CV « disrupteur de verticales ») ; M. Vasseur ne rit pas, il s'agace (« Qui est ce Djibril ? ») ; avec un seul employé, il commente seul |
| 19.13 | Les bulles de parole longues passent à la ligne au lieu de s'étirer sur l'écran |

## 20. Éditeur de cartes : bibliothèque, taille, étages, zoom

| N° | À vérifier |
|---|---|
| 20.1 | Le menu Administration propose « Éditeur de cartes » ; l'éditeur s'ouvre plein écran avec le modèle « Démo : le parking » et un bandeau « Modèle livré : toute modification crée votre copie » |
| 20.2 | Première modification d'un modèle : une copie « Copie de ... » est créée et enregistrée, le modèle reste intact ; le bandeau disparaît |
| 20.3 | 📚 Cartes : liste « Mes cartes » (ouvrir, ⧉ dupliquer) et « Modèles livrés » (démo, pot de départ 60 x 40, ⧉ Copie) ; les anciens niveaux créés avec l'ancien éditeur y figurent une seule fois |
| 20.4 | ➕ Nouvelle carte : nom, taille libre de 8 à 100 cases en largeur et en hauteur, 1 à 5 étages, pourtour muré en option, quatre tailles prédéfinies (24 x 14, 40 x 30, 60 x 40, 100 x 100) ; les valeurs hors limites sont ramenées dans la plage |
| 20.5 | Une carte 100 x 100 à 5 étages reste fluide : défilement, zoom et peinture sans à-coups sur téléphone |
| 20.6 | Onglets d'étages (RDC, R+1 ...) : un toucher change d'étage ; 🏢 Étages permet de renommer, monter ▲, descendre ▼, dupliquer ⧉ et supprimer 🗑 (jamais le dernier ; 5 au maximum) |
| 20.7 | ⋯ puis 📐 Taille de la carte : nouvelle largeur et hauteur, ancrage 3 x 3 (le contenu reste collé à un coin ou au centre), pourtour refait en option, prévisualisation du nombre d'objets qui sortiront de la carte ; Annuler revient à la taille précédente |
| 20.8 | Zoom : boutons + et − (⤢ ajuste la carte à l'écran), molette, pincement à deux doigts ; le pincement ne peint rien ; un doigt peint, l'outil ✋ (ou clic droit, ou barre d'espace) déplace la vue |
| 20.9 | Palette : crayon, remplir, pipette (reprend le type de la case touchée), sélection, coller, puis 34 types de cases groupés (structure, mobilier, passages, spécial) avec leur couleur |
| 20.10 | Le nom de la carte se change en haut ; la barre du bas affiche la taille, le nombre d'étages, le zoom et les coordonnées de la case survolée |
| 20.11 | ⋯ puis 📤 : export JSON (copier ou télécharger), import (coller le texte ou choisir un fichier) qui crée une nouvelle carte ; un JSON invalide est refusé avec un message |
| 20.12 | ⋯ puis 🗑 Supprimer cette carte : demande une confirmation par un second appui ; impossible sur un modèle livré |
| 20.13 | Fermer puis rouvrir l'éditeur (ou recharger la page) rouvre la dernière carte avec toutes ses modifications |
| 20.14 | Raccourcis : Ctrl+Z annuler, Ctrl+Y ou Ctrl+Maj+Z rétablir, + et − zoom, 0 ajuste, Échap ferme le panneau puis l'éditeur |

## 21. Éditeur de cartes : dessin confortable

| N° | À vérifier |
|---|---|
| 21.1 | Outils ╱ Ligne, ▭ Rectangle (contour) et ▮ Rect. plein : on glisse d'un coin à l'autre, un aperçu coloré suit le doigt, la forme se pose au relâchement en une seule étape d'annulation ; un second doigt (pincement) annule la forme en cours |
| 21.2 | Une forme tracée vers le haut ou la gauche donne les mêmes cases ; ce qui dépasse de la carte est ignoré |
| 21.3 | Outil 🎨 Matière : la barre sous la carte affiche la matière courante ; glisser un rectangle pose une zone de sol (le sol vide prend la couleur de la matière), les zones existantes s'entourent de pointillés |
| 21.4 | Le bouton de la matière (ou ⋯ puis 🎨 Matières de sol) ouvre la liste des 20 matières (dont neuf moquettes de couleurs différentes) et les zones de l'étage : la plus haute recouvre les autres, ▲ ▼ changent l'ordre, 🗑 supprime ; tout est annulable |
| 21.5 | Sélection : « Tout » sélectionne l'étage entier ; ⇆ (miroir gauche droite), ⇅ (miroir haut bas) et ↻ (quart de tour, centré sur la zone) transforment le contenu sélectionné en une étape d'annulation |
| 21.6 | Après Copier, la barre propose les mêmes ⇆ ⇅ ↻ pour retourner ou tourner le motif avant de le coller (taille affichée) |
| 21.7 | La barre d'actions est dans le bandeau d'outils du bas (elle ne recouvre pas la carte et ne la décale pas) |
| 21.8 | ⋯ puis 👁 Aperçu isométrique : l'étage affiché en 3D (murs, mobilier et portes en volume, matières de sol) ; boutons d'étage, ↺ ↻ tournent la vue, ⤢ ajuste, glisser déplace, pincer ou molette zoome |
| 21.9 | Annuler et rétablir conservent jusqu'à 1000 étapes (plus de 200 modifications d'affilée restent annulables) |
| 21.10 | Le bandeau d'outils garde sa position de défilement quand on choisit une case en bas de la liste |

## 22. Éditeur de cartes : objets et propriétés

| N° | À vérifier |
|---|---|
| 22.1 | Le modèle « Démo : le parking » arrive avec ses objets : 3 interrupteurs ⚡, 3 caméras 📷 (cônes rouges), fumoir et cafétéria, 3 ordinateurs, un coffre, une sortie, 4 escaliers et 2 gaines reliés (point vert sur la case) |
| 22.2 | Outil 👆 Objet : toucher un objet le choisit (cadre jaune) ; un second toucher sur la même case passe à l'objet suivant ; la barre du bas affiche son nom et ⚙ Régler, 🗑 |
| 22.3 | « Objets à poser » : ⚡ Interrupteur, 📷 Caméra, ☕ Cafétéria, 🚬 Fumoir, 🖨 Imprimante, 🗣 Salle de réunion, 🚩 Départ ; toucher la carte pose l'objet, un second toucher au même endroit le sélectionne sans doublon |
| 22.4 | Glisser un objet libre avec l'outil Objet le déplace (une seule étape d'annulation) ; les objets attachés à une case (escalier, gaine, PC, coffre, sortie) se déplacent avec un copier-couper-coller |
| 22.5 | Caméra : direction (0 à 359°), balayage, durée, champ et portée ; le cône se redessine ; le balayage apparaît en pointillés quand elle est choisie ; les valeurs hors limites sont ramenées |
| 22.6 | Interrupteur : zone éclairée par 4 nombres, « Prendre la zone sélectionnée » reprend la sélection de la carte, « Tout l'étage » la remet à -1 |
| 22.7 | Lieux et départ : genre (cafétéria, fumoir, imprimante, salle de réunion) et nom |
| 22.8 | Ordinateur : un objet apparaît dès qu'on pose la case 💻 ; nom et cases à cocher pour les actions du menu (porte, notification, café, réunion, caméras, impression, entretien, copies, disco, lumière) |
| 22.9 | Escalier et gaine : point vert quand ils sont reliés, rouge sinon ; panneau « Liaison » : 🎯 Choisir sur la carte (bandeau, on peut changer d'étage, un toucher à côté d'un passage ne fait rien, Annuler), ✨ Relier automatiquement (escalier montant vers l'escalier descendant de l'étage du dessus), Aller à l'autre extrémité, Délier |
| 22.10 | Effacer ou repeindre la case d'un escalier supprime son objet et défait le lien de l'autre extrémité ; Annuler remet les deux |
| 22.11 | Porte : « Niveau d'accès » change le type (bleue, rouge, direction, digicode, vitrée, verrouillée, déverrouillée) ; mobilier : orientation Aucune, Nord, Est, Sud, Ouest, avec une flèche sur la case |
| 22.12 | Miroir, quart de tour, copier, couper, coller et effacer emportent les objets de la zone ; un collage ne duplique pas un lien |
| 22.13 | Plus de cases protégées : tout se peint partout (les escaliers, PC, coffre et sortie ne sont plus verrouillés) |

## 23. Éditeur de cartes : PNJ et rondes

| N° | À vérifier |
|---|---|
| 23.1 | Le modèle « Démo : le parking » arrive avec ses PNJ (vigiles, managers, employés, DRH, assistante, direction) et leurs rondes ; les caméras restent des objets |
| 23.2 | Outil 🧍 PNJ : toucher un PNJ le choisit (cercle jaune, nom), le glisser le déplace (une seule étape d'annulation), toucher à côté le désélectionne |
| 23.3 | « PNJ à poser » : employé, vigile, manager, sécurité, DRH, assistante, direction ; toucher la carte pose un PNJ du type avec ses valeurs de vision et de vitesse, un prénom libre ; un second toucher sur la même case le choisit sans doublon |
| 23.4 | Barre du PNJ : résumé (nombre de points, durée d'un tour), ⚙ Régler, ✏️ Ronde, ▶ Aperçu, 🗑 |
| 23.5 | ✏️ Ronde : chaque toucher sur la carte ajoute un point (numéro, tronçons dessinés en suivant les murs, flèches) ; toucher un point le choisit, le glisser le déplace ; − et + règlent son attente par demi-seconde, + Insérer ajoute un point au milieu, 🗑 Point le retire, ↩ Dernier point, Vider |
| 23.6 | Cône de vision de chaque PNJ arrêté par les murs et les portes fermées ; plus marqué pour le PNJ choisi ; PNJ sans ronde : extrémités du balayage en pointillés |
| 23.7 | Durée d'un tour : circuit (retour au premier point), aller-retour (les points du milieu sont attendus deux fois) ou une seule fois (durée du parcours) ; le départ différé s'ajoute à la durée du parcours |
| 23.8 | ⚠ Un départ ou un point dans un mur, ou sans chemin à pied depuis le point précédent, est tracé en rouge pointillé et signalé dans la barre et dans le panneau ; l'alerte disparaît quand on corrige ou annule |
| 23.9 | ⚙ Réglages : nom, type (reprend vision et vitesse), champ de vision, portée, vitesse, parcours, départ différé, pauses café et cigarette, attente de chaque point ; sans ronde : direction du regard, balayage, durée ; valeurs hors limites ramenées |
| 23.10 | ▶ Aperçu : tous les PNJ de l'étage parcourent leur ronde (attentes, retours, départs différés) avec leur cône ; × 1, 2, 4, 8 règle la vitesse ; ⏹ Stop ; toute modification arrête l'aperçu ; la carte n'est pas modifiée |
| 23.11 | Copier, couper, coller, miroir, quart de tour et effacer emportent les PNJ dont le départ est dans la zone, avec leur ronde ; un PNJ collé reçoit un nouvel identifiant et un nom libre |
| 23.12 | Dupliquer un PNJ, le supprimer (bouton ou touche Suppr), annuler et rétablir ; un PNJ d'un autre étage n'est plus choisi quand on change d'étage |
| 23.13 | Les PNJ sont enregistrés dans la bibliothèque, exportés et importés (valeurs bornées) ; redimensionner décale les PNJ et abandonne ceux qui sortent de la carte |

## 24. Éditeur de cartes : contrôle et versions

| N° | À vérifier |
|---|---|
| 24.1 | Pastille dans la barre d'état : « ✔ Jouable », ou le nombre d'erreurs (❌) et d'avertissements (⚠) ; elle se met à jour un instant après chaque modification, annulation comprise |
| 24.2 | Les départs sont les repères 🚩 (le moteur placera un héros à chacun) : sans départ, ou avec un départ dans un mur, la carte n'est pas jouable ; sans case ⬆ Sortie non plus |
| 24.3 | Toucher la pastille ouvre le contrôle : bilan, nombre de départs et de sorties, longueur du chemin et nombre d'étages traversés, une ligne par remarque |
| 24.4 | Toucher une remarque change d'étage, centre la carte et pose un repère rouge sur la case concernée ; le repère disparaît au prochain toucher |
| 24.5 | Sortie inaccessible (murée, ou sans escalier relié) : erreur ; chemin qui passe par une porte verrouillée : avertissement ; les portes bleue, rouge, direction, digicode, vitrée et déverrouillée se franchissent |
| 24.6 | Avertissements : escalier ou gaine sans lien, ordinateur, coffre ou lieu inaccessible depuis le départ, PNJ dans un mur, point de ronde inaccessible |
| 24.7 | « Montrer le chemin » : trait vert pointillé du départ (rond vert) à la sortie (rond jaune), sur chaque étage traversé, escaliers et gaines compris |
| 24.8 | La démo livrée n'a aucune erreur ; ses quatre départs portent le nom du héros qui en part |
| 24.9 | ⋯ Actions, 🕘 Versions : un modèle livré n'a pas d'historique ; une carte à vous garde une version « À l'ouverture » et une version automatique toutes les 10 minutes de travail, huit au plus (les automatiques partent d'abord) |
| 24.10 | 💾 Enregistrer la version actuelle, avec un nom facultatif ; une carte identique à la dernière version n'est pas enregistrée deux fois |
| 24.11 | Restaurer remplace la carte (le nom actuel est gardé), garde l'état d'avant dans une version « Avant la restauration » et reste annulable ; 🗑 supprime une version ; supprimer la carte supprime son historique |

## 25. Éditeur de cartes : jouer sa carte

| N° | À vérifier |
|---|---|
| 25.1 | Le bouton ▶ de la barre du haut (et ⋯ Actions, ▶ Jouer cette carte) lance la carte : le jeu se recharge directement sur elle, sans vidéo ni introduction, avec le nom de la carte en haut |
| 25.2 | Carte avec une erreur ❌ : le contrôle s'ouvre et rien ne se lance ; carte avec seulement des avertissements ⚠ : un écran propose « Jouer quand même » ou « Voir les remarques » |
| 25.3 | Carte trop grande (par exemple 100 × 100) : le bouton explique la limite (environ 60 × 40 sur 3 étages, 80 × 60 sur 1 étage) et ne lance rien |
| 25.4 | Les quatre héros partent des départs 🚩 (un héros réservé à son départ, les autres sur les départs restants, ou autour du premier) ; les boutons d'étage portent les noms des étages de la carte |
| 25.5 | Les PNJ posés patrouillent sur leur ronde (circuit, aller-retour, parcours unique, pauses, départ différé), les caméras balaient, les cônes de vision sont arrêtés par les murs |
| 25.6 | Escaliers et gaines reliés : on change d'étage au bon endroit ; l'interrupteur éteint la lumière de son étage ; les ordinateurs ouvrent un menu limité aux actions réglées dans l'éditeur |
| 25.7 | Les PNJ réglés « pause café » ou « pause cigarette » vont à la cafétéria ou au fumoir de leur étage de temps en temps |
| 25.8 | Victoire quand tous les héros encore en jeu sont près d'une sortie ⬆ : écran « Sortie atteinte » avec le score ; pas de bouton de reprise |
| 25.9 | « Quitter cette carte » dans l'écran de départ ramène à la démo ; la démo livrée et le pot de départ se jouent aussi comme cartes |
| 25.10 | Limites connues : noms des ordinateurs sans effet, histoire de la démo absente, « Évaluation » et « Copies » ont besoin d'un PNJ DRH ou assistante |

## 26. Cartes de bureaux livrées

| N° | À vérifier |
|---|---|
| 26.1 | L'écran titre n'a plus que « 🔑 Administration » (plus de boutons Choix du niveau ni Éditeur de cartes) ; il demande un code à 4 chiffres, un mauvais code est refusé, 1234 ouvre le menu avec « Choix du niveau » et « Éditeur de cartes » (le code n'est plus redemandé dans la session) ; « Retour » ferme le menu, et la fermeture d'un sous-menu ramène à l'Administration |
| 26.2 | Choix du niveau, « Cartes de bureaux (10 plans) » (sans second code) : la liste donne cinq plans du plus petit au plus grand, chacun sans PNJ puis avec PNJ, avec la taille et le nombre d'étages ; un toucher lance la carte, ← revient à la liste des niveaux |
| 26.3 | Sans PNJ : aucun garde ni caméra, on peut explorer à son rythme jusqu'à la sortie ⬆ ; avec PNJ : vigiles en ronde, manager, employés à leur poste, DRH et assistante, caméras |
| 26.4 | Aucun PNJ ne voit les héros à l'instant du départ (quelques secondes pour s'organiser) ; les pauses café et cigarette envoient certains employés à la cafétéria ou au coin fumeur |
| 26.5 | « Siège sur deux étages » : départ à l'étage sur la terrasse, escalier central, gaine entre la salle de réunion et le bureau du DG, sortie au rez-de-chaussée dans l'accueil |
| 26.6 | Une fois le code de l'Administration saisi, les cartes apparaissent aussi dans l'éditeur (📚 Cartes, modèles livrés) ; elles se dupliquent pour être modifiées |
| 26.7 | Matières de sol : neuf moquettes de couleurs (bleue, grise, rouge, verte, orange, violette, beige, turquoise, jaune), terrasse et pelouse ; une pastille de couleur accompagne chaque matière |
| 26.8 | Nouveaux éléments de la palette : cloison vitrée (on voit à travers, on ne passe pas), table de réunion (des cases voisines forment une longue table), fontaine à eau, armoire, canapé, pouf ; ils s'affichent dans l'éditeur, l'aperçu isométrique et le jeu |
| 26.9 | Kévin repéré sur une carte livrée : il est écarté mais la partie continue avec les autres héros (pas de message sur le coffre du DG) |

## 27. Missions : moteur et éditeur

| N° | À vérifier |
|---|---|
| 27.1 | Éditeur, bouton ⋯ puis « 🎯 Mission » : titre, briefing (une ligne vide sépare les paragraphes), texte de fin, durée en secondes (0 : selon la difficulté, sinon 60 à 3600) |
| 27.2 | Palette, « Objet : clé, badge, dossier, clé USB » : l'objet se pose sur la carte ; dans ses réglages : nom, icône, obligatoire ou bonus, héros autorisé, indice |
| 27.3 | Ordinateur, réglages : case « Télécharger un fichier (mission) » avec nom du fichier, obligatoire ou bonus, indice ; le téléchargement est fait par Nadia (10 s) |
| 27.4 | Le panneau Mission liste les objectifs déduits des objets posés ; un toucher centre la carte dessus ; un objectif bonus est signalé |
| 27.5 | Messages minutés : ajout, seconde, qui parle (bandeau ou un héros), texte, suppression ; au plus 12 ; toute modification s'annule avec ↶ |
| 27.6 | Une mission entièrement vidée (titre, textes, durée, messages) disparaît de la carte |
| 27.7 | Contrôle de la carte : objectif obligatoire inaccessible = erreur, bonus inaccessible = remarque, message minuté après la fin = remarque |
| 27.8 | Jouer : l'écran titre affiche le titre de la mission, les paragraphes du briefing et la liste des objectifs ; le panneau d'objectif en jeu suit la progression |
| 27.9 | Un héros ramasse un objet en passant dessus ; si le porteur est pris, l'objet est perdu ; un objet réservé à un autre héros est refusé avec un message |
| 27.10 | La sortie est refusée (« Pas encore : ... ») tant qu'un objectif obligatoire manque ; à la victoire : texte de fin, temps, bonus au score, record de la carte |

## 28. Démo bis : La Liste

| N° | À vérifier |
|---|---|
| 28.1 | Administration, Choix du niveau : « Démo bis : La Liste » lance la carte ; l'écran titre affiche « La Liste », le briefing en quatre paragraphes et six objectifs (trois obligatoires, trois bonus) |
| 28.2 | Les boutons d'étage portent un nom court (RDC, R+1, R+2) ; le nom complet apparaît au survol |
| 28.3 | Départ : les quatre héros à l'accueil du RDC, aucun PNJ ne les voit ; portillon bleu et caméra de couloir à passer |
| 28.4 | Max seul prend le badge de Corinne (message sinon) ; il marche inaperçu du RDC au R+1 jusqu'au bureau de la DRH |
| 28.5 | Nadia télécharge « liste_des_departs.xlsx » à la salle serveur (digicode ou derrière un employé), 10 s de piratage |
| 28.6 | Kévin rejoint le bureau du DG par les gaines (local technique, salle serveur, bureau) et prend le dossier |
| 28.7 | Au R+2, « Réunion urgente » depuis le secrétariat emmène le DG et l'assistante au comité de direction ; la porte de la direction reste ouverte |
| 28.8 | Les trois bonus se prennent ; la sortie est refusée tant qu'un objectif obligatoire manque ; victoire au quai avec le texte de fin et le bonus au score |
| 28.9 | Les messages minutés s'affichent (bandeau et bulles de héros) ; le temps suit la difficulté |

## 29. Enchaînement et version 2.0

| N° | À vérifier |
|---|---|
| 29.1 | Fin de la démo : le bouton « Enchaîner : Démo bis, La Liste » lance la carte ; après une défaite, il n'apparaît pas |
| 29.2 | Fin de la Démo bis ou de toute carte jouée : bouton « Retour à la démo » |
| 29.3 | Record par mission : le meilleur score de chaque carte est conservé séparément, « Premier score » puis « Nouveau record » ou « Record de la carte » |
| 29.4 | Parcours complet à la main sur téléphone : démo, enchaînement, briefing, trois étages, victoire au quai, retour à la démo |
| 29.5 | Éditeur sur téléphone : panneau Mission, ajout d'un objet à récupérer, d'un téléchargement et d'un message minuté, puis jeu de la carte |

## 8. Dialogues

| N° | À vérifier |
|---|---|
| 8.1 | Clic droit, flèche gauche ou bouton ◀ Retour ramène à la réplique précédente |

## 9. Ordres des employés

| N° | À vérifier |
|---|---|
| 9.1 | Le SMS du serveur reste prioritaire sur le gobelet et le café |
| 9.2 | Le gobelet prend le pas sur le café |
