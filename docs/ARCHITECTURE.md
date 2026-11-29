# Architecture

## Principe
Le jeu est écrit en TypeScript, en vrais modules ES (`src/game/*.ts`), construits par Vite. `src/main.ts` charge le style puis `game/boot.ts`, qui lance la boucle.
- **Types du modèle** : `game/types.ts` (Character, Enemy, GameState, Store). Les champs ajoutés par les mécaniques passent par un index souple, à resserrer au fil du temps.
- **Variables partagées** (vue courante, pause, zoom, état `S`...) : objet `ST` du module `store.ts`, par exemple `ST.view`, `ST.S`.
- **Vérifications** : `npm run typecheck`, puis `npm run build` et `npm test`.

## Carte des fichiers

| Fichier | Contenu |
|---|---|
| utils | helpers (clamp, iso, angles), dimensions de grille |
| mapHelpers | outils de dessin de carte (room, hline, vline, put) |
| levels | niveaux du jeu (src/levels/*.json : 3 étages et interrupteurs) ; la carte en données (`#` mur, `.` sol, `1 2 3` portes niveaux 1 à 3, `U N` escaliers, `V` gaine, `X` ascenseur, `S` coffre, `T` terminal, `c r d p m b x` mobilier) |
| maps | modèle pur des cartes de l'éditeur (format v2 : taille 8 à 100, 1 à 5 étages, objets, PNJ), validation, redimensionnement, étages, JSON, bibliothèque locale (localStorage `plansocial.maps.*`) |
| mapTemplates | modèles livrés (démo, pot de départ, fichiers src/maps/*.json) |
| mapCheck | contrôle d'une carte : départs, sortie, atteignabilité sur tous les étages (escaliers et gaines reliés), objets inaccessibles, remarques sur les PNJ, chemin du départ à la sortie |
| mission, missionRun | missions : `mission.ts` (pur) définit `Mission`, les objectifs déduits des objets (`goalsOf`), les limites ; `missionRun.ts` les joue (ramassage, porteur pris, téléchargement, messages minutés, refus de la sortie, lignes d'objectif) |
| scripts/gen-demo-bis.ts, scripts/maps-lib.ts | génération de la carte livrée « Démo bis » (objets à récupérer, téléchargements, mission) et outils communs de dessin et de contrôle des cartes livrées |
| customLevel | niveau jouable d'une carte de l'éditeur : départs des héros, PNJ au format du moteur (ronde dépliée), caméras, escaliers et gaines, lieux, actions des ordinateurs, sorties, limite de taille (`tooBig`) ; lu par levelData quand `plansocial.custom` est posé |
| scripts/maps-lib.ts, scripts/gen-maps.ts | générateur des dix cartes livrées (`npx vite-node scripts/gen-maps.ts`) : outils de dessin, objets, PNJ et contrôles (jouable, rondes, départs hors de vue) ; écrit `src/maps/*.json` |
| mapHistory | historique des versions d'une carte dans le navigateur (huit au plus, automatiques espacées de 10 minutes) |
| mapNpcs | PNJ des cartes de l'éditeur : types, chemins à pied (Dijkstra), analyse d'une ronde (durée du tour, points inaccessibles), trajectoire horodatée pour l'aperçu, cônes de vision, déplacement avec une sélection |
| mapObjects | objets des cartes de l'éditeur : types et propriétés, synchronisation avec les cases (`syncObjects`), liens entre escaliers et gaines, contrôles |
| gridOps | opérations pures sur des grilles de caractères (miroir, rotation, ligne, rectangle) |
| editorState, editorTools, editorObjects, editorNpcs, editorView, editorIso, editor | éditeur de cartes : état et annulation, outils de dessin (trait, remplissage, sélection), canvas (zoom, pincement, déplacement, formes glissées), aperçu isométrique, interface (panneaux, bibliothèque, matières, réglage des objets, import et export, commit) |
| levelData | zones de sol, escaliers, gaines, fumoirs (`SMK`) |
| pathing | A*, ligne de vue, cônes de vision |
| castData | personnages (pouvoirs `ACT`, apparences `APP`, départs `makeChars`) et PNJ (`makeEnemies`) |
| texts | tous les textes drôles : dialogues d'intro et de recrutement, bavardages, baratin, pauses clope |
| clues | icônes cliquables des indices révélés par les dialogues |
| video | vidéo d'introduction en deux parties (mail, présentation des personnages) |
| state | état de la partie `S` (100 % JSON, sérialisable), terminaux |
| sound | synthèse sonore |
| dialogues | moteur de dialogues avec choix |
| messages, noise | bulles, toasts, bruit (`hear`), pause clope (`breakSmoke`) |
| movement | déplacement, portes, escaliers |
| powers | actions des pouvoirs (`doAction`), arrivée à destination (`arrive`), tâches (`updateBusy`) |
| updateChars | mise à jour des personnages, baratin, élimination |
| enemiesAi | IA des PNJ : patrouille, regarder, poursuite, pause, appel, bug |
| events | événements chronométrés (17h50, 17h55...) |
| logicLoop | boucle logique, victoire, défaite |
| 50 à 54 | rendu : sols pré-rendus, formes, personnages, visibilité, boucle de rendu |
| ui, input | HUD (cartes, boutons, objectifs), souris, tactile, clavier |
| video | vidéo d'introduction |
| boot | démarrage |
| party/layout | carte 60 x 40 de l'étage 14 générée par le code (pure, testée en unitaire : connexité) et lieux importants `SPOTS` |
| party/cast | les 25 invités (`GUESTS`, `makeGuests`), tolérances à l'alcool, répliques |
| party/script | scénario du pot : actions des héros (`partyAction`), invités, ivresse, actes 1 à 4, mise à pied, Nico, rassemblement, porte ; `partyUpdate` remplace la logique des gardes |
| party/pong | mini-jeu de beer pong (fenêtre DOM + canevas), accès de test `PONG` |
| minigames/box | fenêtre commune des mini jeux (surimpression, pause du temps de jeu rendue dans l'état d'avant), silhouette dessinée par code |
| minigames/dgFight | combat de Max contre le DG : 5 coups à placer sur des flèches (3 vies), accès de test `DGFIGHT` |
| minigames/lockpick | digicode de la porte du serveur : séquence de 5 touches à mémoriser, 3 essais, accès de test `LOCKPICK` |
| minigames/hooks | branchement dans la partie : `dgBattle` (Max au contact du DG), `crackDoor` (Nadia devant une porte 4), délais d'ouverture, de verrou et de garde |

## Mini jeux et porte sécurisée

Les mini jeux sont des surimpressions DOM avec leur propre boucle `requestAnimationFrame` : à l'ouverture le temps de jeu est mis en pause (`ST.paused`), à la fermeture la pause revient à son état d'avant. Ils rendent `true` (réussi), `false` (échec, pénalité) ou `null` (abandon, sans pénalité) à une fonction de retour. La porte `4` (digicode) n'est ouverte par personne : seul le piratage de Nadia (`crackDoor`) lui donne un `doorHack` de 30 s. Contrairement aux portes 1 à 3 (que `dLatch` laisse ouvertes), elle se referme ; un personnage placé dans la zone `server` l'ouvre pour sortir et un employé qui s'approche l'ouvre aussi. L'action `ko` sur le DG passe par `dgBattle` ; le délai de garde du DG est `Enemy.fightCd`. Les caméras de l'étage 1 sont coupées par l'action de PC `cam` (`team.camsOff`).

## Rendu : couches

Le sol de chaque étage est pré-rendu une fois (`renderFloors.ts` : tranche du bâtiment, matières par zone via `groundDetail`, ombres au pied des murs via `edgeShade`). À chaque image : fond de ville (`buildBokeh`, une seule image), sol, tuiles et personnages triés en profondeur (`renderShapes.ts` : `wallFx` pour plinthes et arêtes, `shadowBox` pour les meubles ; `renderPeople.ts` : relief et contour via `tone`), voile de lumière par étage (`GRADE`), halos et poussière.

## Étage 14 : grille dynamique par session

La taille de la grille (`W`, `H` dans utils.ts) est fixée au chargement de la page : 24 x 14 pour la démo, 60 x 40 quand `sessionStorage['plansocial.party']` vaut `1` (drapeau `PARTY`). Le choix du niveau protégé par le code 0504 positionne ce drapeau puis recharge la page, ce qui évite tout état résiduel (sols en cache, tableaux `WH`/`WA`, `DOORS`). Avec `PARTY`, `levelData` fournit la carte générée, les zones et des listes vides (`STAIRS`, `VENTS`, `SMK`, `CAFE`), `newState` crée les 25 invités (`Enemy.guest`) et l'état `party`, `update()` appelle `partyUpdate` à la place de la logique des gardes, et `doAction` laisse la soirée traiter ses propres actions. Les invités sont des `Enemy` sans champ de vision : ils profitent du rendu, des bulles et du ciblage. Un invité parti est marqué `ko` et `hidden`. L'ivresse des héros est `Character.drunk`. Essais : `__G.partyJump(n)` saute à l'acte n, `__G.PONG` force les lancers.

## Cartes de l'éditeur jouées

Même principe que le pot de départ : `sessionStorage['plansocial.custom']` porte l'identifiant d'une carte, lue au chargement (`CMAP` dans utils.ts) ; `W`, `H` et `NF` viennent de la carte (1 à 5 étages, 8 à 100 cases). L'éditeur écrit une copie de jeu (`plansocial.map.play`, `savePlayCopy`) puis recharge la page avec `#novid`. `levelData` construit `CL = buildLevel(CMAP)` (customLevel.ts) et en tire grilles, zones, escaliers, gaines, fumoirs, cafétérias, imprimantes, salles de réunion et interrupteurs. `state.newState` prend les héros de `CL.starts` et les PNJ de `CL.enemies`. Les menus des ordinateurs (`pcMenu.pcAvail`) lisent les propriétés `a_*` de l'objet ordinateur. Côté jeu, `CL` désactive l'histoire de la démo (événements, clés, vidéo, introduction) ; la victoire est testée dans `logicLoop` (héros restants à moins de 3,4 cases d'une sortie) ; `breaks()` envoie les PNJ à pause café ou cigarette. Limite : un canevas de sol par étage (`tooBig`).

Les cartes de `src/maps/livre-*` (dix cartes de bureaux) sont lues par `shippedMaps()` (mapTemplates.ts) ; elles ne sortent dans la bibliothèque de l'éditeur que si le code du menu Administration (1234) a été saisi dans la session (`ADMIN_KEY` = `sessionStorage['plansocial.unlock.admin']`, mapTemplates.ts ; l'écran titre n'a que le bouton `bAdmin`, qui ouvre `admBox` contenant `bLevels` et `bEditor`), et « Choix du niveau » les lance par `playShipped` (levelSelect.ts), qui écrit la copie de jeu puis recharge la page. Les moquettes de couleur sont les matières `carpet_*` (`CARPET_COL`, `isCarpet` dans maps.ts) ; les nouveaux décors (`G M w a F u`) sont dessinés par `decor()` (renderShapes.ts).

## Recettes

**Ajouter un texte drôle** : `game/texts.ts` (listes `BAR`, `CHAT`, `BRK_SAY`, `RECRUIT`, `introSteps`).

**Ajouter un PNJ** : une ligne dans `makeEnemies` (castData.ts) : `E(id, nom, type, étage, x, y, {fov, range, sp, route:[{x,y,wait,face}], scan:{base,amp,period}})`. Types connus : vigile, manager, beaugosse, drh, assistante, dg, employe, camera. Un nouveau type demande une apparence dans `APP`, un rôle dans `ROLE` et des répliques dans `CHAT`.

**Ajouter un pouvoir** : 1) une entrée dans `ACT` (castData.ts) avec `mode` (`auto`, `tile`, `enemy`, `hack`) ; 2) un `else if(k==='...')` dans `doAction` (36) ; 3) l'effet de fin de tâche dans `updateBusy` si le pouvoir dure ; 4) un scénario de test.

**Ajouter un étage** : une grille de plus dans le fichier de niveau (`src/levels/demo.json`), zones `ZN`, escaliers `STAIRS`, `MAP`/`FLOORC` (boucles `for f<3` à passer à N+1 : chercher `f<3`).

**Modifier un réglage** : portées, durées et vitesses sont dans les données de PNJ et dans `doAction`. Le tableau des valeurs est dans `docs/GAME_DESIGN.md`.

## Tests
`tests/lib.py` lance Chrome, sert `dist/` en local et charge la page avec `#novid` et fait avancer le temps par pas de 0,05 s (`g.run(secs)`). Les crochets `window.__G` (fin de `99_main`) donnent accès à l'état et aux actions. Chaque fichier de `tests/scenarios/` expose `main()` et doit lever une assertion en cas d'échec. Un scénario par énigme, plus la chaîne complète (gardes rendus aveugles : elle teste les règles, pas la furtivité).
