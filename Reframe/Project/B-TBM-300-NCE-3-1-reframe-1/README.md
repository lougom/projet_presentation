# REFRAME — Turn features into customer value

Projet Epitech (B-TBM-300) — Commanditaire fictif : Northbank Retail (Margaux Delaporte, VP Commerce).

> **La valeur n'est plus dans la production, elle est dans la décision.**
> On ne nous juge pas sur le produit choisi, mais sur **l'écart** entre l'offre initiale du marché et l'offre retravaillée.

## 1. Le sujet en bref

Prendre un produit qui se vend mal, comprendre pourquoi, identifier la vraie cible, le transformer en offre désirable, puis le mettre en scène dans une **boutique en ligne entièrement générée par IA (vibe coding)**.

Les 5 décisions humaines (non déléguables à l'IA) :

1. Le produit de départ
2. Le segment cible prioritaire
3. La transformation d'une caractéristique en bénéfice
4. La cohérence des 4P et le prix
5. La curation critique de ce que l'IA produit

Règles de travail : *décider avant de produire* · *tout justifier* · *penser client* · *rester cohérent* · *garder une trace*.

## 2. Produit choisi

**Poudre de substitut de repas (meal replacement powder).**

Choix parmi : écouteurs à conduction osseuse, bague de suivi du sommeil, gestionnaire de mots de passe, appli de langues, croquettes premium, **poudre repas**, hydropulseur.

- **Poudre de départ :** Bertrand (substitut de repas bio, gammes Active pour le sport). Proposition à valider par l'équipe. Détail : `docs/01-diagnostic.md`.
- **Pourquoi celui-ci :** seule marque restant après un entonnoir de 34 marques : poudre substitut de repas, bio certifié, repas complet, gammes pour le sport (voir `research/poudres.md`). Cible visée : sportifs amateurs, débutants compris, qui veulent du bio (hypothèse à valider).
- **Nom de l'offre retravaillée (nom de marque fictif) :** _À COMPLÉTER_ — on renomme l'offre pour ne pas utiliser de marque réelle.

## 3. Équipe

Équipe de 4 personnes. Rôles à définir.

| Nom | Rôle principal |
|-----|----------------|
| _À COMPLÉTER_ | _À définir_ |
| _À COMPLÉTER_ | _À définir_ |
| _À COMPLÉTER_ | _À définir_ |
| _À COMPLÉTER_ | _À définir_ |

## 4. Livrables attendus et avancement

### Étape 1 — Choisir le produit, comprendre le marché

| Livrable | Contenu exigé | Statut |
|----------|---------------|--------|
| Fiche diagnostic (1 page) | Produit, mode de vente actuel, cause objective de la sous-performance (avis clients + forums + signaux de vente, **plusieurs sources**), écart valeur réelle / offre actuelle **en une phrase** | ☐ |
| Dossier cible : persona | Persona basé sur des **données** : combien de personnes interviewées, qui, comment, profils variés (pas de « selfie »), verbatims | ☐ |
| Dossier cible : problème utilisateur | Formulé du point de vue du client, compréhensible par un inconnu dès la première lecture | ☐ |
| Dossier cible : analyse concurrentielle | Même produit / même problème autrement / **ne rien acheter**, sur des axes choisis et justifiés + pourquoi ce segment plutôt qu'un autre | ☐ |

### Étape 2 — Transformer la solution en offre

| Livrable | Contenu exigé | Statut |
|----------|---------------|--------|
| Matrice caractéristique → bénéfice | Pour chaque ligne : on parle à la **tête, au portefeuille ou aux tripes** ? | ☐ |
| Proposition de valeur | Attentes de la cible vs ce que l'offre apporte, côte à côte | ☐ |
| Positionnement | **Une phrase** | ☐ |
| Personnalité de marque | Ton, valeurs, promesse en 2–3 lignes | ☐ |
| Tableau des 4P | Chaque levier justifié et cohérent avec les autres | ☐ |
| Prix | Justifié par les coûts, la concurrence et la **disposition à payer réelle** (qui a dit qu'il paierait, à quel prix il a reculé) | ☐ |

> ⚠️ **Aucun visuel ni génération avant que persona et positionnement soient verrouillés.**

### Étape 3 — Boutique en ligne (vibe coding)

- [ ] Boutique fonctionnelle, navigation évidente
- [ ] Pages produit orientées bénéfice : **un seul bénéfice par page**, titre et description clairs
- [ ] Nombre de pages et découpage par usages/profils, **justifiés**
- [ ] Identité visuelle cohérente (logo, couleurs, typographie)
- [ ] Parcours d'achat complet jusqu'au panier
- [ ] Au moins un asset externe (pub, post, bannière) dans le même langage
- [ ] **Journal de curation IA** : outils utilisés, sorties rejetées ou retravaillées, et pourquoi
- [ ] Choix d'outils justifiés
- [ ] Canal de distribution visé en réel (Place) et pourquoi

Contraintes légales : cas d'étude uniquement, boutique **non publiée**, **aucun asset officiel** réutilisé (logos, photos), tous les visuels sont **régénérés**. On observe les concurrents, on ne les copie pas.

### Avant la soutenance

- [ ] Test de l'offre auprès de personnes ressemblant à la cible, en situation réelle (retours bruts, y compris ceux qui piquent)
- [ ] Objectifs de lancement chiffrés (1–2 indicateurs : taux de conversion, panier moyen…), présentés comme des cibles et non des mesures
- [ ] Pitch deck
- [ ] Présentation comparant l'offre de départ et l'offre retravaillée
- [ ] Démo live de la boutique, fluide

## 5. Structure du dépôt

```
.
├── README.md
├── ai-curation-log.md        # Journal de curation IA
├── docs/
│   ├── 01-diagnostic.md      # Fiche diagnostic (1 page)
│   ├── 02-cible.md           # Persona, problème, concurrence, segment
│   ├── 03-offre.md           # Matrice bénéfices, valeur, positionnement, marque
│   ├── 04-4p.md              # 4P et prix
│   └── 05-tests-et-objectifs.md
├── research/                 # Verbatims, grilles d'entretien, sources
├── store/                    # Boutique (HTML/CSS/JS, sans build)
│   ├── index.html
│   ├── css/style.css
│   ├── js/main.js
│   └── assets/               # Visuels générés, logo
└── pitch/                    # Deck, comparatif avant/après, asset externe
```

## 6. Lancer la boutique

Pas de build : ouvrir `store/index.html` dans un navigateur, ou lancer un petit serveur local :

```bash
cd store && python -m http.server 8000
```

## 7. Stack et outils IA

| Usage | Outil | Pourquoi ce choix |
|-------|-------|-------------------|
| Code de la boutique | HTML/CSS/JS simple, généré par LLM | Pas de build, démo rapide et sans lag |
| Copy, analyse, rédaction | LLM génératif texte (modèle exact : _À COMPLÉTER_) | _À COMPLÉTER_ |
| Visuels | _À COMPLÉTER_ | Tous les visuels doivent être régénérés (pas d'asset officiel) |

## 8. Journal de décisions (résumé)

| Date | Décision | Alternatives écartées | Raison |
|------|----------|-----------------------|--------|
| _À COMPLÉTER_ | Produit : poudre repas | Autres produits de la liste | _À COMPLÉTER_ |

Le détail des sorties IA rejetées ou retravaillées est dans `ai-curation-log.md`.

## 9. Indicateurs de succès du lancement (cibles)

| Indicateur | Cible | Justification |
|------------|-------|---------------|
| Taux de conversion | _À COMPLÉTER_ | |
| Panier moyen | _À COMPLÉTER_ | |

## 10. Références

- Brief : `reframe-project.pdf` (v0.2.2)
