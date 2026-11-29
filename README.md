# PLAN SOCIAL

Jeu d'infiltration isométrique humoristique (esprit Desperados / Commandos), dans un open space. Quatre collègues virés à 18h doivent récupérer la clé du coffre du DG et sortir ensemble par l'ascenseur de service.

## Utilisation

```
npm install       # une seule fois
npm run dev       # jeu sur localhost, rechargement automatique
npm run build     # construit dist/
npm run typecheck # vérification TypeScript
npm run lint      # ESLint
npm test          # lance tous les scénarios (npm run build avant ; Chrome + Playwright Python requis)
python3 tests/run_all.py chaine   # un seul scénario (filtre sur le nom)
```

Ajouter `#novid` à l'URL pour sauter la vidéo d'intro. Le déploiement sur GitHub Pages est automatique à chaque push sur `main` (workflow `.github/workflows/pages.yml`).

## Documents

- `docs/GAME_DESIGN.md` : histoire, personnages, pouvoirs, règles, étages, solutions, backlog. C'est la référence à modifier pour piloter le projet.
- `docs/NIVEAUX.md` : fiche de chaque niveau (synopsis, déclenchement, sortie, événements scriptés, actions obligatoires), à tenir à jour à chaque nouveau niveau.
- `docs/ARCHITECTURE.md` : carte des fichiers et marche à suivre pour ajouter un pouvoir, un PNJ, un étage ou un texte.
Les docs sont aussi publiées en ligne : https://lebenoarali1.github.io/pse-thegame/docs/

- `docs/MCO.md` : maintien en condition opérationnelle, paramétrage, mode opératoire avec Claude.
- `CHANGELOG.md` : historique des versions.

## Missions, éditeur et Démo bis

- Une carte de l'éditeur peut porter une mission : briefing, objets à récupérer, fichiers à télécharger (Nadia), objectifs bonus, durée, messages minutés, texte de fin
- La fin de la démo propose la Démo bis, « La Liste » : trois étages, trois objectifs, trois bonus, plusieurs routes
- Menu Administration (code 1234) : choix du niveau, éditeur de cartes, cartes de bureaux livrées
- Générateurs : `npx vite-node scripts/gen-demo-bis.ts` et `npx vite-node scripts/gen-maps.ts` (ids au hasard, ne les relancer que pour changer une carte)

## Debug en jeu

- Bouton 🐞 ou touche D : timers (horloge, caméras, portes, recharges, état de chaque garde).
- Bouton ∞ (visible en debug) : supprime la limite de 18h.
- Bouton 📋 : exporte l'état exact de la partie (à envoyer pour rejouer une situation) ou en charge un.
