# Mesure « apres-sarra »

02/12/2026 14:47:53 · AMD Ryzen 7 7735HS with Radeon Graphics · 16 cœurs · 7 Go · linux 6.6.87.2-microsoft-standard-WSL2

## Endpoints (50 appels chacun, l'un après l'autre)

| Endpoint | p50 | p95 | max | Erreurs |
|---|---|---|---|---|
| Catalogue (page 1) | 5 ms | 6.2 ms | 7.1 ms | 0 |
| Catalogue filtré (rayon, régime, tri) | 7 ms | 9.1 ms | 9.6 ms | 0 |
| Recherche « pain » | 7.4 ms | 8.1 ms | 8.5 ms | 0 |
| Fiche produit | 2.2 ms | 3.5 ms | 4.2 ms | 0 |
| Suggestions populaires | 2.5 ms | 4.1 ms | 6.3 ms | 50 |
| Session (/api/me) | 5.1 ms | 6.7 ms | 7.1 ms | 0 |
| Panier | 4.3 ms | 6.1 ms | 8.3 ms | 0 |
| Mes commandes | 6.4 ms | 7.9 ms | 8 ms | 0 |
| Suggestions habituelles | 7 ms | 9.4 ms | 10.6 ms | 50 |
| Mes données | 4.5 ms | 9.8 ms | 13.4 ms | 0 |
| Événements (lot de 20) | 11.7 ms | 14.5 ms | 14.9 ms | 0 |
| Back-office · ventes et stock (12 mois) | 7.2 ms | 9.2 ms | 11.1 ms | 0 |
| Back-office · recommandations et usage | 4.9 ms | 7.3 ms | 8.3 ms | 0 |
| Back-office · santé de l’instrumentation | 15.9 ms | 19.7 ms | 21.6 ms | 0 |
| Back-office · flux de données | 15.1 ms | 18 ms | 20 ms | 0 |
| Back-office · activité en direct | 3.7 ms | 4.8 ms | 5.3 ms | 0 |
| Back-office · villageois actifs | 30.7 ms | 35.7 ms | 42.3 ms | 0 |

## Charge et ressources du serveur

| Clients | Requêtes/s | p50 | p95 | Erreurs | CPU | Mémoire (repos → charge) | Retard de boucle p99 |
|---|---|---|---|---|---|---|---|
| 10 | 894.6 | 10.3 ms | 19.2 ms | 3256 | 108.7 % | 142.7 → 275.1 Mo | 13.32 ms |
