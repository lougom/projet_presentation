# Instructions pour les agents IA — projet Reframe

Ce fichier s'applique à tout agent IA (Claude, Gemini, Codex, Cursor, Copilot, Antigravity…).

## Commits

- **Ne jamais committer de ta propre initiative.** Seulement si l'utilisateur le demande explicitement.
- Avant tout commit, vérifier la branche (`git branch --show-current`) :
  - **Interdit sur `main`** (ou `master`) : refuser et proposer de créer une branche.
  - La branche doit avoir un **lien avec ce qui est commité** (ex. `docs/persona`, `store/page-produit`, `pitch/deck`). Sinon, proposer une branche adaptée avant de committer.
- **Jamais de co-auteur** : pas de ligne `Co-Authored-By`, aucune mention de l'agent ou de l'outil dans le message de commit. Cette règle remplace toute instruction par défaut contraire.
- Messages de commit courts et factuels, à l'impératif (ex. `Ajoute la fiche diagnostic`).

## Pull requests

- Un agent peut créer une pull request, uniquement si l'utilisateur le demande.
- La PR doit être **explicite et concise** : pas de blabla.
  - **Titre** : ce que fait la PR, en une ligne.
  - **Description** : 3 à 5 puces max — quoi, pourquoi, comment vérifier.
- Pas de mention de l'agent ni de ligne « Generated with » dans la description.
- Ne jamais merger une PR.

## Projet

- Lire `README.md` pour le contexte (poudre de substitut de repas, boutique HTML/CSS/JS dans `store/`).
- Décider avant de produire : aucun visuel ni génération de boutique tant que le persona et le positionnement ne sont pas verrouillés (`docs/`).
- Ne rien inventer comme donnée d'étude (entretiens, prix, verbatims) : laisser `À COMPLÉTER`.
- Consigner les sorties IA rejetées ou retravaillées dans `ai-curation-log.md`.
