# Flowshopper | Simulateur de trafic

Issue #27. Le simulateur génère des visites de villageois sur la boutique, pour remplir le back-office et tester la charge. Il suit les profils du contrat (`CONTRACT.md`, section 3, « Profils du simulateur de trafic »).

## Lancer

Le site doit tourner (`docker compose up`, `npm run dev` ou `npm start`), avec la base et une reco : la vraie (lancée par `docker compose up`) ou le mock (`npm run mock:reco`). Les commandes se lancent dans `web/`.

```
npm run simulate
npm run simulate -- --debit 60 --duree 120
npm run simulate -- --profils gulliver,resetti --vitesse 0
```

| Option | Défaut | Effet |
|---|---|---|
| `--debit` | `30` | Visites lancées par minute |
| `--duree` | `60` | Durée du lancement, en secondes. Les visites en cours se terminent ensuite. |
| `--vitesse` | `0.1` | Temps passé par page : `1` = rythme du profil (10 à 60 s par page), `0` = aussi vite que possible (test de charge) |
| `--profils` | tous | Liste séparée par des virgules |
| `--site` | `SITE_URL` ou `http://localhost:3000` | Adresse de l'API du site |

`DATABASE_URL` (fichier `web/.env`) sert uniquement à créer les comptes de test s'ils manquent. Tout le reste passe par l'API, comme un navigateur.

À la fin, le simulateur affiche le nombre de visites par profil, de requêtes et d'erreurs, les temps de réponse (médiane et 95e centile) et les événements acceptés ou refusés.

## Comptes et marquage

- Comptes de test `V-S0001` à `V-S0060`, 10 par profil (`tortimer` à partir de `V-S0001`, `blathers` de `V-S0011`, `gulliver` de `V-S0021`, `resetti` de `V-S0031`, `new_villager` de `V-S0041`, `no_consent` de `V-S0051`). Jamais un villageois de l'historique.
- Chaque événement envoyé porte `simulated: true` (`CONTRACT.md`, section 4).
- Un compte ne fait qu'une visite à la fois, et chaque visite commence par un panier vide.
- Les comptes `gulliver` reçoivent une commande payée d'il y a une semaine (`O-SIM-V-S0021`…), pour que « Refaire mon panier habituel » ait quelque chose à refaire.

## Ce que fait chaque profil

| Profil | Visite |
|---|---|
| `tortimer` | Peu de pages, longues. Ouvre la fiche avant d'ajouter une suggestion, en ignore souvent. Pas de premier passage. |
| `blathers` | Grand texte et fort contraste (panneau Affichage), rayons favoris, ajoute ses produits habituels. |
| `gulliver` | « Refaire mon panier habituel », puis « N'oubliez pas… ». Accueil puis panier. |
| `resetti` | Très courte : ajoute depuis l'accueil et le catalogue sans ouvrir les fiches. Listes de 3 suggestions. |
| `new_villager` | Premier passage complet (végétarien, allergique aux fruits à coque), suggestions de démarrage, puis recherche, parfois filtrée sur son régime. |
| `no_consent` | Refuse personnalisation et statistiques : recherche et catalogue, aucun événement envoyé. |

Les profils « toutes les semaines » (`gulliver`, `resetti`) sont tirés deux fois plus souvent que les autres. Le nombre de produits par visite suit le contrat (10 à 15 pour `tortimer`, etc.).

La visite s'arrête au panier : le paiement passe par la page de Stripe, que le simulateur n'ouvre pas.

## Back-office

L'accueil du back-office montre l'activité des 15 dernières minutes (visites, villageois, événements par type), en direct pour le gérant et rafraîchie toutes les 10 s pour l'analyste. Le trafic simulé est exclu par défaut ; la case « Inclure le trafic simulé » l'ajoute, et le nombre de visites simulées masquées est affiché. API : `GET /api/admin/activity?simulated=include`.

## Mock de la reco

Le mock accepte les comptes `V-S…` comme des villageois sans historique : leurs listes personnelles sont vides, les produits populaires sont remplis. La vraie API doit faire de même (`CONTRACT.md`, section 6).

## Tests

`e2e/simulateur.spec.ts` lance le simulateur pendant 4 s sur le site de test, vérifie que l'activité monte sans recharger la page, que le filtre retire les visites simulées, que tous leurs événements sont marqués et que `no_consent` n'en envoie aucun.
