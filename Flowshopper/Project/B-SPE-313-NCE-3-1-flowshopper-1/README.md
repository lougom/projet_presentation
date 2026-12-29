<div align="center">

# Flowshopper

**L'épicerie en ligne qui connaît ses villageois.**

Une boutique accessible pour l'île d'Animal Crossing, avec des suggestions personnalisées<br>
qui respectent toujours les allergies, les choix et la vie privée de chacun.

![Node](https://img.shields.io/badge/Node-%E2%89%A5%2022.18-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-mode%20test-635BFF?logo=stripe&logoColor=white)
![Accessibilité](https://img.shields.io/badge/axe--core-0%20erreur-success)

[Installer](#3-installation) · [Lancer](#5-launch) · [Tests](#6-tests) · [Documentation](#7-documentation) · [Contrat](CONTRACT.md) · [Décisions](DECISIONS.md)

</div>

---

1. [Presentation](#1-presentation)
2. [Prerequisites](#2-prerequisites)
3. [Installation](#3-installation)
4. [Configuration](#4-configuration)
5. [Launch](#5-launch)
6. [Tests](#6-tests)
7. [Documentation](#7-documentation)
8. [Team](#8-team)

## 1. Presentation

Flowshopper est une épicerie en ligne pour les habitants de l'île, et un système de recommandation qui apprend de leurs achats. Ce dépôt contient **tout le produit intégré** : la boutique, le back-office et le serveur de l'équipe web (`web/`), le système de recommandation de l'équipe IA (`reco/`, sous-module), et ce qui relie les deux : le [contrat d'interface](CONTRACT.md), ses schémas (`contract/`) et le [journal des décisions](DECISIONS.md). Les deux équipes se parlent uniquement par le contrat.

```mermaid
flowchart LR
    subgraph Navigateur
        UI["Boutique React<br/>+ back-office"]
    end

    subgraph web["web/ · serveur Express"]
        API["API REST<br/>/api/..."]
        WS["WebSocket<br/>/ws"]
        Q["File d'événements<br/>(envoi en tâche de fond)"]
    end

    DB[("PostgreSQL")]
    RECO["Système de reco<br/>(reco/ ou mock-reco)"]
    STRIPE["Stripe<br/>(mode test)"]

    UI -- "REST + cookie de session" --> API
    UI <-- "stock, commandes en direct" --> WS
    API --> DB
    API -- "suggestions (timeout 1,5 s)" --> RECO
    Q -- "événements, profils, ruptures" --> RECO
    UI -- "page de paiement" --> STRIPE
    STRIPE -- "webhook signé" --> API
```

- **Le site ne dépend jamais de la reco** : si elle ne répond pas, la zone de suggestions disparaît et la boutique continue.
- **Le paiement ne fait confiance qu'à Stripe** : le retour du navigateur ne confirme rien, seul le webhook signé le fait.

### Pour qui

La boutique est pensée pour quatre villageois très différents ([profils détaillés](CONTRACT.md#3-user-profiles)) :

| Villageois | Ce qu'il attend |
|---|---|
| **Tortimer** | Dire ce qu'il mange et à quoi il est allergique, sans qu'on devine à sa place |
| **Blathers** | Lire clairement une fiche produit, adapter l'affichage à sa vue |
| **Gulliver** | Découvrir des produits grâce aux suggestions |
| **Resetti** | Retrouver vite ce qu'il achète toujours et valider son panier en deux clics |

### Fonctionnalités

**Côté villageois**
- **Catalogue de 896 produits** : recherche en français, filtres (régime, allergènes, Nutri-Score, prix), comparaison, fiche produit lisible avec allergènes en toutes lettres
- **Connexion** par identifiant de villageois : « Bienvenue » à la première visite, « Bon retour » ensuite, avec ses habituels et « N'oubliez pas… »
- **Préférences déclarées** au premier passage : régimes, allergies, rayons favoris, besoins d'affichage. Tout est facultatif, modifiable à tout moment
- **Suggestions** (populaires, habituels, « N'oubliez pas », « Choisi pour vous », similaires, cold start), chacune avec sa raison, repliables : un produit contenant un allergène déclaré n'est **jamais** proposé
- **Budget** dans le panier, avec des remplacements moins chers (bonus)
- **Paiement Stripe** (mode test) : la commande n'est confirmée qu'à la réception du webhook signé
- **Temps réel** : stock et confirmation de commande mis à jour sans recharger, reconnexion automatique
- **Consentements séparés** (personnalisation, statistiques) et page **« Mes données »** : consulter, télécharger, tout effacer, côté boutique et côté reco

**Côté équipe de Nook (back-office, `/admin`)**
- **Ventes et stock** en direct, avec graphiques et tableaux équivalents
- **Alertes en direct** : rupture, stock bas, événements qui ne partent plus vers la reco (bonus)
- **Recommandations et usage**, **flux de données vers la reco** (envoyés, rejetés avec la raison, échoués), **ce que la reco reçoit sur un villageois**, sous pseudonyme, pour le gérant seulement

**Accessibilité** : tout le parcours se fait au clavier et au lecteur d'écran, zéro erreur axe-core, testé sur ordinateur et téléphone.

### Structure du dépôt

```
.
├── web/                    Boutique, back-office et serveur (équipe web)
│   ├── client/             Front React
│   ├── server/             API Express (src/, migrations dans db/, tests dans test/)
│   ├── mock-reco/          Fausse API de reco, conforme au contrat
│   ├── e2e/                Tests Playwright + axe-core
│   ├── simulator/          Simulateur de trafic
│   └── perf/               Mesures de performance (avant / après)
├── reco/flowshopper_IA/    Système de recommandation (équipe IA, sous-module)
├── contract/schemas/       Schémas JSON du contrat
├── data/                   Catalogue, villageois et historique d'achats (CSV fournis)
├── docs/                   Maquettes et conventions d'API
├── CONTRACT.md             Contrat d'interface entre les équipes
└── DECISIONS.md            Journal des décisions
```

## 2. Prerequisites

| Outil | Version | Pour quoi |
|---|---|---|
| Git | ≥ 2.30 | Cloner le dépôt et son sous-module |
| Docker + Docker Compose | Docker Desktop récent, Compose v2 | Lancer tout le projet (base, site, reco) |
| Node.js | ≥ 22.18 (le serveur exécute le TypeScript directement) | Tests, simulateur, développement hors Docker |
| Stripe CLI | facultatif | Transférer les webhooks pour tester un vrai paiement en mode test |

**Machine minimum** : 8 Go de RAM et quelques Go de disque libres pour les images Docker, sous macOS, Linux ou Windows avec WSL2. Testé sur un MacBook Pro 16 Go (macOS) et un PC AMD Ryzen 7 7735HS (Windows + WSL2), les machines des deux équipes.

## 3. Installation

D'un clone neuf à un projet prêt :

```bash
git clone --recurse-submodules https://github.com/EpitechBachelorPromo2028/B-SPE-313-NCE-3-1-flowshopper-1.git
cd B-SPE-313-NCE-3-1-flowshopper-1
docker compose up --build
```

C'est tout : la base se migre et se remplit toute seule avec les CSV de `data/`, et la reco entraîne ses modèles au premier lancement (une trentaine de secondes, le site attend qu'elle soit prête). Le site est alors sur **http://localhost:3000**.

Déjà cloné sans le sous-module : `git submodule update --init`.

Pour les tests, le simulateur ou le développement hors Docker, installer aussi les dépendances du web :

```bash
cd web
cp .env.example .env        # valeurs par défaut prêtes pour le local
npm install
```

## 4. Configuration

Avec `docker compose up`, **rien à configurer** : les valeurs par défaut suffisent. Hors Docker, copier [`web/.env.example`](web/.env.example) en `web/.env`. Chaque variable y est décrite :

| Variable | Rôle | Exemple |
|---|---|---|
| `PORT` | Port du serveur Express (API + front buildé) | `3000` |
| `CLIENT_PORT` | Port du serveur de dev Vite (rechargement à chaud) | `5173` |
| `DATABASE_URL` | Base PostgreSQL | `postgres://flowshopper:flowshopper@localhost:5433/flowshopper` |
| `DATA_DIR` | Dossier des CSV fournis, relatif à `web/server` | `../../data` |
| `CORS_ORIGIN` | Origine du front autorisée, seulement si le front appelle l'API en URL absolue | `http://localhost:5173` |
| `RECO_API_URL` | Système de reco (ou mock) | `http://localhost:8000` |
| `RECO_TIMEOUT_MS` | Au-delà, la page continue sans suggestions | `1500` |
| `STAFF_PASSWORD` | Mot de passe du back-office (`nook` = gérant, `isabelle` = analyste) | `ile-de-nook` |
| `PSEUDONYM_SECRET` | Clé des pseudonymes du back-office (`PRIVACY.md`, section 4) | `flowshopper-pseudonymes-dev` |
| `COOKIE_SECURE` | Cookie de session réservé au HTTPS : `true` en production | `false` |
| `MOCK_RECO_MODE` | Mock de la reco : `normal`, `slow` ou `down` | `normal` |
| `MOCK_RECO_DELAY_MS` | Délai des réponses du mock en mode `slow` | `3000` |
| `CONTRACT_DIR` | Schémas JSON du contrat, relatif à `web/server` | `../../contract` |
| `EVENT_FORWARDING` | `off` pour couper l'envoi des événements à la reco | `on` |
| `STRIPE_SECRET_KEY` | Clé Stripe **de test** (`sk_test_…`) ; vide : paiement « indisponible » | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | Secret affiché par `stripe listen` (`whsec_…`) | `whsec_…` |
| `PUBLIC_URL` | Adresse du site, pour revenir de Stripe | `http://localhost:3000` |

> ⚠️ Uniquement des clés de **test**. `web/.env` est ignoré par git : aucun secret n'est commité.

## 5. Launch

| Partie | Commande | Adresse |
|---|---|---|
| Tout le projet (base, site, reco) | `docker compose up --build` | — |
| Site (boutique + API) | compris dans la commande ci-dessus | http://localhost:3000 |
| Back-office | compris, même serveur | http://localhost:3000/admin |
| Système de reco de Louis | `docker compose up -d reco` | http://localhost:8000 |
| Base PostgreSQL seule | `docker compose up -d db` | `localhost:5433` |
| Mock de l'équipe IA, à la place de la vraie reco | `RECO_API_URL=http://mock-reco:8000 docker compose --profile mock up --build` | http://localhost:8001 |
| Simulateur de trafic (le site doit tourner) | `cd web && npm run simulate` | vers http://localhost:3000 |
| Transfert des webhooks Stripe | `stripe listen --forward-to localhost:3000/api/payments/webhook` (événements à suivre : [`web/PAYMENT.md`](web/PAYMENT.md), section 7) | vers http://localhost:3000 |

<details>
<summary><b>Développement hors Docker (rechargement à chaud)</b></summary>

```bash
docker compose up -d db              # seulement la base (port 5433)
cd web
npm run db:migrate && npm run db:seed
npm run mock:reco                    # fausse reco sur le port 8000 (autre terminal)
npm run dev                          # API sur :3000, front Vite sur :5173
```

</details>

<details>
<summary><b>Activer le paiement Stripe en local</b></summary>

1. Créer un compte Stripe et rester en **mode test**, mettre la clé `sk_test_…` dans `STRIPE_SECRET_KEY` (`web/.env`).
2. Transférer les webhooks vers le serveur local :
   ```bash
   stripe listen --forward-to localhost:3000/api/payments/webhook \
     --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,payment_intent.payment_failed
   ```
3. Mettre le `whsec_…` affiché dans `STRIPE_WEBHOOK_SECRET`, relancer le serveur.
4. Payer avec la carte `4242 4242 4242 4242` (date future, n'importe quel CVC).

</details>

**Comptes de test**

| Qui | Où | Identifiants |
|---|---|---|
| Villageois | `/connexion` | `V-0001` à `V-1000` (ex. `V-0042`), ou « Créer un compte » |
| Gérant | `/admin/connexion` | `nook` / `ile-de-nook` |
| Analyste | `/admin/connexion` | `isabelle` / `ile-de-nook` |

## 6. Tests

Base lancée (`docker compose up -d db`), puis dans `web/` :

```bash
npm run db:migrate && npm run db:seed   # une fois
npm test                                # tests serveur et contrat du mock
npm run test:coverage                   # avec la couverture (seuil : 60 %)
npm run build && npm run test:e2e       # parcours dans un vrai navigateur, ordinateur + téléphone, axe-core
npm run typecheck                       # TypeScript du serveur, du front, des tests et des outils
npm run test:reco                       # le site branché sur la vraie reco (docker compose up -d reco)
npm run perf                            # temps de réponse et ressources du serveur (le site doit tourner)
npm run perf:front                      # poids et chargement du front
```

La CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) lance tout cela sur chaque pull request ; on ne merge que quand elle est verte. Stratégie, couverture et vérifications à la main : [`web/TESTING.md`](web/TESTING.md). Tests de la reco : [`reco/flowshopper_IA/README.md`](reco/flowshopper_IA/README.md).

## 7. Documentation

| Document | Contenu |
|---|---|
| [`CONTRACT.md`](CONTRACT.md) | Comment le site et la reco se parlent : événements, API, données villageois, temps réel, mocks |
| [`DECISIONS.md`](DECISIONS.md) | Les décisions et désaccords entre les deux équipes |
| [`web/ARCHITECTURE.md`](web/ARCHITECTURE.md) | Schéma, composants, flux, modèle de données, choix techniques, performance, limites |
| [`web/ACCESSIBILITY.md`](web/ACCESSIBILITY.md) | Conventions suivies, tests au lecteur d'écran, vérifications automatiques |
| [`web/PRIVACY.md`](web/PRIVACY.md) | Registre des données, consentements, pseudonymes et rôles, droits, RGPD |
| [`web/PAYMENT.md`](web/PAYMENT.md) | Paiement Stripe : flux, webhooks, signature, doublons, cas d'échec |
| [`web/INSTRUMENTATION.md`](web/INSTRUMENTATION.md) | Événements mesurés, collecte, indicateurs, décisions tirées des données |
| [`web/SIMULATOR.md`](web/SIMULATOR.md) | Simulateur de trafic |
| [`web/TESTING.md`](web/TESTING.md) | Stratégie de test, couverture, CI, vérifications à la main |
| [`reco/flowshopper_IA/README.md`](reco/flowshopper_IA/README.md) | Installation et lancement du système de recommandation |
| [`reco/flowshopper_IA/RESULTATS_MODELES.md`](reco/flowshopper_IA/RESULTATS_MODELES.md) | Comparaison des approches de chaque feature contre la baseline |
| [`docs/api-conventions.md`](docs/api-conventions.md) | Format des routes, erreurs, pagination |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Commits, branches et pull requests |

## 8. Team

| Membre | Équipe | Parties principales |
|---|---|---|
| **Sofia** | Web | Base du monorepo et docker compose, contrat d'interface, mock de la reco ; catalogue, recherche au clavier et comparaison, fiche produit, panier et panier habituel ; suggestions (raisons, « Ignorer », sans doublon, recherche réordonnée), écrans « Bon retour » ; panneau « Affichage » et audit d'accessibilité ; back-office « Recommandations et usage » ; simulateur ; performance du front ; budget (bonus) |
| **Sarra** | Web | CI ; connexion et inscription ; collecte des événements ; temps réel WebSocket ; paiement Stripe ; premier passage et consentements ; « Mes données » et effacement ; back-office ventes et stock, vue d'un villageois, flux de données ; listes repliables ; performance du serveur ; alertes du back-office (bonus) |
| **Louis** | IA | Système de recommandation : populaire et habituel, « Acheter à nouveau », produits similaires, « Choisi pour vous » hybride, cold start, filtre allergènes ; API FastAPI ; évaluation des modèles |

---

<div align="center">
<sub>Epitech Nice · Bachelor · 2026</sub>
</div>
