# Flowshopper | Contrat d'interface

## 1. Version

v0.4 - 01/12/2026

### Partager les versions

Chaque équipe doit pouvoir lancer le travail de l'autre, dans une version connue, sans rien modifier.

| Quoi | Comment |
|---|---|
| Contrat | Chaque version du contrat est un tag git sur `main` : `contract-v0.3`, `contract-v1.0`... Le tag est posé au merge de la PR qui change le contrat. |
| Site (web) | Tag `web-vX.Y.Z` sur `main` à chaque version présentée en suivi. Le changelog de la release indique la version du contrat respectée. |
| Reco | Louis tague son repo (`reco-vX.Y.Z`). Le submodule `reco/flowshopper_IA` du monorepo pointe sur un tag, jamais sur une branche en cours. |
| Mettre à jour la reco dans le monorepo | `cd reco/flowshopper_IA && git fetch --tags && git checkout reco-vX.Y.Z`, puis une PR sur le monorepo qui change le pointeur du submodule. |
| Lancer le produit intégré | `docker compose up --build` à la racine : base, site et reco, chacun dans la version taguée. |
| Lancer le site contre le mock | `RECO_API_URL=http://mock-reco:8000 docker compose --profile mock up` : service `mock-reco` ajouté au `docker-compose.yml` avec l'issue #4 (mock décrit section 8). |
| Lancer la reco seule contre le mock du site | Voir le README de `reco/flowshopper_IA` (emplacement donné par Louis). |

Une version de la reco ou du site qui casse le contrat ne doit pas être taguée : le test de conformité de la section 8 passe avant chaque tag.

## 2. Changelog

| Version | Date | Changement | Entrée DECISIONS.md |
|---|---|---|---|
| v0.4 | 01/12/2026 | Section 5 (Recommendation API) écrite à partir de l'API de Louis : format, routes, allergènes et régimes, ruptures, erreurs, temps de réponse | 01/12/2026 · Le site suit le format de l'API de Louis |
| v0.3 | 26/11/2026 | Sections 4 (Events), 6 (Villager data) et 7 (Real-time messages), partage des versions ; allergènes inconnus = `null` | 25/11/2026 · Champ allergènes vide dans le catalogue |
| v0.2 | 25/11/2026 | Ajout des profils utilisateurs, des profils du simulateur de trafic et de l'organisation des mocks | - |
| v0.1 | 18/11/2026 | Création du contrat | - |

## 3. User profiles

Personas tirés du sujet (« Meet the Villagers »). Ce sont eux que le site et les recommandations servent en priorité ; chaque besoin se traduit par une règle concrète, partagée par les deux équipes.

### Pourquoi ces quatre

Ils couvrent les trois difficultés du sujet : la peur de l'informatique (Tortimer), le handicap visuel (Blathers) et la mémoire ou le manque de temps (Gulliver, Resetti). Les deux derniers sont aussi ceux pour qui les recommandations font le plus gagner. K.K. (clavier seul) et The Villager (utilisateur à l'aise) sont couverts par les règles communes : tout le site est utilisable au clavier, et tout reste accessible sans les recommandations.

### Tortimer, la vieille tortue

| | |
|---|---|
| Situation | N'a jamais fait confiance à un ordinateur |
| Besoins | Peu d'étapes, des mots simples, comprendre pourquoi un produit lui est proposé, pouvoir l'ignorer facilement |
| Côté site | Premier passage en 3 étapes, toutes facultatives ; chaque suggestion affiche sa raison et un bouton « Ignorer » ; rien n'est ajouté au panier sans action |
| Côté reco | Chaque suggestion est renvoyée avec une raison courte en français courant ; listes courtes |

### Blathers, le hibou

| | |
|---|---|
| Situation | Voit mal, fait ses courses avec un lecteur d'écran |
| Besoins | Gros texte contrasté, tout lisible et annoncé par le lecteur d'écran |
| Côté site | Texte de base en 18 px, contrastes AA, réglages « grand texte » et « fort contraste » ; le Nutri-Score et les alertes ont toujours un texte, jamais seulement une couleur ; les mises à jour en direct sont annoncées sans inonder le lecteur |
| Côté reco | La raison est du texte brut, lisible telle quelle par un lecteur d'écran |

### Gulliver, la mouette

| | |
|---|---|
| Situation | Oublie tout |
| Besoins | Retrouver son panier habituel sans se souvenir de son contenu |
| Côté site | Bloc « N'oubliez pas… » à l'ouverture, bouton « Refaire mon panier habituel » |
| Côté reco | Features « buy it again » et « usual products » ; la reco préfère ne rien proposer plutôt que se tromper |

### Resetti, la taupe

| | |
|---|---|
| Situation | Toujours pressé, toujours énervé |
| Besoins | Un coup d'œil à ses recommandations et c'est fini, sans parcourir le catalogue |
| Côté site | Suggestions dès l'accueil, ajout en un clic, résultats de recherche réordonnés pour lui |
| Côté reco | Listes de 3 à 5 produits au plus ; réordonnancement de la recherche |

### Règles communes

| Règle | Site | Reco |
|---|---|---|
| Nombre de suggestions | Envoie la taille de liste voulue par le villageois (3 ou 5, 5 par défaut) | Ne dépasse jamais cette taille |
| Préférences | N'envoie que ce que le villageois a déclaré (régimes, allergies, rayons favoris) | N'infère jamais de santé ni de handicap à partir des achats |
| Allergènes | Affiche « Allergènes non renseignés » pour un champ vide | Ne propose jamais un produit dont un allergène déclaré est présent ou inconnu |
| Sans reco | La boutique fonctionne entièrement quand le service ne répond pas | Renvoie des erreurs explicites, jamais génériques |

### Profils du simulateur de trafic

Le simulateur génère des sessions à partir de ces profils, pour remplir le back-office et tester la charge. Les valeurs de départ sont calées sur l'historique fourni (`data/flowshopper_orders.csv`) : un villageois passe en moyenne 25 commandes par an, de 17 produits en moyenne (10 % des commandes en ont 7 ou moins, 10 % en ont 29 ou plus). Ce sont des paramètres réglables, pas des mesures.

| Profil | Persona | Commandes | Produits par commande | Comportement face aux suggestions | Navigation | Préférences déclarées |
|---|---|---|---|---|---|---|
| `tortimer` | Tortimer | Toutes les 2 semaines | 10 à 15 | Lit la raison, ajoute peu, ignore souvent | Peu de pages, beaucoup de temps par page | Aucune, saute le premier passage |
| `blathers` | Blathers | Toutes les 2 semaines | 15 à 20 | Ajoute les produits habituels | Clavier uniquement, réglages grand texte et fort contraste | Rayons favoris |
| `gulliver` | Gulliver | Toutes les semaines | 15 à 20 | Utilise « Refaire mon panier habituel » et « N'oubliez pas… » | Accueil puis panier | Aucune |
| `resetti` | Resetti | Toutes les semaines | 5 à 10 | Ajoute directement depuis l'accueil, ignore le reste | Très courte, sans parcourir le catalogue | Liste de 3 suggestions |
| `new_villager` | Nouveau villageois | Première visite | 7 à 12 | Découvre via les suggestions de démarrage | Premier passage complet, puis recherche | Régime et allergie déclarés |
| `no_consent` | Villageois qui refuse | Toutes les 2 semaines | 15 à 20 | Ne voit que les suggestions non personnalisées | Recherche et catalogue | Refuse personnalisation et statistiques |

Règles :
- Chaque session simulée est marquée comme simulée dans tous ses événements, pour être filtrée dans le back-office.
- Un profil simulé n'utilise que des comptes de test, jamais les identifiants des villageois de l'historique.
- Le profil `no_consent` n'envoie aucun événement de suivi, ce qui permet de vérifier que le site respecte les consentements.

## 4. Events sent by the site

### Deux finalités, deux consentements

Chaque événement a **une seule** finalité, qui décide du consentement requis et de sa destination.

| Finalité | Consentement | Destination | Sert à |
|---|---|---|---|
| `personalization` | « Personnaliser mes suggestions » | Base du site **puis** service de reco | Nourrir les recommandations du villageois |
| `analytics` | « Mesurer l'usage du site » | Base du site uniquement (jamais envoyé à la reco) | Back-office, vue « Recommandations et usage » |

- Aucun événement n'est collecté avant le consentement de sa finalité. Le navigateur ne met même pas en file un événement non consenti, et le serveur revérifie : un événement reçu sans consentement est rejeté (`consent_missing`).
- Un visiteur non connecté n'envoie que des événements `analytics`, et seulement s'il a accepté les statistiques.
- Le retrait d'un consentement s'applique à l'événement suivant. Les événements déjà envoyés sont effacés seulement à la demande du villageois (section 6, effacement).

### Format commun

Tous les événements ont la même enveloppe. Le contenu propre à chaque type est dans `payload`.

| Champ | Type | Description |
|---|---|---|
| `id` | string (UUID v4) | Généré par le navigateur. Sert à ignorer un doublon (renvoi après une coupure réseau). |
| `type` | string | Nom de l'événement, en snake_case (catalogue ci-dessous) |
| `purpose` | `"personalization"` \| `"analytics"` | Finalité, fixée par le type |
| `occurredAt` | string (ISO 8601 UTC) | Moment de l'action, côté navigateur |
| `villagerId` | string \| null | `V-xxxx` (section 6), `null` pour un visiteur non connecté |
| `sessionId` | string (UUID v4) | Une visite (onglet), pour reconstituer un parcours |
| `simulated` | boolean | `true` pour les sessions du simulateur de trafic |
| `payload` | object | Contenu propre au type |

Exemple :

```json
{
  "id": "9269a82a-0d5f-4e17-a93f-07e469f7394e",
  "type": "product_viewed",
  "purpose": "personalization",
  "occurredAt": "2026-11-26T09:53:52.911Z",
  "villagerId": "V-0042",
  "sessionId": "596130a8-fad7-47d0-bf22-21ee091fb307",
  "simulated": false,
  "payload": { "productId": "FS-0001", "source": "recommendation", "feature": "similar" }
}
```

Valeurs réutilisées dans les payloads :
- `feature` (les 5 features + la recherche) : `trending` (populaires et habituels), `dont_forget` (« N'oubliez pas… »), `similar` (« Vous aimerez aussi… » et « Remplacer par… »), `for_you` (« Choisi pour vous »), `cold_start` (nouveau villageois), `search_reorder` (recherche réordonnée).
- `requestId` : identifiant renvoyé par l'API reco avec chaque liste de suggestions (section 5). Il relie l'affichage, le clic, l'ajout et le rejet à la même réponse.

### Catalogue des événements

#### Envoyés à la reco (`personalization`)

| Événement | Déclencheur | Payload |
|---|---|---|
| `product_viewed` | Ouverture d'une fiche produit | `{ "productId": "FS-0001", "source": "catalog" \| "search" \| "recommendation" \| "cart" \| "direct", "feature"?: string }` |
| `search_performed` | Recherche validée (pas à chaque touche) | `{ "query": "pain", "resultCount": 12, "reordered": true }` |
| `search_result_clicked` | Clic sur un résultat de recherche | `{ "query": "pain", "productId": "FS-0003", "position": 2 }` (position à partir de 1) |
| `cart_item_added` | Ajout au panier | `{ "productId": "FS-0001", "quantity": 1, "addedFrom": "manual" \| "usual_cart" \| <feature>, "requestId"?: string }` |
| `cart_item_removed` | Retrait du panier ou quantité baissée | `{ "productId": "FS-0001", "quantity": 1 }` |
| `recommendation_dismissed` | Clic sur « Ignorer » d'une suggestion | `{ "feature": "for_you", "requestId": "…", "productId": "FS-0102" }` : la reco ne doit plus proposer ce produit à ce villageois pour cette feature |
| `order_paid` | Webhook de paiement reçu et vérifié (envoyé **par le serveur**, jamais par le navigateur) | `{ "orderId": "O-S-…", "items": [{ "productId": "FS-0001", "quantity": 2, "unitPriceBells": 173 }], "totalBells": 346 }` |

`order_paid` est la seule exception à la règle du consentement : sans consentement `personalization`, l'événement est quand même envoyé, mais **avec `villagerId: null`**. La reco peut s'en servir pour les produits populaires de l'île (suggestions non personnalisées), sans pouvoir le relier au villageois.

#### Gardés par le site (`analytics`)

| Événement | Déclencheur | Payload |
|---|---|---|
| `page_viewed` | Changement de page | `{ "page": "home" \| "search" \| "product" \| "cart" \| "checkout" \| "welcome" \| "profile" \| "my_data" }` |
| `recommendation_shown` | Liste de suggestions visible à l'écran (au moins 50 % pendant 1 s) | `{ "feature": "dont_forget", "requestId": "…", "productIds": ["FS-0001", "FS-0002"] }` |
| `recommendation_clicked` | Clic sur une suggestion | `{ "feature": "similar", "requestId": "…", "productId": "FS-0010", "position": 1 }` |
| `recommendation_added` | Ajout au panier depuis une suggestion | `{ "feature": "trending", "requestId": "…", "productId": "FS-0010" }` |
| `recommendation_dismissed_stat` | Clic sur « Ignorer » (copie pour les statistiques) | `{ "feature": "for_you", "requestId": "…" }` |
| `feature_used` | Utilisation d'une fonction de la boutique | `{ "name": "usual_cart_reorder" \| "compare" \| "filters" \| "display_settings" \| "suggestion_count" \| "preferences_edit" }` |

### Envoi des lots

**Du navigateur au site** : `POST /api/events` (site), corps `{ "events": [ … ] }`.
- Lots de 20 événements au plus, envoyés toutes les 5 s, et avec `navigator.sendBeacon` quand la page est cachée ou fermée.
- Jamais bloquant : un échec d'envoi n'affiche aucune erreur et ne gêne pas la navigation. Le lot est renvoyé au tick suivant, et gardé dans le navigateur s'il n'a pas pu partir avant la fermeture.

**Du site à la reco** : `POST {RECO_API_URL}/events`, corps `{ "events": [ … ] }`, uniquement les événements `personalization` acceptés.
- 100 événements au plus par requête, triés par `occurredAt`.
- Réponse `202` : `{ "accepted": 98, "rejected": [{ "id": "…", "reason": "unknown_product" }] }`.
- Idempotent : un `id` déjà reçu est ignoré sans erreur (il compte dans `accepted`).
- En cas de `503` ou d'absence de réponse en 2 s, le site renvoie le lot plus tard (1 min, puis 5 min, puis 15 min). Après 5 échecs, l'événement passe en `failed` et apparaît dans la vue « Flux de données » du back-office.

### Raisons de rejet

Un événement rejeté est gardé par le site (statut `rejected`, avec sa raison) pour la vue « Flux de données ». Mêmes codes côté site et côté reco :

| Raison | Quand |
|---|---|
| `invalid_schema` | Champ manquant, mauvais type, `purpose` incohérent avec le `type` |
| `unknown_type` | Type absent du catalogue |
| `unknown_product` | `productId` absent du catalogue |
| `unknown_villager` | `villagerId` inconnu ou effacé |
| `consent_missing` | Pas de consentement pour la finalité au moment de l'action |
| `too_old` | `occurredAt` de plus de 7 jours, ou dans le futur de plus de 5 min |

## 5. Recommendation API

L'API de Louis (`reco/flowshopper_IA`, FastAPI), décrite dans son `CONTRAT.md` et vérifiée sur son code. Le site l'appelle depuis son serveur, jamais depuis le navigateur, à l'adresse `RECO_API_URL` (port `8000` par défaut).

### Format commun

Requête : `GET`, paramètres en snake_case dans l'URL.

| Paramètre | Valeur |
|---|---|
| `villager_id` | `V-xxxx` ou `V-Sxxxx` (section 6) |
| `product_id` | `FS-xxxx` |
| `k` | Nombre de suggestions voulu, de 1 à 50. Le site en demande au plus 20 : il en retire ensuite les produits ignorés, en rupture ou à risque. |

Réponse `200` : une liste, la meilleure suggestion d'abord, `k` au plus.

```json
[
  { "product_id": "FS-0087", "score": 0.92, "reason": "Acheté à 26 dates sur vos 28, dernier achat il y a 16 j" }
]
```

- `score` : plus il est haut, plus le produit est recommandé. Chaque route a son échelle : on ne compare pas deux routes.
- `reason` : phrase courte, affichée telle quelle sous la suggestion (« Pourquoi ? »). Une suggestion sans raison n'est pas affichée. Le nom du produit est déjà sur la carte : la raison n'a pas besoin de le répéter.
- Villageois sans historique (inscrit sur le site, compte du simulateur) : `200` avec ce que la route peut proposer, ou `[]`. Jamais une erreur.
- Pas de `requestId` dans la réponse : le site en crée un par liste reçue et le reprend dans les événements (section 4).
- Schéma : `contract/schemas/reco-suggestions.schema.json`.

### Routes

| Liste du site | Feature (section 4) | Route | Paramètres | État |
|---|---|---|---|---|
| Populaire sur l'île | `trending` | `GET /reco/popular` | `k`, `villager_id` (facultatif : filtre ses allergènes et régimes) | Fait |
| Vos produits habituels | `trending` | `GET /reco/usual` | `villager_id`, `k` | Fait |
| N'oubliez pas… | `dont_forget` | `GET /reco/buy-again` | `villager_id`, `k` | Fait |
| Vous aimerez aussi… / Remplacer par… | `similar` | `GET /reco/similar` | `product_id`, `villager_id` (facultatif), `k`, `purpose` (`similar` ou `replace`, envoyé par le site) | Fait ; `purpose` pas encore lu |
| Choisi pour vous | `for_you` | `GET /reco/for-you` | `villager_id`, `k` | Fait (modèle hybride) ; un villageois sans historique reçoit les populaires |
| Suggestions de démarrage | `cold_start` | `GET /reco/cold-start` | `villager_id`, ou pour un villageois que la reco ne connaît pas : `diets`, `allergens`, `favorite_categories` ; `k` | Fait (reco v0.1.0) |
| Recherche réordonnée | `search_reorder` | `POST /reco/search-reorder` | Corps `{ "villager_id", "query", "product_ids": [...] }` (100 au plus) | Fait (reco v0.1.0) |

Recherche réordonnée : la réponse a le format commun et contient les mêmes produits, les plus probables d'abord. La reco change l'ordre, jamais le contenu : le site remet à la suite les produits oubliés et ignore ceux qu'il n'a pas envoyés. Schéma de la requête : `contract/schemas/reco-search-reorder-request.schema.json`.

### Allergènes et régimes

- Valeurs : celles de la section 6 (snake_case des CSV), séparées par des virgules dans l'URL : `?allergens=milk,nuts&diets=vegan`.
- Villageois qui a accepté la personnalisation : la reco connaît son profil (`PUT /villagers/{villager_id}`, section 6) et ne reçoit que `villager_id`.
- Sans ce consentement, le site ne lui envoie aucun profil : il passe `allergens` et `diets` dans chaque requête, et la reco s'en sert pour filtrer sans les stocker.
- Une suggestion ne contient jamais un produit qui porte un allergène déclaré, ni un produit aux allergènes inconnus si le villageois en a déclaré au moins un (section 6). Un régime déclaré écarte les produits qui ne le respectent pas.
- Le site applique les mêmes règles en filet de sécurité : un produit à risque reçu de la reco n'est jamais affiché.
- La reco lit les préférences des villageois de l'historique dans `data/flowshopper_users.csv`, celles des profils reçus par `PUT /villagers/{villager_id}`, et `allergens` et `diets` passés dans les requêtes (reco v0.1.0).

### Ruptures de stock

- Format : section 6, « Stock en direct » (`PUT /products/{product_id}/availability`, `{ "available", "stock", "updatedAt" }`).
- La reco ne propose jamais un produit `available: false`, sauf comme produit d'origine de « Remplacer par… ».
- La reco reçoit ces messages (reco v0.1.0). Le site retire aussi lui-même les produits en rupture, en filet de sécurité.

### Erreurs

| Code | Quand | Corps (FastAPI) |
|---|---|---|
| `404` | Produit inconnu (`similar`) | `{ "detail": "Produit inconnu" }` |
| `422` | Paramètre manquant ou invalide (ex. `k=0`) | Détail FastAPI |
| `503` | Modèle indisponible | `{ "detail": "Modèle indisponible" }` |

Le site ne lit que le statut. Toute réponse autre que `200`, mal formée ou trop lente cache la liste concernée, sans message d'erreur au villageois : la boutique marche sans la reco (DECISIONS.md, 27/11/2026).

### Temps de réponse

- Attendu : moins de 300 ms par liste.
- Le site attend 1,5 s au plus (`RECO_TIMEOUT_MS`), puis cache la liste.
- Mesuré le 01/12/2026, en local, sur les routes faites : moins de 30 ms.
- Mesuré le 02/12/2026 sur la machine de Sarra (AMD Ryzen 7 7735HS, WSL2), API de Louis lancée par `docker compose`, `npm run reco:latency` (100 appels par route, `k=20`, l'un après l'autre) :

  | Liste | Route | p50 | p95 | max | Réponses |
  |---|---|---|---|---|---|
  | Populaire | `/reco/popular` | 6 ms | 7 ms | 11 ms | 100 × 200 |
  | Habituels | `/reco/usual` | 11 ms | 13 ms | 15 ms | 100 × 200 |
  | N'oubliez pas | `/reco/buy-again` | 15 ms | 20 ms | 23 ms | 100 × 200 |
  | Similaires | `/reco/similar` | 11 ms | 14 ms | 17 ms | 100 × 200 |
  | Choisi pour vous | `/reco/for-you` | 9 ms | 31 ms | 67 ms | 100 × 200 |
  | Démarrage | `/reco/cold-start` | – | – | – | 100 × 404 (route pas encore faite) |

  Toutes les routes faites répondent en moins de 31 ms (p95), loin du délai de 1,5 s du site.
- Test d'intégration du 02/12/2026 (`npm run test:reco`) : 10 réussis sur 11. Le site sert bien les vraies suggestions « Populaire » et « Vos produits habituels ». Écart restant : `k=0` répond `200` au lieu de `422` (validation de `k` à ajouter côté reco).
- Pour remesurer : `cd web && npm run reco:latency` (100 appels par route, médiane, p95 et max, en tableau Markdown à coller ici). Le test d'intégration vérifie aussi le temps vu par le site (p95 sous 300 ms, voir ci-dessous).

### Vérifier l'API

- `RECO_API_URL=http://localhost:8000 npm test --workspace mock-reco` lance les tests de conformité (section 8) contre la vraie API. Au 04/12/2026, avec la reco v0.1.0 : 22 réussis, 0 en échec (les 11 tests propres au mock sont ignorés). Contre la vraie API, les erreurs suivent le tableau ci-dessus : `422` pour un paramètre invalide, `{ "detail": … }` comme corps, effacement toujours `204`.
- `cd web && npm run test:reco` lance le test d'intégration site ↔ vraie API (`web/server/test/reco.integration.test.ts`, issue #10) : format des réponses, erreurs explicites, compte sans historique, suggestions « Populaire » et « Vos produits habituels » réellement servies par le site, temps de réponse. Il faut la base et l'API lancées (`docker compose up -d db reco`). Ignoré par `npm test` et par la CI, qui n'ont pas l'API de Louis.

## 6. Villager data

### Identifiants

| Villageois | Identifiant | Origine |
|---|---|---|
| Historique fourni | `V-0001` à `V-1000` | Les mêmes que dans `data/flowshopper_users.csv` et `flowshopper_orders.csv`, des deux côtés. Leurs recommandations s'appuient sur leurs commandes passées. |
| Inscrit sur le site | `V-1001`, `V-1002`… | Attribué par le site (séquence en base). Commence sans historique. |
| Simulateur de trafic | `V-S0001`, `V-S0002`… | Comptes de test, jamais un identifiant de l'historique (section 3). |

- Le site est la seule source des identifiants : la reco n'en crée jamais.
- Un villageois de l'historique se connecte avec son identifiant `V-xxxx` (méthode de connexion justifiée dans `ARCHITECTURE.md`).
- Les commandes gardent leur identifiant : `O-000001`… pour l'historique, `O-S-<uuid>` pour les commandes passées sur le site.

### Préférences déclarées

Seul ce que le villageois déclare est envoyé, jamais ce que le site pourrait déduire. Valeurs en snake_case, celles des CSV fournis :

| Champ | Valeurs |
|---|---|
| `diets` | `vegan`, `vegetarian`, `gluten_free` |
| `allergens` | `celery`, `crustaceans`, `eggs`, `fish`, `gluten`, `milk`, `molluscs`, `mustard`, `nuts`, `peanuts`, `sesame`, `soy`, `sulphites` (les 14 allergènes réglementaires moins le lupin, absent du catalogue) |
| `favoriteCategories` | Les sous-catégories alimentaires du catalogue : `Bakery`, `Dairy & Eggs`, `Frozen`, `Fruits & Vegetables`, `Juices & Smoothies`, `Meat & Fish`, `Pantry`, `Snacks & Sweets`, `Water & Soft Drinks` |
| `suggestionCount` | `3` ou `5` (5 par défaut, section 3) |

Allergènes d'un produit, côté catalogue : `null` = **inconnus** (champ vide dans le CSV), `[]` = aucun allergène, sinon la liste. Un produit aux allergènes inconnus n'est jamais proposé à un villageois qui a déclaré au moins un allergène (DECISIONS.md, 25/11/2026).

### Création et mise à jour d'un villageois

Quand un villageois s'inscrit ou modifie ses préférences, et **seulement s'il a accepté la personnalisation**, le site envoie son profil complet :

`PUT {RECO_API_URL}/villagers/{villagerId}`

```json
{
  "diets": ["vegetarian"],
  "allergens": ["nuts"],
  "favoriteCategories": ["Bakery", "Fruits & Vegetables"],
  "suggestionCount": 3,
  "source": "signup",
  "updatedAt": "2026-11-26T10:12:00.000Z"
}
```

- Réponse `204`. Le `PUT` remplace tout le profil : le renvoyer deux fois ne change rien.
- `source` : `history` (villageois du CSV) ou `signup` (inscrit sur le site).
- Les 1000 villageois de l'historique sont déjà connus des deux côtés avec les préférences du CSV : le site n'envoie un `PUT` que s'ils les modifient.
- Si le villageois retire son consentement à la personnalisation, le site envoie `DELETE /villagers/{villagerId}/profile` : la reco oublie ses préférences et ses événements, mais l'identifiant reste valide.

**Sans consentement à la personnalisation**, le site n'envoie aucun profil. Pour que les suggestions non personnalisées (produits populaires de l'île) restent sûres, il passe les allergènes et régimes déclarés **dans chaque requête** (section 5). La reco s'en sert pour filtrer, sans les stocker.

### Stock en direct

Quand le stock d'un produit change d'état, le site prévient la reco :

`PUT {RECO_API_URL}/products/{productId}/availability`

```json
{ "available": false, "stock": 0, "updatedAt": "2026-11-26T10:15:00.000Z" }
```

- Envoyé quand un produit passe à 0 (`available: false`) et quand il revient en stock (`available: true`). Pas à chaque vente.
- Au démarrage, le site envoie l'état de tous les produits en rupture (42 dans le catalogue fourni).
- La reco ne propose jamais un produit `available: false`, sauf pour « Remplacer par… », où c'est le produit d'origine.
- Format à confirmer par Louis (issue #2, « Format des ruptures de stock reçues »). Côté reco : section 5, « Ruptures de stock ».

### Effacement d'un villageois

Depuis la page « Mes données », le villageois efface son profil. Le site demande alors à la reco d'effacer tout ce qu'elle sait de lui :

`DELETE {RECO_API_URL}/villagers/{villagerId}`

- La reco efface le profil, les préférences et tous les événements reçus pour cet identifiant, et ne s'en sert plus dans ses modèles (y compris pour un villageois de l'historique). Réponse `204`.
- `404` (identifiant inconnu ou déjà effacé) est traité comme un succès.
- Si la reco ne répond pas ou renvoie `503`, le site réessaie (1 min, 5 min, 15 min, puis toutes les heures) jusqu'au `204`. La demande reste visible dans le back-office tant qu'elle n'est pas confirmée.
- Côté site : le profil, les préférences, les consentements, le panier et les événements sont supprimés. Les commandes sont gardées pour la comptabilité (base légale : obligation légale, voir `PRIVACY.md`), sans lien avec le profil effacé.

## 7. Real-time messages

### Connexion

- Une seule connexion WebSocket par onglet : `ws://<hôte>/ws` (`wss://` en HTTPS).
- L'identité vient du cookie de session : villageois, membre de l'équipe de Nook ou visiteur.
- Tous les messages sont du JSON avec la même enveloppe :

| Champ | Type | Description |
|---|---|---|
| `type` | string | Nom du message |
| `channel` | string | Canal concerné |
| `seq` | number | Numéro croissant par canal, pour repérer un message manqué |
| `sentAt` | string (ISO 8601 UTC) | Heure d'envoi par le serveur |
| `data` | object | Contenu propre au message |

### Abonnement

Le navigateur s'abonne aux canaux dont la page a besoin :

```json
{ "type": "subscribe", "channels": ["stock", "suggestions"] }
```

Le serveur répond `subscribed` avec les canaux acceptés, et `error` (`{ "code": "forbidden_channel", "channel": "backoffice.sales" }`) pour un canal non autorisé. `unsubscribe` fonctionne de la même façon.

### Canaux

| Canal | Qui peut s'abonner | Message | `data` | Effet à l'écran |
|---|---|---|---|---|
| `stock` | Tout le monde | `stock.updated` | `{ "productId": "FS-0001", "stock": 3, "available": true }` | Stock et bouton « Ajouter » mis à jour sans recharger |
| `orders` | Le villageois connecté (ses commandes seulement) | `order.updated` | `{ "orderId": "O-S-…", "status": "paid" \| "failed" \| "cancelled" }` | Page de confirmation mise à jour à la réception du webhook |
| `suggestions` | Le villageois connecté | `suggestions.stale` | `{ "features": ["similar", "for_you"], "reason": "stock" \| "cart" \| "preferences" }` | Le front redemande les suggestions concernées à l'API |
| `backoffice.sales` | Rôles `manager`, `analyst` | `sale.recorded` | `{ "orderId": "O-S-…", "items": [{ "productId": "FS-0001", "quantity": 2 }], "totalBells": 346 }` | Vue « Ventes et stock » mise à jour |
| `backoffice.stock` | Rôles `manager`, `analyst` | `stock.alert` | Rupture : `{ "productId": "FS-0001", "name": "Navet", "stock": 0, "level": "out", "reportedToReco": true }`. Stock bas, quand le produit passe à 5 ou moins : `{ "productId": "FS-0001", "name": "Navet", "stock": 3, "level": "low" }` | « Alertes en direct » et vue « Ventes et stock » |
| `backoffice.events` | Rôle `manager` | `events.summary` | `{ "accepted": 120, "rejected": 2, "failed": 0, "last": [{ "id": "…", "type": "product_viewed", "status": "rejected", "reason": "unknown_product" }] }`. `failed` : événements passés en échec vers la reco (5 essais ratés) | Vue « Flux de données », et alerte si `failed` > 0 ; au plus une fois par seconde |

- Aucune donnée personnelle dans les canaux du back-office : les villageois y apparaissent sous leur pseudonyme (`PRIVACY.md`), jamais sous leur identifiant `V-xxxx`.
- Un message ne transporte que ce qui a changé. Après une reconnexion, l'état complet est relu par l'API REST.

### Reconnexion

- Le serveur envoie un `ping` WebSocket toutes les 25 s. Sans réponse, il ferme la connexion.
- Le navigateur se reconnecte seul après une coupure : 1 s, 2 s, 4 s, 8 s… jusqu'à 30 s au plus, avec un délai aléatoire de ± 20 % pour éviter que tous les onglets reviennent en même temps.
- À la reconnexion, il se réabonne à ses canaux, puis relit l'état par l'API REST : les messages manqués ne sont pas rejoués. Un saut dans `seq` déclenche aussi cette relecture.
- Pendant la coupure, la page reste utilisable. Un bandeau discret « Mises à jour en direct interrompues, reconnexion… » s'affiche après 5 s, et disparaît au retour.
- Accessibilité : les mises à jour sont annoncées dans une zone `aria-live="polite"`, regroupées (une annonce toutes les 10 s au plus, ex. « 3 produits mis à jour »), pour ne pas inonder le lecteur d'écran.

## 8. Mocks

Chaque équipe développe contre un mock de l'autre, pour ne jamais attendre. Les emplacements ci-dessous sont ceux prévus par les issues #4 (mock de l'API reco) et #10 (mock des événements du site).

| Mock | Côté | Emplacement | Ce qu'il imite |
|---|---|---|---|
| Mock de l'API reco | Web | `web/mock-reco/` | Les réponses de la section 5 pour les 5 features et le réordonnancement de la recherche, avec leurs raisons et leurs erreurs |
| Mock du site | IA | `reco/flowshopper_IA/` (emplacement exact donné par Louis) | Des lots d'événements au format de la section 4 |

### Utilisation

- Le site choisit entre le mock et la vraie API avec la variable d'environnement `RECO_API_URL`, sans modifier le code.
- Le mock de l'API reco a trois modes, choisis avec `MOCK_RECO_MODE` : `normal`, `slow` (réponses lentes) et `down` (service indisponible). Les deux derniers servent à tester que la boutique continue de fonctionner sans suggestions.
- Les produits renvoyés par le mock viennent du vrai catalogue (`data/flowshopper_catalog.csv`) et respectent la règle des allergènes de la section 3.
- Lancer le mock : `cd web && npm run mock:reco` (port 8000), ou `RECO_API_URL=http://mock-reco:8000 docker compose --profile mock up`. Routes, paramètres et erreurs : `web/mock-reco/README.md`.
- Le mock répond au format de la section 5 (liste `[{ product_id, score, reason }]`, paramètres en snake_case). Il fait déjà les routes que la reco n'a pas encore (`cold-start`, `search-reorder`). Ses erreurs gardent le format commun du site `{ error: { code, message, details } }` ; le site ne lit que leur statut.

### Rester aligné avec le contrat

- Chaque format du contrat (événements, réponses, erreurs) a un schéma JSON dans `contract/schemas/` : `reco-suggestions`, `reco-search-reorder-request` et `error` pour l'API reco.
- Un test valide les réponses du mock contre ces schémas, et le même test tourne contre la vraie API de Louis : `RECO_API_URL=http://localhost:8000 npm test --workspace mock-reco` (les tests propres au mock, comme ses erreurs et ses modes, sont alors sautés).
- Tout changement de format suit le même chemin : nouvelle entrée dans DECISIONS.md, nouvelle version du contrat, mise à jour du schéma puis des deux mocks.