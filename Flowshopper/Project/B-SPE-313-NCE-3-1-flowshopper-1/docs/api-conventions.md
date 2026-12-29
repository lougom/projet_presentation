# Flowshopper | Conventions d'API

Règles communes à toutes les routes de `web/server`. L'API de recommandation de Louis est décrite dans `CONTRACT.md`, section 5. On lui propose de suivre les mêmes conventions pour que le site n'ait qu'une seule façon de lire les réponses et les erreurs.

## URL

- Préfixe : `/api/...`. Pas de numéro de version dans l'URL : le front et l'API vivent dans le même repo et changent ensemble, et les formats partagés avec la reco sont versionnés dans `CONTRACT.md`.
- Noms au pluriel, en minuscules, avec des tirets : `/api/products`, `/api/cart-items`.
- Identifiants des données fournies gardés tels quels : `/api/products/FS-0001`, `/api/villagers/V-0003`.
- Une action qui n'est pas du CRUD est un sous-chemin avec un verbe : `POST /api/cart/reorder-usual`.

| Méthode | Usage | Exemple |
|---|---|---|
| `GET` | Lire, sans effet de bord | `GET /api/products?category=Food` |
| `POST` | Créer, ou lancer une action | `POST /api/events` |
| `PUT` | Remplacer entièrement | `PUT /api/me/preferences` |
| `PATCH` | Modifier en partie | `PATCH /api/cart-items/FS-0001` |
| `DELETE` | Supprimer | `DELETE /api/me` (effacement RGPD) |

## Format des données

- JSON partout, en UTF-8.
- Clés en **camelCase** dans l'API (`priceBells`, `unitPriceBasis`), en **snake_case** dans la base. La conversion se fait dans la route (fonction `toApi`).
- Dates en **ISO 8601 UTC** dans l'API : `"2026-11-25T10:53:55.200Z"`, y compris le champ `occurredAt` des événements (CONTRACT.md, section 4).
- Prix en **clochettes entières** (`priceBells: 173`), jamais en flottant.
- Valeur absente : `null` (jamais une chaîne vide). Liste vide : `[]`.
- Allergènes d'un produit : `null` = **inconnus** (champ vide dans le CSV, jamais considérés comme sûrs), `[]` = aucun allergène, `["milk", "gluten"]` = allergènes présents. Voir DECISIONS.md, 25/11/2026.

## Réponses réussies

Une ressource seule : l'objet directement.

```json
{ "id": "FS-0001", "name": "Coral Bay Gourmet Baguette 1 piece", "priceBells": 173, "allergens": ["gluten"] }
```

Une liste, toujours paginée :

```json
{
  "items": [{ "id": "FS-0001" }, { "id": "FS-0002" }],
  "total": 896,
  "page": 1,
  "pageSize": 24
}
```

| Code | Quand |
|---|---|
| `200` | Lecture ou modification réussie |
| `201` | Création réussie (avec la ressource créée) |
| `202` | Accepté pour un traitement différé (ex. lot d'events) |
| `204` | Réussi, rien à renvoyer (ex. suppression) |

## Erreurs

Toujours le même format, quelle que soit la route :

```json
{
  "error": {
    "code": "invalid_parameter",
    "message": "pageSize doit être un entier entre 1 et 100",
    "details": { "parameter": "pageSize" }
  }
}
```

- `code` : identifiant stable en snake_case, que le front peut tester. Ne change jamais sans passer par le contrat.
- `message` : phrase lisible, pour le développeur (le front affiche son propre texte au villageois).
- `details` : facultatif, infos utiles (paramètre en cause, raison du rejet...).

| Code HTTP | `code` (exemples) | Quand |
|---|---|---|
| `400` | `invalid_parameter`, `invalid_json`, `invalid_event` | Requête mal formée |
| `401` | `not_signed_in` | Connexion requise |
| `403` | `forbidden_role` | Connecté, mais le rôle ne permet pas l'accès |
| `404` | `product_not_found`, `route_not_found` | Ressource ou route inexistante |
| `409` | `out_of_stock`, `already_processed` | Conflit avec l'état actuel |
| `422` | `consent_required` | Requête valide mais refusée par une règle métier |
| `503` | `reco_unavailable` | Service dont on dépend indisponible : le site continue sans |
| `500` | `internal_error` | Bug : jamais de détail technique renvoyé au client |

Comme le demande le sujet, une erreur n'est jamais silencieuse ni générique quand on connaît la raison. Exemple côté reco : `not_enough_history` plutôt que `500`.

## Pagination

- Paramètres `page` (à partir de 1, 1 par défaut) et `pageSize` (1 à 100, 24 par défaut).
- La réponse contient `total` pour afficher « 896 produits » et calculer le nombre de pages (`Math.ceil(total / pageSize)`).
- Une page au-delà de la dernière renvoie `items: []`, pas une erreur.

## Filtres et tri

- Filtres en paramètres de requête, du même nom que le champ : `?category=Food&subcategory=Bakery`.
- Recherche texte : `?q=baguette`.
- Tri : `?sort=price` (croissant) ou `?sort=-price` (décroissant).

Filtres propres aux produits (`GET /api/products`, issue #11) :

| Paramètre | Exemple | Effet |
|---|---|---|
| `q` | `?q=pain` | Cherche dans le nom français et anglais, les mots-clés français, la marque et la description, sans tenir compte des accents (`oeufs` trouve « Œufs »). Sans tri demandé, les produits dont le nom contient le mot passent en premier. |
| `diet` | `?diet=vegan,gluten_free` | Régimes `vegan`, `vegetarian`, `gluten_free`, tous exigés. Un produit végétalien compte comme végétarien. |
| `excludeAllergens` | `?excludeAllergens=gluten,milk` | Retire les produits qui contiennent ces allergènes **et** ceux aux allergènes inconnus (`null`), jamais garantis sans. |
| `nutriscore` | `?nutriscore=B` | Nutri-Score minimum : garde A et B. Les produits sans Nutri-Score sont retirés. |
| `maxPrice` | `?maxPrice=300` | Prix maximum, en clochettes. |
| `order` | `?order=standard` | Issue #25. Par défaut, la recherche (`q`, sans `sort`) d'un villageois qui a accepté la personnalisation est réordonnée par la reco (`POST /reco/search-reorder`, 100 premiers résultats) : la réponse porte `personalOrder: "on"` et le `requestId` de la reco. `standard` garde l'ordre de tout le monde (`personalOrder: "off"`). Si la reco ne répond pas, l'ordre standard, sans `personalOrder`. La reco change l'ordre, jamais le contenu. |

Une valeur inconnue renvoie 400 `invalid_parameter` avec `details.parameter`.

Chaque produit a `name` (nom du catalogue fourni, en anglais) et `nameFr` (nom traduit, issue #63).

## Suggestions

`GET /api/recommendations?feature=for_you&k=4` renvoie la liste de la reco avec les produits de notre base :

```json
{ "requestId": "…", "feature": "for_you", "items": [{ "product": { "id": "FS-0001", "…": "…" }, "reason": "Dans 8 de vos 10 dernières commandes" }] }
```

| Paramètre | Effet |
|---|---|
| `feature` | `trending`, `usual` (vos produits habituels), `dont_forget`, `similar`, `for_you` ou `cold_start`. La réponse renvoie la feature du contrat (section 4) dans `feature` (`usual` y devient `trending`) et la liste demandée dans `list` |
| `k` | Nombre de suggestions, de 1 à 20 (5 par défaut) |
| `productId`, `purpose` | Pour `similar` : produit de départ, et `purpose=replace` pour « Remplacer par… » |

- `usual`, `dont_forget` et `for_you` demandent un villageois qui a accepté la personnalisation (`422 consent_required` sinon). Sans ce consentement, l'identifiant n'est jamais envoyé à la reco.
- Reco absente, en erreur ou plus lente que `RECO_TIMEOUT_MS` (1,5 s par défaut) : `503 reco_unavailable`. Le front masque alors la zone de suggestions.
- Le site revérifie chaque suggestion : jamais un produit en rupture, ni un produit qui contient un allergène déclaré par le villageois (ou dont les allergènes ne sont pas renseignés, pour ce qui se mange). Sans consentement, `allergens` et `diets` sont passés à la reco dans la requête (contrat, section 6).
- Stock en direct (#8) : quand un produit proposé tombe en rupture, le front redemande la liste ; il la redemande aussi après une coupure du temps réel.
- Les produits ignorés (`POST /api/me/dismissed-suggestions { feature, productId }`, réponse `204`) ne reviennent plus pour ce villageois et cette feature, même si la reco les propose encore.

## Appeler l'API depuis le front

- En dev, le serveur Vite redirige `/api` vers Express (`vite.config.ts`) : laisser `VITE_API_URL` vide et appeler `/api/products`.
- Si le front appelle l'API en URL absolue (`VITE_API_URL=http://localhost:3000`), définir `CORS_ORIGIN=http://localhost:5173` dans `web/.env` pour que le navigateur accepte les réponses.
- En docker, Express sert le front et l'API sur le même port : aucune configuration.
