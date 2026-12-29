# Mesure « avant-sarra »

02/12/2026 14:41:28 · AMD Ryzen 7 7735HS with Radeon Graphics · 16 cœurs · 7 Go · linux 6.6.87.2-microsoft-standard-WSL2

## Endpoints (50 appels chacun, l'un après l'autre)

| Endpoint | p50 | p95 | max | Erreurs |
|---|---|---|---|---|
| Catalogue (page 1) | 5.3 ms | 8.6 ms | 10.4 ms | 0 |
| Catalogue filtré (rayon, régime, tri) | 7.5 ms | 9.3 ms | 9.5 ms | 0 |
| Recherche « pain » | 6.7 ms | 9.5 ms | 10.1 ms | 0 |
| Fiche produit | 2.2 ms | 3 ms | 3.6 ms | 0 |
| Suggestions populaires | 5.8 ms | 9.3 ms | 37 ms | 0 |
| Session (/api/me) | 5.4 ms | 7.5 ms | 7.9 ms | 0 |
| Panier | 4.3 ms | 5.6 ms | 9.1 ms | 0 |
| Mes commandes | 5.6 ms | 6.6 ms | 7.3 ms | 0 |
| Suggestions habituelles | 8.8 ms | 10.3 ms | 10.3 ms | 0 |
| Mes données | 4.7 ms | 10.5 ms | 13.6 ms | 0 |
| Événements (lot de 20) | 71.9 ms | 86.9 ms | 136.6 ms | 0 |
| Back-office · ventes et stock (12 mois) | 828.9 ms | 927.9 ms | 1031.5 ms | 0 |
| Back-office · recommandations et usage | 4.8 ms | 5.9 ms | 6 ms | 0 |
| Back-office · santé de l’instrumentation | 9.8 ms | 12.3 ms | 13.5 ms | 0 |
| Back-office · flux de données | 9 ms | 12.3 ms | 13.6 ms | 0 |
| Back-office · activité en direct | 3.5 ms | 4.8 ms | 6.2 ms | 0 |
| Back-office · villageois actifs | 22.6 ms | 28 ms | 38.4 ms | 0 |

## Charge et ressources du serveur

| Clients | Requêtes/s | p50 | p95 | Erreurs | CPU | Mémoire (repos → charge) | Retard de boucle p99 |
|---|---|---|---|---|---|---|---|
| 10 | 528.4 | 8.2 ms | 112.5 ms | 0 | 0 % | 0 → 0 Mo | 0 ms |
