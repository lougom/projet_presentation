# Performance : avant-sarra → apres-sarra

- Avant : 02/12/2026 14:41:28 · AMD Ryzen 7 7735HS with Radeon Graphics · 16 cœurs · 7 Go · linux 6.6.87.2-microsoft-standard-WSL2
- Après : 02/12/2026 14:47:53 · AMD Ryzen 7 7735HS with Radeon Graphics · 16 cœurs · 7 Go · linux 6.6.87.2-microsoft-standard-WSL2

Gain : positif = plus rapide (ou moins gourmand) après ; « ≈ » = écart de moins de 3 ms, du bruit de mesure.

| Endpoint | p50 avant | p50 après | p95 avant | p95 après | Gain (p95) |
|---|---|---|---|---|---|
| Catalogue (page 1) | 5.3 ms | 5 ms | 8.6 ms | 6.2 ms | ≈ |
| Catalogue filtré (rayon, régime, tri) | 7.5 ms | 7 ms | 9.3 ms | 9.1 ms | ≈ |
| Recherche « pain » | 6.7 ms | 7.4 ms | 9.5 ms | 8.1 ms | ≈ |
| Fiche produit | 2.2 ms | 2.2 ms | 3 ms | 3.5 ms | ≈ |
| Suggestions populaires | 5.8 ms | 2.5 ms | 9.3 ms | 4.1 ms | +56 % |
| Session (/api/me) | 5.4 ms | 5.1 ms | 7.5 ms | 6.7 ms | ≈ |
| Panier | 4.3 ms | 4.3 ms | 5.6 ms | 6.1 ms | ≈ |
| Mes commandes | 5.6 ms | 6.4 ms | 6.6 ms | 7.9 ms | ≈ |
| Suggestions habituelles | 8.8 ms | 7 ms | 10.3 ms | 9.4 ms | ≈ |
| Mes données | 4.7 ms | 4.5 ms | 10.5 ms | 9.8 ms | ≈ |
| Événements (lot de 20) | 71.9 ms | 11.7 ms | 86.9 ms | 14.5 ms | +83 % |
| Back-office · ventes et stock (12 mois) | 828.9 ms | 7.2 ms | 927.9 ms | 9.2 ms | +99 % |
| Back-office · recommandations et usage | 4.8 ms | 4.9 ms | 5.9 ms | 7.3 ms | ≈ |
| Back-office · santé de l’instrumentation | 9.8 ms | 15.9 ms | 12.3 ms | 19.7 ms | -60 % |
| Back-office · flux de données | 9 ms | 15.1 ms | 12.3 ms | 18 ms | -46 % |
| Back-office · activité en direct | 3.5 ms | 3.7 ms | 4.8 ms | 4.8 ms | ≈ |
| Back-office · villageois actifs | 22.6 ms | 30.7 ms | 28 ms | 35.7 ms | -28 % |

| Charge et ressources | Avant | Après | Gain |
|---|---|---|---|
| Requêtes par seconde (10 → 10 clients) | 528.4 | 894.6 | +69 % |
| Temps de réponse sous charge, p95 | 112.5 ms | 19.2 ms | +83 % |
| CPU du serveur | 0 % | 108.7 % | – |
| Mémoire sous charge | 0 Mo | 275.1 Mo | – |
| Retard de boucle p99 | 0 ms | 13.32 ms | – |
