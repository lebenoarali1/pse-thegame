# Recette 2 (version 1.20)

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
| 1.6 | La course finale montre la vraie vue isométrique du jeu qui tourne (étages 0, 1 et 2) avec 6 vraies actions : gobelet, clope, baratin, disco, caméras coupées, lumière coupée |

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
| 7.1 | Le bouton 🪩 Disco lance un mode qui dure 10 s en tout (pas plus), pendant lequel les PNJ de l'étage dansent |
| 7.2 | Une musique disco joue pendant ces 10 s, puis la musique normale revient |
| 7.3 | Des lumières colorées balaient l'écran pendant ces 10 s, puis retour à l'éclairage normal |
| 7.4 | Les danseurs voient toujours Nadia et ses coéquipiers : un repérage reste possible |
| 7.5 | Le disco a une recharge de 45 s |

## 8. Dialogues

| N° | À vérifier |
|---|---|
| 8.1 | Clic droit, flèche gauche ou bouton ◀ Retour ramène à la réplique précédente |

## 9. Ordres des employés

| N° | À vérifier |
|---|---|
| 9.1 | Le SMS du serveur reste prioritaire sur le gobelet et le café |
| 9.2 | Le gobelet prend le pas sur le café |
