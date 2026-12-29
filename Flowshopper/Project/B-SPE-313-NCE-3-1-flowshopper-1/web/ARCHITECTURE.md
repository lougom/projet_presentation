# Flowshopper | Architecture (équipe web)

## 1. Overview

```mermaid
flowchart LR
  subgraph nav["Navigateur"]
    shop["Boutique (React)<br/>catalogue, recherche, panier, compte"]
    bo["Back-office (React)<br/>ventes, stock, usage, flux"]
  end
  api["API web (Express, Node)<br/>:3000"]
  db[("PostgreSQL<br/>:5433")]
  reco["API reco de Louis (FastAPI)<br/>:8000"]
  mock["Mock de la reco<br/>(tests, démo)"]
  stripe["Stripe Checkout<br/>(mode test)"]
  sim["Simulateur de trafic"]

  shop -- "REST /api, événements par lots" --> api
  bo -- "REST /api/admin" --> api
  api -- "WebSocket /ws : stock, ventes, alertes" --> shop
  api -- "WebSocket /ws" --> bo
  api <--> db
  api -- "suggestions (timeout 1,5 s, repli)" --> reco
  api -- "événements, profils, ruptures, effacements" --> reco
  api -. "même contrat" .-> mock
  shop -- "paiement (carte saisie chez Stripe)" --> stripe
  stripe -- "webhook signé" --> api
  sim -- "visites simulées (simulated: true)" --> api
```

Le villageois et l'équipe de Nook n'utilisent qu'un site (`web/client`), servi par une seule API (`web/server`, port 3000) qui garde tout dans PostgreSQL. L'API est le seul point de contact avec le système de reco de Louis (`reco/`, port 8000) : elle lui demande les suggestions (et continue sans elles si la reco est lente ou coupée), et lui transmet ce dont ses modèles ont besoin, selon le contrat (`CONTRACT.md`) et seulement avec le consentement du villageois. Le paiement passe par Stripe Checkout en mode test ; la commande n'est confirmée que par le webhook signé. Le temps réel (stock, ventes, alertes) passe par un WebSocket. Le simulateur génère des visites marquées « simulées », qui ne se mélangent jamais aux vraies.

## 2. Components

| Composant | Rôle | Technologie | Dossier, port | Responsable |
|---|---|---|---|---|
| Boutique | Catalogue, recherche, fiche produit, panier, paiement, compte, préférences, consentements, « Mes données » | React 19, Vite, Tailwind 4, React Router | `web/client`, :5173 en dev (servi par l'API sur :3000 sinon) | Sofia (catalogue, recherche, affichage, accessibilité), Sarra (compte, panier, paiement, données personnelles) |
| Back-office | Ventes et stock, alertes, recommandations et usage, flux de données, vue d'un villageois, santé de l'instrumentation | React (mêmes outils que la boutique) | `web/client/src/pages/admin`, `components/admin`, `/admin` | Sarra (ventes, stock, alertes, flux, villageois, instrumentation), Sofia (usage, activité) |
| API web | Routes REST, sessions, consentements, panier, commandes, ingestion des événements, back-office | Node ≥ 22.18, Express 5, TypeScript sans compilation | `web/server`, :3000 | Sarra et Sofia |
| Temps réel | Stock, ventes, alertes, résumé des événements | WebSocket (`ws`), canaux par rôle | `web/server/src/realtime`, `/ws` | Sarra |
| Envoi vers la reco | File des événements, réessais, profils, ruptures, effacements | Tâches de fond dans l'API | `web/server/src/events/forwarder.ts`, `recoStock.ts`, `privacy/erasure.ts` | Sarra |
| Paiement | Stripe Checkout, webhook signé, rattrapage | SDK Stripe | `web/server/src/payments` | Sarra |
| Base de données | Catalogue, villageois, commandes, événements, consentements, sessions | PostgreSQL 16, migrations SQL numérotées | `web/server/db`, :5433 | Sarra et Sofia |
| Mock de la reco | Fausse API conforme au contrat, pour les tests et la démo | Node, sans dépendance | `web/mock-reco`, :8000 en dev (:8001 avec Docker) | Sofia et Sarra |
| Simulateur de trafic | Visites selon les profils du contrat | Node | `web/simulator` | Sofia |
| Système de reco | Populaires, habituels, « N'oubliez pas », similaires, « Choisi pour vous », démarrage | Python, FastAPI | `reco/` (sous-module), :8000 | Louis |
| Tests et CI | Tests serveur, contrat, e2e, accessibilité, couverture | Vitest, Supertest, Playwright, axe-core, GitHub Actions | `web/server/test`, `web/e2e`, `.github/workflows` | Sarra et Sofia (voir `TESTING.md`) |

## 3. Data flows

### Navigation et recommandations

1. La page demande ses suggestions à l'API (`GET /api/recommendations?feature=…`), jamais directement à la reco.
2. L'API vérifie le consentement (sans personnalisation : seulement les populaires), ajoute les préférences déclarées, et appelle la reco avec un délai de 1,5 s (`RECO_TIMEOUT_MS`).
3. Elle revérifie chaque suggestion (produit connu, en stock, sans allergène déclaré) avant de la renvoyer.
4. **Repli** : reco lente, coupée ou en erreur → `503 reco_unavailable`, la page cache la liste et continue. La boutique fonctionne entièrement sans reco (testé en e2e, mock en mode `down`).

### Paiement

Panier → `POST /api/checkout` (commande `pending`, prix figés) → page Stripe → webhook `checkout.session.completed` signé → commande `paid`, stock décrémenté, `order_paid` pour la reco, `sale.recorded` pour le back-office. Détails : `PAYMENT.md`.

### Temps réel

Un WebSocket par onglet (`/ws`). Canaux publics (`stock`) et réservés à l'équipe (`backoffice.sales`, `backoffice.stock`, `backoffice.events`, ce dernier pour le gérant seulement). Aucun identifiant de villageois sur les canaux du back-office. Contrat : `CONTRACT.md`, section 7.

### Événements

1. **Navigateur** (`web/client/src/lib/tracker.ts`) : chaque action crée un événement au format du contrat (section 4). Il n'est mis en file que si le villageois a donné le consentement de sa finalité (personnalisation ou statistiques). La file part par lots de 20 au plus, toutes les 5 s, avec `fetch` + `keepalive` ; quand l'onglet est caché ou fermé, avec `navigator.sendBeacon`. Un lot refusé par le beacon est gardé dans le `localStorage` et renvoyé au chargement suivant. Un envoi qui échoue ne gêne jamais la navigation.
2. **Serveur** (`POST /api/events`) : chaque événement est validé contre `contract/schemas/event.schema.json`, puis contrôlé (villageois de la session, consentement en base, produits connus, date). Tout est stocké dans la table `event`, y compris les rejets avec leur raison, pour la vue « Flux de données » du back-office. Un `id` déjà reçu est ignoré.
3. **Transmission** (`web/server/src/events/forwarder.ts`) : toutes les 5 s, une tâche de fond envoie à la reco (`POST {RECO_API_URL}/events`) jusqu'à 100 événements de personnalisation. Reco injoignable : nouvel essai dans 1 min, 5 min, 15 min, 1 h, puis statut `failed` au 5e échec. Les statistiques (`analytics`) restent sur le site.

## 4. Data model

Schéma : `web/server/db/migrations/` (une migration SQL numérotée par changement).

| Entité | Table | Relations |
|---|---|---|
| Villageois | `villager` | Identifiant `V-xxxx` (CONTRACT.md, section 6). A un panier, des commandes, des consentements, des événements, des sessions |
| Équipe de Nook | `staff` | Rôle `manager` ou `analyst`. A des sessions |
| Produit | `product` | Allergènes `NULL` = inconnus (DECISIONS.md, 25/11/2026) |
| Ligne de panier | `cart_item` | Un villageois × un produit |
| Commande | `customer_order` | Un villageois, plusieurs `order_item`. Historique fourni (`source = history`) et commandes du site (`source = site`) |
| Ligne de commande | `order_item` | Une commande × un produit |
| Webhook Stripe traité | `payment_webhook_event` | Dédoublonnage des webhooks |
| Consentement | `consent` | Un villageois, une finalité ; ajout seul, la dernière ligne fait foi (vue `current_consent`) |
| Événement | `event` | Un villageois (ou visiteur), statut d'envoi vers la reco |
| Session | `session` | Un villageois **ou** un membre de l'équipe. Supprimée avec le compte |
| Suggestion ignorée | `suggestion_dismissal` | Un villageois × un produit × une liste (« Ignorer ») |
| Effacement à confirmer par la reco | `villager_erasure` | Identifiant effacé, essais, confirmation (`PRIVACY.md`, section 5) |
| Rupture signalée à la reco | `reco_availability_report` | Un produit : dernier état envoyé, reçu ou non (vue « Ventes et stock ») |

## 5. Technical choices

### Stack

Voir DECISIONS.md, 25/11/2026 · Stack web : React + Vite + Tailwind, Express 5 + `ws`, PostgreSQL 16, TypeScript, Vitest + Playwright + axe-core, Docker Compose.

### Connexion

| Qui | Méthode | Pourquoi |
|---|---|---|
| Villageois | **Son identifiant seul** (`V-0042`), sans mot de passe | Les comptes sont les villageois de l'historique fourni, qui n'a aucun mot de passe ni e-mail. Un seul champ, pour Tortimer qui se méfie des ordinateurs et pour Gulliver qui oublie tout. Le sujet autorise « a username without a password » et n'évalue pas la force de la connexion. |
| Équipe de Nook | **Identifiant + mot de passe** (un mot de passe par environnement, `STAFF_PASSWORD` dans `web/.env`) | Le back-office montre des données de villageois : les rôles (`manager`, `analyst`) doivent être séparés, et une simple saisie d'identifiant ne suffit pas. |

**Session**

- Après la connexion, le serveur crée une session en base (table `session`) et pose un cookie `fs_session` : `HttpOnly` (illisible par le JavaScript de la page), `SameSite=Lax` (pas envoyé par un formulaire posté depuis un autre site), `Secure` en production (`COOKIE_SECURE=true`).
- Le cookie contient un jeton aléatoire de 32 octets ; la base n'en stocke que l'empreinte SHA-256.
- Durée : 30 jours pour un villageois, 1 jour pour l'équipe. `POST /api/auth/logout` supprime la session.
- Effacer un villageois supprime aussi ses sessions (`ON DELETE CASCADE`).

**Lier les données au bon compte**

- Les routes du compte (`/api/me`, `/api/me/orders`…) ne prennent **jamais** d'identifiant de villageois dans l'URL : le villageois vient de la session. Impossible donc de lire le panier ou l'historique d'un autre en changeant un numéro (IDOR).
- Une commande d'un autre villageois renvoie `404 order_not_found`, comme une commande qui n'existe pas.
- Le back-office est protégé côté serveur par rôle (`requireStaff('manager')`), pas seulement en cachant des liens.

**Alternatives écartées**

| Alternative | Pourquoi pas |
|---|---|
| E-mail + mot de passe | Les villageois de l'historique n'ont ni e-mail ni mot de passe ; il aurait fallu en inventer 1000. Plus d'étapes pour Tortimer. |
| Lien magique par e-mail | Demande un serveur d'e-mails et une adresse par villageois, pour une sécurité que le sujet n'évalue pas. |
| Jeton JWT dans le `localStorage` | Lisible par n'importe quel script de la page, et impossible à révoquer à la déconnexion ou à l'effacement du compte. |
| `express-session` | Une dépendance de plus pour 80 lignes de code ; la table `session` en SQL reste visible et documentée avec le reste du schéma. |

**Limites**

- N'importe qui connaissant un identifiant `V-xxxx` peut se connecter à sa place. Acceptable pour un projet en données fictives ; en production, il faudrait un second facteur (code par e-mail ou SMS).
- Un seul mot de passe pour toute l'équipe de Nook : on sait quel rôle agit, pas toujours qui.
- Pas de limite du nombre d'essais de connexion.

### Temps réel

Issue #8, format des messages : `CONTRACT.md`, section 7.

- **Serveur** : bibliothèque `ws` branchée sur le même port qu'Express (`/ws`), dans `server/src/realtime/hub.ts`. L'identité vient du cookie de session, lu à l'ouverture de la connexion. Les droits par canal suivent le tableau du contrat (visiteur : `stock` ; villageois : ses `orders` et `suggestions` ; équipe : `backoffice.*`, `backoffice.events` réservé au gérant).
- **Qui envoie quoi** : le reste du serveur passe par `server/src/realtime/notify.ts` (`stockChanged`, `orderUpdated`, `suggestionsStale`, `saleRecorded`, `eventsReceived`). Aujourd'hui : correction du stock par le gérant (`PUT /api/admin/products/:id/stock`) et résumé des événements reçus. Paiement (webhook) et reco appelleront les autres fonctions.
- **Navigateur** : une seule connexion par onglet (`client/src/lib/realtime.ts`), ouverte quand une page écoute un canal (`useChannel`). Coupure : nouvel essai après 1, 2, 4, 8… 30 s (± 20 %), réabonnement, puis relecture de l'état par l'API REST. Un saut de `seq` déclenche aussi la relecture.
- **Accessibilité** : bandeau « Mises à jour en direct interrompues, reconnexion… » après 5 s de coupure (`role="status"`), annonces dans une zone `aria-live="polite"` regroupées (une toutes les 10 s au plus, `client/src/lib/announcer.ts`).
- **Sécurité** : l'origine de la page est vérifiée à l'ouverture (même hôte, ou `CORS_ORIGIN`) : un autre site ne peut pas ouvrir la connexion avec le cookie du villageois. Messages limités à 4 Ko. La déconnexion ferme les connexions de la session. Les canaux du back-office ne transportent aucun identifiant de villageois.

### Préférences déclarées

Issue #18. `GET` / `PUT /api/me/preferences` (`server/src/routes/preferences.ts`) : régimes, allergies, rayons favoris (valeurs du contrat, section 6), nombre de suggestions et besoins d'affichage. Tout est facultatif et rien n'est déduit des achats. Le profil part à la reco (`PUT /villagers/{id}`) seulement avec le consentement personnalisation ; les besoins d'affichage restent sur le site. Les suggestions filtrent toujours elles-mêmes les allergènes déclarés (`routes/recommendations.ts`), même si la reco se trompe. Front : premier passage en 3 étapes (`/bienvenue`), modification depuis le profil (`/profil/preferences`).

### Inscription et cold start

Issue #20. `POST /api/auth/signup` crée un villageois `V-1001`, `V-1002`… (séquence `villager_signup_seq`, `source: signup`), sans historique, sans consentement, premier passage à faire, puis le connecte et l'envoie sur `/bienvenue`. Pas d'e-mail ni de mot de passe : l'identifiant affiché au premier passage sert à se reconnecter. `lib/suggestionPlan.ts` choisit les listes : « Pour bien commencer » (`cold_start`) tant que le villageois a moins de 3 commandes, « Vos produits habituels » dès la première, « N'oubliez pas… » et « Choisi pour vous » à partir de 3. La première visite passe par « Bienvenue » (`/bienvenue`) ; chaque reconnexion par « Bon retour » (`/bon-retour`), qui regroupe « Refaire mon panier habituel », « N'oubliez pas… » et « Vos produits habituels ». Le catalogue ne garde que « Pour bien commencer », « Choisi pour vous » et « Populaire sur l'île », chacune repliable avec la flèche de son titre (choix gardé dans le navigateur), pour limiter le défilement. Le cold start part uniquement des préférences déclarées, passées dans la requête sans identifiant ; le site filtre toujours les allergènes. Le mock de la reco connaît les inscrits par `PUT /villagers/{id}` (section 6).

### Consentements

Issue #21, détails et bases légales : `web/PRIVACY.md`. Deux consentements séparés (`personalization`, `analytics`), vérifiés côté navigateur (`lib/tracker.ts`) et côté serveur (`events/ingest.ts`). Un visiteur choisit les statistiques dans un bandeau (cookie `fs_consent`). Le retrait de la personnalisation abandonne les envois en attente et fait oublier le profil à la reco.

### Mes données et effacement

Issue #29, détails : `web/PRIVACY.md` (section 5). `GET /api/me/data` rassemble tout ce que le site sait du villageois (aussi en fichier JSON). `DELETE /api/me/data` (avec `{ "confirm": true }`) efface côté site dans une transaction (les commandes restent, `villager_id` à `NULL`), puis demande `DELETE /villagers/{id}` à la reco ; `privacy/erasure.ts` réessaie jusqu'au `204` et `GET /api/admin/erasures` montre les demandes en attente.

### Affichage adapté

Issue #28. Bouton « Affichage » de l'en-tête (pictogramme de l'accessibilité) : panneau (`components/layout/DisplayPanel.tsx`, `<dialog>` natif, fermé par Échap, « Fermer » ou un clic à côté) avec taille du texte au choix (100, 125, 150 ou 200 %), contraste renforcé (noir sur blanc), moins de mouvement, boutons plus grands et moins de suggestions (3 à la fois). Chaque choix s'applique tout de suite : `lib/display.tsx` pose des attributs sur `<html>` (`data-texte`, `data-contraste`, `data-mouvement`, `data-cibles`), lus par `index.css`, donc toutes les pages en profitent, panier et confirmation de commande compris. Taille du texte = racine à 125, 150 ou 200 % (tout est en rem) ; boutons plus grands = `--spacing` agrandi (tous les espacements et hauteurs Tailwind en dépendent). `prefers-reduced-motion` et `prefers-contrast: more` du système donnent le même résultat sans rien cocher. Villageois : enregistré dans son compte (`PUT /api/me/preferences/display`, sans toucher aux régimes ni au premier passage ; le nombre de suggestions part à la reco avec le profil) ; visiteur : gardé dans le navigateur. Les formulaires de préférences montrent l'effet avant même l'enregistrement.

### Simulateur de trafic

Issue #27, détails : `web/SIMULATOR.md`. `npm run simulate` lance des visites de comptes de test `V-S…` selon les profils du contrat, par l'API comme un navigateur, avec des événements marqués `simulated: true`. Le back-office montre l'activité en direct (`GET /api/admin/activity`) et exclut ce trafic par défaut.

### Recommandations et usage

Issue #26, indicateurs expliqués dans `web/INSTRUMENTATION.md` (section 5 « Indicateurs »). `GET /api/admin/usage` : pour les 5 features, suggestions affichées, cliquées, ajoutées, ignorées ; pour les fonctions de la boutique, utilisations, découvertes, jamais utilisées. Graphiques avec tableaux équivalents, mis à jour en direct, trafic simulé exclu par défaut.

### Ventes et stock

Issue #31. Section « Ventes et stock » du back-office (`client/src/components/admin/SalesStock.tsx`), API `GET /api/admin/sales?period=7j|30j|12m` (`server/src/routes/sales.ts`) :
- totaux de la période, courbe des ventes (par jour ou par mois), 10 meilleures et 10 moins bonnes ventes (parmi les produits disponibles) ; ventes = commandes payées, historique de l'île et boutique en ligne ; clochettes de l'historique estimées au prix actuel ;
- niveaux de stock (rupture, stock bas à 5 ou moins, suffisant) et alertes, avec pour chaque rupture ce que la reco en sait : chaque signalement `PUT /products/{id}/availability` est gardé dans `reco_availability_report` (migration `008`). Le gérant renvoie les ruptures pas reçues (`POST /api/admin/sales/report-out-of-stock`).
- Chaque graphique a son tableau équivalent (`components/admin/ChartOrTable.tsx`, partagé avec « Recommandations et usage »). La vue se recharge à chaque message `backoffice.sales`, `backoffice.stock` et `stock` (section 7) : un achat payé la fait bouger sans recharger la page.

### Alertes, flux de données et vue d'un villageois

Issues #41, #33 et #32, droits par rôle dans `web/PRIVACY.md` (section 4).
- **Alertes en direct** (`components/admin/LiveAlerts.tsx`) : rupture et stock bas (passage à 5 ou moins, `stock.alert` avec `level`), et pour le gérant les événements passés en échec vers la reco (`events.summary.failed`, publié aussi par le forwarder). Annonces regroupées, une toutes les 10 s au plus.
- **Flux de données vers la reco** (gérant, `components/admin/DataFlow.tsx`, `GET /api/admin/data-flow?status=sent|rejected|failed`) : les 30 derniers événements de chaque statut, avec la raison et les champs reçus pour un rejet, la dernière erreur pour un échec ; mis à jour à chaque `events.summary`.
- **Ce que la reco reçoit sur un villageois** (gérant, `/admin/villageois`, `GET /api/admin/villagers` et `/api/admin/villagers/:pseudonym`) : achats, événements, préférences déclarées, consentements, sous pseudonyme (`server/src/privacy/pseudonym.ts`, HMAC avec `PSEUDONYM_SECRET`).

### Santé de l'instrumentation

Issue #30, détails : `web/INSTRUMENTATION.md`. `GET /api/admin/instrumentation` liste les 13 événements du contrat avec leur nombre de réceptions (un 0 signale un branchement manquant), l'acheminement vers la reco et les événements en échec, que le gérant renvoie (`POST /api/admin/instrumentation/retry`, 5 nouveaux essais). Les comptes du simulateur (`V-S…`) sont toujours marqués simulés par le serveur (`server/src/events/simulated.ts`).

### Paiement

Issue #17, détails : `web/PAYMENT.md`. Stripe Checkout en mode test : la carte n'est saisie que sur la page de Stripe. Une commande n'est confirmée que par un webhook signé (`POST /api/payments/webhook`, corps brut vérifié avant `express.json()`), traité une seule fois grâce à `payment_webhook_event` et au verrou sur la commande. Si le webhook n'arrive pas, le serveur demande l'état à Stripe au retour du villageois et toutes les 10 min.

## 6. Performance

Issue #38. Mesures faites avec `web/perf/measure.ts` : chaque endpoint seul (appels l'un après l'autre, après échauffement), puis une charge de plusieurs clients en parallèle sur le parcours villageois, et les ressources du serveur lues sur `GET /api/admin/metrics` (mémoire, CPU, retard de la boucle d'événements, connexions à la base).

```bash
cd web
npm run perf -- --label avant          # le site doit tourner (npm start ou npm run dev)
npm run perf -- --label apres
npm run perf:compare -- avant apres    # tableau dans perf/results/avant-vs-apres.md
```

### Ce qui a été optimisé

| Problème mesuré | Cause | Correction |
|---|---|---|
| « Ventes et stock » sur 12 mois : 400 ms (p95 448 ms) | 4 parcours des 420 000 lignes de commande (meilleures ventes, moins bonnes, totaux, courbe) à chaque affichage et à chaque vente en direct | 2 parcours au lieu de 4, classement fait sur les ~900 produits côté serveur, agrégats en cache vidé à chaque vente (le direct reste exact) et au plus tard après 60 s |
| Réception d'un lot de 20 événements : 10 ms (p95 14 ms) | Une requête `INSERT` par événement | Tout le lot en une seule requête (`unnest`) |

### Résultats

Machine de test (Intel Xeon 2,3 GHz, 2 cœurs, 8 Go, Linux), 30 appels par endpoint, charge de 10 clients pendant 15 s, mock de la reco. « ≈ » : écart de moins de 3 ms, du bruit de mesure.

| Endpoint | p95 avant | p95 après | Gain |
|---|---|---|---|
| Back-office · ventes et stock (12 mois) | 448 ms | 6 ms | +99 % |
| Événements (lot de 20) | 14,4 ms | 6,3 ms | +56 % |
| Catalogue, recherche, fiche produit, panier, compte, autres vues du back-office | 2 à 11 ms | 2 à 9 ms | ≈ |

| Charge (10 clients) | Avant | Après | Gain |
|---|---|---|---|
| Requêtes par seconde | 744 | 956 | +28 % |
| Temps de réponse p95 | 62 ms | 21 ms | +66 % |
| Retard de boucle p99 | 24 ms | 16 ms | +36 % |
| CPU du serveur | 55 % | 59 % | ≈ (plus de requêtes servies) |
| Mémoire sous charge | 148 Mo | 231 Mo | − (cache et ramasse-miettes) |

### Sur les machines de l'équipe

Même outil, version d'avant l'optimisation (`feat/32-33-41-back-office`) puis d'après (`feat/38-39-perf-doc`), avec le mock de la reco. Résultats complets dans `web/perf/results/`.

**Sarra** · AMD Ryzen 7 7735HS, 16 cœurs, 7 Go, Linux (WSL2), 2 décembre 2026 :

| Endpoint | p95 avant | p95 après | Gain |
|---|---|---|---|
| Back-office · ventes et stock (12 mois) | 928 ms | 9 ms | +99 % |
| Événements (lot de 20) | 87 ms | 14,5 ms | +83 % |
| Catalogue, recherche, fiche produit, panier, compte, suggestions | 3 à 10 ms | 3 à 10 ms | ≈ |
| Santé de l'instrumentation, flux de données, villageois actifs | 12 à 28 ms | 18 à 36 ms | voir la note |

- Note : ces trois vues lisent la table `event`, qui grossit à chaque mesure (environ 20 000 événements ajoutés par passage) ; la mesure « après », faite en second, portait donc sur plus de données. Leur code n'a pas changé.
- Charge (10 clients) : non comparée sur cette machine, le mock de la reco s'étant arrêté pendant la mesure « après » (les suggestions en erreur répondent plus vite et faussent le débit). Voir la machine de test plus haut.

**Sofia** · MacBook Pro, Apple M1 Pro, 8 cœurs, 16 Go, macOS, 3 décembre 2026. Version optimisée (`main`), servie par `docker compose` avec **la vraie API de Louis** (pas le mock). Résultats complets : `web/perf/results/2026-12-03-14-59.md`.

| Endpoint | p50 | p95 |
|---|---|---|
| Back-office · ventes et stock (12 mois) | 2,7 ms | 8,4 ms |
| Événements (lot de 20) | 3 ms | 5,3 ms |
| Suggestions habituelles (via la reco) | 7,2 ms | 8,4 ms |
| Back-office · villageois actifs | 6,3 ms | 7,6 ms |
| Recherche « pain » | 2,8 ms | 7,1 ms |
| Catalogue, fiche produit, panier, compte, autres vues du back-office | 1,2 à 3,2 ms | 1,5 à 4,1 ms |

- Charge : 10 clients pendant 20 s, 28 880 requêtes, **1 436 requêtes/s**, p50 4 ms, p95 25,5 ms, 0 erreur.
- Ressources du serveur pendant la charge : CPU 96 % (un cœur), mémoire de 118 à 227 Mo, retard de la boucle d'événements p99 16 ms.

**Louis** : _à mesurer de la même façon (`npm run perf`), tableau à coller ici._

### API de recommandation

Mesurée depuis le site, sans toucher au code de la reco : `npm run reco:latency` (100 appels par route, `k=20`, l'un après l'autre) et `docker stats` sur le conteneur `reco` pendant la mesure.

**Sofia** · MacBook Pro, Apple M1 Pro, 8 cœurs, 16 Go, macOS (Docker : 7,7 Go alloués), 3 décembre 2026, API de Louis en version `6641b7e` :

| Liste | Route | p50 | p95 | max | Réponses |
|---|---|---|---|---|---|
| Populaire | `/reco/popular` | 2 ms | 2 ms | 7 ms | 100 × 200 |
| Habituels | `/reco/usual` | 5 ms | 7 ms | 37 ms | 100 × 200 |
| N'oubliez pas | `/reco/buy-again` | 6 ms | 10 ms | 14 ms | 100 × 200 |
| Similaires | `/reco/similar` | 6 ms | 8 ms | 10 ms | 100 × 200 |
| Choisi pour vous | `/reco/for-you` | 10 ms | 21 ms | 25 ms | 100 × 200 |
| Démarrage | `/reco/cold-start` | 7 ms | 9 ms | 31 ms | 100 × 200 |

| Ressource (conteneur `reco`) | Au repos | Pendant la mesure |
|---|---|---|
| Mémoire | 646 Mo | 646 à 650 Mo |
| CPU | 0,2 à 0,5 % | 80 % en général, pic à 506 % (environ 5 cœurs) |

- La mémoire ne bouge pas : les modèles sont chargés une fois au démarrage, chaque appel ne fait que les lire.
- Le pic de CPU, alors que les appels arrivent un par un, vient probablement des calculs de matrices qui s'étalent sur plusieurs cœurs pour une seule requête. Sans effet sur la latence (toutes les routes sous 21 ms au p95, loin du délai de 1,5 s du site) ; limiter le nombre de threads de calcul est une piste côté reco.
- Mesure sur la machine de Sarra (2 décembre) : `CONTRACT.md`, section 5.

### Front : chargement des pages

Mesure : `npm run perf:front` (`web/perf/front.ts`, Playwright), cache vide, médiane de 5 chargements, sur 5 pages (accueil, catalogue, recherche, fiche produit, panier). Téléphone simulé comme dans Lighthouse : processeur 4 fois plus lent, 4G lente (1,6 Mbit/s, 150 ms). Version d'avant (`e698875`) puis d'après (`feat/38-perf-front`), servies par `docker compose`.

| Problème mesuré | Correction |
|---|---|
| Front envoyé sans compression : 421 Ko de JavaScript à chaque première visite | Compression au build en Brotli et gzip (`client/scripts/precompress.ts`), fichiers servis tels quels par `server/src/staticFiles.ts` |
| Pas de cache : tout est revalidé à chaque visite | Fichiers versionnés de `assets/` gardés un an (`immutable`), `index.html` revalidé à chaque visite |
| Tout le site chargé d'un coup, back-office compris | Pages hors catalogue, recherche et fiche produit chargées à la demande ; code commun en un seul fichier pour limiter les allers-retours sur mobile |
| Polices décrites pour tous les alphabets (CSS de 68 Ko) | Jeu latin seulement (accents français, œ et € compris) : CSS de 35 Ko |

Pas d'image à optimiser : la boutique n'utilise que des motifs CSS et des icônes SVG.

**Sofia** · MacBook Pro (Apple Silicon), macOS, 2 décembre 2026 :

| Indicateur | Avant | Après | Gain |
|---|---|---|---|
| Transféré au premier chargement | 562 à 580 Ko | 171 à 190 Ko | −68 % |
| dont JavaScript | 421 Ko | 94 Ko | −78 % |
| Téléphone 4G lente, premier affichage (FCP) | 2,9 s | 1,0 s | −66 % |
| Téléphone 4G lente, contenu principal (LCP) | 3,0 à 3,3 s | 1,2 à 1,6 s | −55 % (sous le seuil « bon » de 2,5 s) |
| Ordinateur, contenu principal (LCP) | 80 à 112 ms | 72 à 100 ms | ≈ (déjà rapide) |

## 7. Known limits

- Connexion : voir les limites de la section 5.
- Paiement : pas de réservation du stock pendant le paiement (survente possible sur le dernier exemplaire, voir `PAYMENT.md`).
- Inscription : aucune limite de création de comptes (pas de captcha ni de quota par adresse IP) ; à ajouter avant une vraie mise en ligne.
- Temps réel : un seul serveur. Les abonnés sont gardés en mémoire ; avec plusieurs instances, il faudrait un relais commun (Postgres LISTEN/NOTIFY ou Redis).
- Back-office : les agrégats de ventes sont en cache 60 s au plus ; une commande écrite directement en base (hors paiement) n'apparaît qu'après ce délai.
- Pseudonymes : ce n'est pas une anonymisation, la clé `PSEUDONYM_SECRET` permet de ré-identifier (`PRIVACY.md`, section 4).
- Charge : mesurée jusqu'à une vingtaine de clients simultanés sur une machine de 2 cœurs ; pas de test au-delà.
