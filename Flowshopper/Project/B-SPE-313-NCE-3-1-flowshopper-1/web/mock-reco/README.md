# Mock de l'API reco

Imite l'API de recommandation de Louis pour que le site avance sans l'attendre (issue #4, CONTRACT.md section 8). Les produits viennent du vrai catalogue et respectent la règle des allergènes : jamais un allergène déclaré, jamais un produit aux allergènes inconnus pour un villageois qui en a déclaré, jamais un produit en rupture.

## Lancer

```
cd web
npm run mock:reco                         # http://localhost:8000
MOCK_RECO_MODE=slow npm run mock:reco     # réponses après MOCK_RECO_DELAY_MS (3 s par défaut)
MOCK_RECO_MODE=down npm run mock:reco     # tout répond 503
```

Avec Docker, depuis la racine : `RECO_API_URL=http://mock-reco:8000 docker compose --profile mock up`.

Le site choisit le mock ou la vraie API avec `RECO_API_URL`, sans changer le code. Un test peut aussi forcer le mode d'une seule requête avec l'en-tête `x-mock-reco-mode: slow` ou `down`.

## Routes

Format de la section 5 du contrat (celui de l'API de Louis). Schémas : `contract/schemas/`.

| Route | Paramètres | Feature |
|---|---|---|
| `GET /reco/popular` | `k`, `villager_id` (facultatif, filtre ses allergènes et régimes) | `trending` |
| `GET /reco/usual` | `villager_id`, `k` | `trending` |
| `GET /reco/buy-again` | `villager_id`, `k` | `dont_forget` |
| `GET /reco/similar` | `product_id`, `k`, `villager_id` (facultatif), `purpose=similar\|replace` | `similar` |
| `GET /reco/for-you` | `villager_id`, `k` | `for_you` |
| `GET /reco/cold-start` | `villager_id`, ou pour un villageois que la reco ne connaît pas encore : `diets`, `allergens`, `favorite_categories` (séparés par des virgules), `k` | `cold_start` |
| `POST /reco/search-reorder` | corps `{ "villager_id"?, "query", "product_ids": [...] }` | `search_reorder` |
| `GET /health` | | |

`k` : nombre de suggestions, de 1 à 20, 5 par défaut.

L'ancienne écriture du mock reste acceptée : paramètres en camelCase (`villagerId`…) et `/reco/dont-forget`.

Réponse : une liste, la meilleure suggestion d'abord.

```json
[
  { "product_id": "FS-0013", "score": 1, "reason": "Même produit chez Flowshopper Basics, 52 % moins cher" }
]
```

Erreurs, au format commun de l'API du site (l'API de Louis renvoie celles de FastAPI ; le site ne lit que le statut) :

| Statut | `code` | Quand |
|---|---|---|
| 400 | `invalid_parameter` | `k` hors limites, identifiant mal formé, paramètre obligatoire absent (`details.parameter`) |
| 400 | `invalid_json` | Corps de `search-reorder` illisible |
| 404 | `villager_not_found`, `product_not_found` | Identifiant inconnu (les comptes du simulateur `V-S0001`… sont acceptés, sans historique : CONTRACT.md, section 6) |
| 404 | `route_not_found` | Route inconnue |
| 503 | `service_unavailable` | Mode `down` |

## Tests

`npm test --workspace mock-reco` valide chaque réponse contre les schémas du contrat. Les mêmes tests tournent contre la vraie API : `RECO_API_URL=http://localhost:8000 npm test --workspace mock-reco`.
