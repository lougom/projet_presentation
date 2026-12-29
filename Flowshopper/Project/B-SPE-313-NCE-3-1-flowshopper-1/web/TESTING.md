# Flowshopper | Tests (équipe web)

Comment le site est testé, comment lancer chaque suite, et pourquoi le seuil de couverture est celui-là. Issue #39 ; CI de l'issue #5.

1. [Strategy](#1-strategy)
2. [Unit tests](#2-unit-tests)
3. [End-to-end tests](#3-end-to-end-tests)
4. [Accessibility checks](#4-accessibility-checks)
5. [Coverage](#5-coverage)
6. [Continuous integration](#6-continuous-integration)
7. [Manual checks](#7-manual-checks)
8. [Running the tests](#8-running-the-tests)

## 1. Strategy

Chaque critère « Terminé quand » d'une issue a au moins un test qui le prouve, au niveau le moins cher qui suffit :

| Niveau | Ce qu'il prouve | Outil | Volume (3 déc. 2026) |
|---|---|---|---|
| Serveur | Règles métier, droits, consentements, format des réponses, contrat des événements, contre une vraie base PostgreSQL | Vitest + Supertest | 23 fichiers, 170 tests |
| Contrat | Le mock de la reco (et la vraie API de Louis) respecte `CONTRACT.md` | Vitest | 13 tests |
| Bout en bout | Les parcours réels dans un vrai navigateur, ordinateur et téléphone, avec le temps réel et Stripe simulé | Playwright | 32 fichiers, 117 tests × 2 appareils |
| Accessibilité | Aucune violation axe-core (WCAG 2.1 AA) sur chaque page testée | axe-core dans Playwright | 28 fichiers e2e |
| Intégration | Le site sert les vraies suggestions de l'API de Louis | Vitest, à la demande | 1 fichier |
| À la main | Lecteur d'écran, vrai smartphone, vrais paiements Stripe | Section 7 | à chaque grosse évolution |
| Performance | Temps de réponse et ressources, avant et après optimisation | `web/perf` (voir `ARCHITECTURE.md`, section 6) | à la demande |

Pas de base simulée côté serveur : les tests parlent à PostgreSQL, comme en production. Ce qui est extérieur au site (reco, Stripe) est remplacé par un faux serveur local ou par le mock, jamais par un appel réseau réel.

## 2. Unit tests

### Serveur (API et base)

Dans `web/server/test/`, un fichier par domaine (`cart`, `payment`, `consents`, `myData`, `sales`, `retention`, `backoffice-privacy`…). Chaque test passe par l'API comme un navigateur (Supertest, cookies de session), puis vérifie la base quand l'effet compte (stock décrémenté, événement rejeté avec sa raison, consentement historisé).

- **Droits** : chaque route réservée est testée avec le bon rôle et avec un rôle sans droit (`401`, `403`), et les données d'un autre villageois répondent `404`.
- **Contrat des événements** : chaque type de `contract/schemas/event.schema.json`, valide et invalide, avec la raison de rejet attendue.
- **Services extérieurs** : faux serveur HTTP local pour la reco (coupée, lente, en erreur), faux client Stripe et webhooks signés par le test lui-même.
- **Base partagée** : les fichiers tournent l'un après l'autre (`fileParallelism: false`) ; chaque test crée ses propres données et les supprime, ou mesure un écart avant/après plutôt qu'une valeur absolue.

### Contrat avec la reco

- `web/mock-reco/test/contract.test.ts` vérifie que le mock suit `CONTRACT.md` : les 5 features et la recherche réordonnée, le format des suggestions, la sécurité (jamais un allergène déclaré, jamais une rupture), les erreurs explicites, les écritures du site (profil, ruptures, effacement).
- La même suite tourne contre la vraie API : `RECO_API_URL=http://localhost:8000 npm test --workspace mock-reco`.
- `web/server/test/reco.integration.test.ts` (`npm run test:reco`) vérifie le site branché sur la vraie API de Louis : format, erreurs, compte sans historique, suggestions réellement servies, temps de réponse vu par le site. Ignoré par `npm test` et par la CI, qui n'ont pas l'API de Louis.

## 3. End-to-end tests

Dans `web/e2e/`, Playwright lance le vrai serveur (`npm start`) avec **le mock de la reco** (`web/mock-reco`, aux formats de `CONTRACT.md`) et un **faux Stripe** (`e2e/fake-stripe.ts`). Chaque test tourne sur deux tailles d'écran : **ordinateur** (Chrome, 1280 × 720) et **téléphone** (Pixel 7, portrait).

| Parcours | Fichiers |
|---|---|
| Connexion, inscription, « Bienvenue » puis « Bon retour » | `connexion`, `inscription`, `preferences` |
| Catalogue, recherche, filtres, comparaison, fiche produit | `catalogue`, `recherche`, `recherche-evenements`, `produit` |
| Suggestions : raison, « Ignorer », listes repliables, sans doublon, reco coupée (mock « down ») | `suggestions`, `suggestions-repli`, `suggestions-doublons`, `populaires-habituels`, `similaires`, `recherche-perso` |
| Panier, quantités, panier habituel, budget, paiement | `panier`, `quantite`, `panier-habituel`, `budget`, `paiement`, `parcours-achat` |
| Consentements, événements, « Mes données » et effacement | `consentements`, `events`, `mes-donnees` |
| Affichage, accessibilité, en-tête et menu téléphone | `affichage`, `accessibilite`, `entete` |
| Temps réel, back-office et simulateur | `realtime`, `ventes-stock`, `backoffice-vues`, `instrumentation`, `recommandations-usage`, `simulateur` |
| Démarrage du site | `smoke` |

- Critères de l'énoncé testés tels quels, par exemple : fermer l'onglet juste après avoir vu un produit stocke l'événement (`events.spec.ts`) ; boutique normale quand l'endpoint des événements est coupé ; un achat test fait bouger le back-office en direct (`ventes-stock.spec.ts`) ; un événement malformé apparaît dans les rejetés (`backoffice-vues.spec.ts`) ; un rôle sans droit ne voit pas la vue d'un villageois.
- Sélecteurs par rôle et nom accessible (`getByRole`, `getByLabel`), jamais par classe CSS : un test qui casse signale aussi un problème d'accessibilité.
- Données isolées : un produit ou un villageois différent par appareil quand deux tests modifient la même chose en parallèle.

## 4. Accessibility checks

**Automatiques, en CI** :
- 28 des 32 fichiers e2e (tous ceux qui affichent une page) finissent par une analyse axe-core : `expect(violations).toEqual([])`, sur ordinateur et sur téléphone.
- `accessibilite.spec.ts` parcourt tout l'achat au clavier seul, vérifie le zoom 200 %, la largeur de 320 px, le focus visible et le mouvement réduit.
- Les tests vérifient les annonces `aria-live` (nombre de résultats, ajout au panier, alertes du back-office) et que chaque graphique du back-office a son tableau équivalent.

**À la main** : lecteur d'écran et vrai smartphone, voir la section 7 et `ACCESSIBILITY.md`, section 3.

## 5. Coverage

`npm run test:coverage` mesure la couverture du code serveur (`web/server/src`, outil v8). **Seuil : 60 %** des lignes, instructions, fonctions et branches. En dessous, la CI échoue et la PR ne peut pas être mergée. Au 2 décembre 2026 : 92 % des lignes, 85 % des branches.

Pourquoi 60 % et pas plus :
- **Le seuil est un plancher, pas un objectif.** Il empêche de merger du code serveur sans test ; la qualité vient de la règle de la section 1 (chaque critère « Terminé quand » a son test), pas du pourcentage.
- **La couverture serveur ne compte pas tout.** Le front est couvert par les e2e, pas par cette mesure ; le serveur est aussi exercé par les e2e, sans être compté. Un seuil élevé sur une partie du code pousserait à écrire des tests pour le chiffre.
- **Certaines branches ne se testent qu'en conditions réelles** : pannes réseau au milieu d'un envoi, erreurs de Stripe en production, arrêt du serveur. Viser 90 % des branches obligerait à les simuler artificiellement.
- **60 % laisse une marge** pour un prototype qui change chaque semaine, tout en restant au-dessus de ce qui révèle une partie entière sans test (une route ajoutée sans test fait vite tomber le total).

**Partie la moins couverte** : les branches d'erreur de l'envoi des événements à la reco et du paiement (panne au milieu d'un lot, erreur inattendue de Stripe), pour la raison ci-dessus. Le rapport détaillé par fichier s'affiche à la fin de `npm run test:coverage`.

Exclus de la mesure : `src/index.ts` (démarrage du serveur, couvert par les e2e) et `src/recoLatency.ts` (outil en ligne de commande).

## 6. Continuous integration

`.github/workflows/ci.yml`, sur chaque pull request et chaque push sur `main`, sur notre runner :

1. **Typecheck, tests unitaires et couverture** : `npm run typecheck`, base migrée et remplie, `npm run test:coverage` (seuil 60 %), tests du mock ; résumé de la couverture dans la PR.
2. **Tests e2e et accessibilité** : build du front, `npm run test:e2e` (ordinateur + téléphone, axe-core) ; rapport Playwright en artefact.

**Ce qui bloque un merge** : un des deux jobs en rouge (erreur TypeScript, test en échec, couverture sous 60 %, violation axe-core). Les deux checks sont obligatoires dans la protection de la branche `main`. Un test e2e qui échoue est relancé une fois en CI (`retries: 1`) ; un test qui ne passe qu'à la relance est un test instable, à corriger, pas à ignorer.

Limites connues :
- Pas de test automatique contre la vraie API de Louis en CI (elle n'y tourne pas) : `npm run test:reco` se lance à la main avant une démo.
- Pas de test de charge en CI ; les mesures de performance se font à la main (`npm run perf`, `npm run perf:front`).

## 7. Manual checks

| Date | Qui | Vérification | Appareil et navigateur | Résultat |
|---|---|---|---|---|
| 1er décembre 2026 | Sofia | Vrai smartphone, portrait : catalogue, rayons, suggestions avec raisons et « Ignorer », pagination, pied de page | iPhone, iOS, Safari | OK : une colonne, rien de coupé, boutons faciles à toucher. Liens du pied de page cassés, corrigés dans l'issue #37 |
| 2 décembre 2026 | Sofia | Vrai smartphone, paysage : catalogue, fiche produit, panier | iPhone, iOS, Safari | OK : mise en page adaptée, rien de coupé ni de masqué |
| 2 décembre 2026 | Sofia | Lecteur d'écran, parcours de référence (connexion → recherche « lait » → fiche produit → panier) | VoiceOver, MacBook Pro, macOS, Safari | OK : titres lus à l'arrivée, nombre de résultats et ajout au panier annoncés, allergènes et Nutri-Score lus en texte, aucun blocage au clavier |
| 2 décembre 2026 | Sarra | Site branché sur la vraie API de Louis (`npm run test:reco`) | Machine de Sarra, WSL2 | 10 tests sur 11 : seul écart, `k=0` répondait `200` au lieu de `422`, corrigé depuis côté reco |

Détail des tests au lecteur d'écran et sur smartphone : `ACCESSIBILITY.md`, section 3. Les vrais paiements Stripe en mode test (carte acceptée, refusée, 3-D Secure) se vérifient à la main avec `stripe listen` (`PAYMENT.md`, section 7).

## 8. Running the tests

Prérequis : Docker et Node ≥ 22.18, dépendances installées (`cd web && npm install`).

| Tests | Commande (dans `web/`) |
|---|---|
| Base de test (une fois) | `docker compose up -d db` à la racine, puis `npm run db:migrate && npm run db:seed` |
| Serveur + contrat du mock | `npm test` |
| Serveur avec la couverture (échoue sous 60 %) | `npm run test:coverage` |
| Bout en bout, ordinateur + téléphone, axe-core | `npm run build && npm run test:e2e` |
| TypeScript (serveur, front, tests, outils) | `npm run typecheck` |
| Intégration avec la vraie reco | `docker compose up -d reco` à la racine, puis `npm run test:reco` |
| Performance | `npm run perf` (le site doit tourner) et `npm run perf:front` |

Un seul test : `npx vitest run test/sales.test.ts` (dans `web/server`), `npx playwright test e2e/panier.spec.ts` (dans `web`). Rapport e2e : `npx playwright show-report`.
