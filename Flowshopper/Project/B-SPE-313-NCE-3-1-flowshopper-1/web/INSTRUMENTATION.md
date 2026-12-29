# Flowshopper | Instrumentation

Ce que la boutique mesure, comment les événements arrivent jusqu'à la reco, et comment le back-office les lit. Le format des événements (enveloppe, types, finalités, consentements, raisons de rejet) est fixé par `CONTRACT.md`, section 4.

## 1. Purposes

Deux finalités, chacune avec son propre consentement (`PRIVACY.md`, section 3) :

| Finalité | Consentement | Pour qui | À quoi ça sert |
|---|---|---|---|
| `personalization` : nourrir le système de recommandation | « Personnaliser mes suggestions » | La reco (Louis) | Apprendre ce que chaque villageois regarde, achète et ignore, pour lui proposer les bons produits |
| `analytics` : statistiques produit | « Mesurer l'usage du site » | L'équipe de Nook (back-office) | Savoir quelles suggestions et quelles fonctions de la boutique servent vraiment, sont découvertes ou jamais utilisées |

Les événements statistiques ne quittent jamais la base du site. Sans consentement, aucun événement de la finalité n'est créé, et la boutique marche quand même.

## 2. Event catalog

Les 13 événements du contrat sont branchés. La section « Santé de l'instrumentation » du back-office liste chaque type avec son nombre de réceptions : un type à 0 signale un branchement manquant.

| Événement | Déclenché quand | Payload | Finalité et consentement requis | Destination | Où |
|---|---|---|---|---|---|
| `product_viewed` | Fiche produit ouverte | `productId`, `source` (catalogue, recherche, suggestion, panier, direct), `feature` | Personnalisation | Base du site, puis reco | `client/src/lib/tracking.ts` |
| `search_performed` | Recherche validée, une fois par requête | `query`, `resultCount`, `reordered` | Personnalisation | Base du site, puis reco | `client/src/pages/SearchPage.tsx` |
| `search_result_clicked` | Résultat ouvert | `query`, `productId`, `position` | Personnalisation | Base du site, puis reco | `client/src/pages/SearchPage.tsx` |
| `cart_item_added` | Ajout au panier (manuel, panier habituel, suggestion) | `productId`, `quantity`, `addedFrom`, `requestId` | Personnalisation | Base du site, puis reco | `client/src/lib/cart.tsx` |
| `cart_item_removed` | Retrait, quantité baissée, panier vidé | `productId`, `quantity` | Personnalisation | Base du site, puis reco | `client/src/lib/cart.tsx` |
| `recommendation_dismissed` | « Ignorer » sur une suggestion | `feature`, `requestId`, `productId` | Personnalisation | Base du site, puis reco | `client/src/components/product/Suggestions.tsx` |
| `order_paid` | Paiement confirmé par le webhook Stripe (envoyé **par le serveur**) | `orderId`, `items` (produit, quantité, prix), `totalBells` | Personnalisation (sans villageois s'il n'a pas consenti) | Base du site, puis reco | `server/src/payments/orders.ts` |
| `page_viewed` | Changement de page | `page` | Statistiques | Base du site uniquement | `client/src/lib/tracking.ts` |
| `recommendation_shown` | Liste de suggestions visible (moitié de la zone pendant 1 s) | `feature`, `requestId`, `productIds` (produits réellement affichés) | Statistiques | Base du site uniquement | `client/src/components/product/Suggestions.tsx` |
| `recommendation_clicked` | Suggestion ouverte | `feature`, `requestId`, `productId`, `position` | Statistiques | Base du site uniquement | `client/src/components/product/Suggestions.tsx` |
| `recommendation_added` | Suggestion ajoutée au panier | `feature`, `requestId`, `productId` | Statistiques | Base du site uniquement | `client/src/components/product/Suggestions.tsx` |
| `recommendation_dismissed_stat` | Copie statistique de « Ignorer » | `feature`, `requestId` | Statistiques | Base du site uniquement | `client/src/components/product/Suggestions.tsx` |
| `feature_used` | Une fonction de la boutique a servi (liste en section 5) | `name` | Statistiques | Base du site uniquement | `lib/cart.tsx`, `lib/display.tsx`, `pages/SearchPage.tsx`, `pages/PreferencesPage.tsx`, `pages/WelcomePage.tsx`, `components/search/CompareTray.tsx` |

Chaque événement a un `id` (UUID) généré à la source : un événement renvoyé n'est jamais compté deux fois. Les comptes du simulateur (`V-S…`) sont toujours marqués `simulated: true` par le serveur, même sans le drapeau ; leurs événements partent vers la reco avec ce drapeau, pour qu'elle puisse les écarter de l'entraînement (`SIMULATOR.md`).

## 3. Collection

```
navigateur ──lots, 5 s ou 20 événements──▶ POST /api/events ──▶ table event ──forwarder, toutes les 5 s──▶ POST {reco}/events
(client/src/lib/tracker.ts)               (server/src/events/ingest.ts)       (server/src/events/forwarder.ts, personnalisation seulement)
```

- **Lots** : le navigateur met un événement en file seulement si le consentement de sa finalité est donné. La file part par lots (`fetch` keepalive) toutes les 5 s ou dès 20 événements : la navigation n'attend jamais l'envoi.
- **Fermeture de la page** : onglet caché ou fermé, la file part avec `navigator.sendBeacon` ; si le navigateur le refuse, le lot est gardé dans le `localStorage` et renvoyé au prochain chargement.
- **Réessais côté navigateur** : échec réseau, le lot repart au tick suivant.
- **Côté serveur** : chaque événement est vérifié (schéma du contrat, type, produit connu, villageois connecté, consentement, âge) puis **toujours stocké** dans `event`, même refusé, avec un statut :

| Statut | Signification |
|---|---|
| `accepted` | Gardé. Statistique : reste sur le site. Personnalisation : en attente d'envoi à la reco |
| `sent` | Accepté par la reco (`202`) |
| `rejected` | Refusé par le site ou par la reco, avec sa raison (`reject_reason`, `CONTRACT.md` section 4) |
| `failed` | Reco injoignable 5 fois de suite |

- **Réessais vers la reco** : le forwarder envoie les événements de personnalisation par lots toutes les 5 s. Si la reco ne répond pas, l'envoi est retenté après 1 min, 5 min, 15 min puis 1 h.

## 4. Failure behavior

| Panne | Ce qui se passe | Ce que voit le villageois |
|---|---|---|
| Collecte du site injoignable (`POST /api/events` en erreur) | Le lot reste dans la file du navigateur et repart au tick suivant ; à la fermeture de la page, il est gardé dans le `localStorage` et renvoyé au prochain chargement | Rien : la navigation ne dépend jamais de l'envoi |
| Reco injoignable pour les événements | Les événements restent `accepted` et sont retentés (1, 5, 15 min, puis 1 h). Au 5e échec, ils passent en `failed` avec `attempts` et `last_error`, **sans être supprimés**. Le back-office les liste (« Événements en échec ») et le gérant les renvoie avec « Renvoyer à la reco » (`POST /api/admin/instrumentation/retry`), avec 5 nouveaux essais | Rien |
| Reco qui refuse un événement | Statut `rejected` avec la raison donnée par la reco, visible dans la vue « Flux de données » | Rien |
| Reco injoignable pour les suggestions | Délai dépassé ou erreur : les zones de suggestions n'apparaissent pas, la recherche garde l'ordre standard | La boutique marche entièrement, sans suggestions |
| Consentement retiré pendant un envoi | Les envois en attente sont abandonnés (`consent_withdrawn`) | Plus rien n'est collecté pour cette finalité |

## 5. Indicators

Règles communes aux vues :

- Seulement les événements gardés par le site (statut `accepted` ou `sent`) : un événement refusé n'est jamais compté dans un indicateur d'usage.
- Trafic simulé exclu par défaut, partout ; la case « Inclure le trafic simulé » l'ajoute.
- Mise à jour en direct par le temps réel (`CONTRACT.md` section 7), sans recharger la page.
- Chaque graphique a un tableau équivalent (boutons « Graphique » et « Tableau »).
- Villageois sous pseudonyme seulement (`PRIVACY.md`, section 4).

### Ventes et stock (issue #31)

API `GET /api/admin/sales?period=7j|30j|12m`.

| Indicateur | Calcul | Lecture |
|---|---|---|
| Commandes, unités vendues, chiffre d'affaires | Commandes payées (`status = 'paid'`) de la période, historique de l'île et boutique en ligne ; prix d'époque de l'historique estimés au prix actuel | L'activité de la boutique sur la période |
| Courbe des ventes | Unités et commandes par jour (7 et 30 jours) ou par mois (12 mois) | Une chute soudaine signale un problème (rupture, panne) |
| Meilleures ventes | Les 10 produits les plus vendus en unités | Ce qu'il ne faut jamais laisser manquer |
| Moins bonnes ventes | Les 10 produits **en stock** les moins vendus | Ce qui encombre les rayons |
| Niveaux de stock | Produits en rupture (0), stock bas (1 à 5), suffisant | Ce qu'il faut recommander |
| Alertes et ruptures signalées à la reco | Produits à 5 ou moins ; pour une rupture : signalée et reçue par la reco, envoi en échec, signalement périmé (le produit est revenu), ou jamais signalée | Une rupture « jamais signalée » ou « en échec » sera encore suggérée par la reco : le gérant la renvoie |

Les alertes en direct (#41) apparaissent pendant que la page est ouverte : rupture, stock bas, événements en échec.

### Données d'un villageois (issue #32)

API `GET /api/admin/villagers`, puis `GET /api/admin/villagers/{pseudonyme}`. Réservé au gérant.

| Indicateur | Calcul | Lecture |
|---|---|---|
| Villageois actifs | Les 20 villageois à l'activité la plus récente (dernier événement ou dernière commande payée), avec leur nombre d'événements et de commandes | Choisir qui examiner |
| Achats | Ses commandes payées (les 20 dernières) et leur nombre | Ce que la reco connaît de ses achats |
| Événements | Ses 100 derniers événements, et le décompte de la personnalisation : envoyés, en attente, en échec | Si des événements sont en attente ou en échec, la reco a une vision incomplète de lui |
| Préférences déclarées et consentements | Régimes, allergies, rayons favoris ; état actuel et historique des deux consentements | Ce que la reco a le droit de recevoir |

### Flux de données (issue #33)

API `GET /api/admin/data-flow?status=sent|rejected|failed`. Réservé au gérant.

| Indicateur | Calcul | Lecture |
|---|---|---|
| Envoyés, rejetés, en échec | Événements par statut sur les 24 dernières heures | Beaucoup de rejets : le site et la reco ne suivent plus le même contrat ; des échecs : la reco est en panne |
| Détail | Les 30 derniers événements du statut choisi : type, villageois sous pseudonyme, raison du rejet, champs reçus, essais, dernière erreur | Un rejet « hors contrat » montre les champs en trop ou manquants |

### Recommandations et usage (issue #26)

API `GET /api/admin/usage?period=24h|7j|30j&simulated=exclude|include`. Ces indicateurs viennent d'événements statistiques : seulement les villageois qui les ont acceptés. Ce sont des tendances, pas un recensement.

Pour chacune des 5 features du contrat (`trending` : populaires et habituels, `dont_forget`, `similar` : similaires et remplacements, `for_you`, `cold_start`) :

| Indicateur | Calcul | Événement |
|---|---|---|
| Affichées | Nombre de produits suggérés vus : somme des `productIds` de chaque liste affichée | `recommendation_shown` |
| Cliquées | Fiches produit ouvertes depuis une suggestion | `recommendation_clicked` |
| Ajoutées au panier | Produits ajoutés depuis une suggestion | `recommendation_added` |
| Ignorées | Clics sur « Ignorer » | `recommendation_dismissed_stat` |
| Taux de clic, taux d'ajout | Cliquées ÷ Affichées, Ajoutées ÷ Affichées | |

Lecture : un taux d'ajout élevé veut dire que la feature sert vraiment ; beaucoup d'« Ignorées » pour peu d'ajouts veut dire qu'elle propose mal. Le `requestId` relie l'affichage, le clic, l'ajout et le rejet à la même réponse de la reco.

Fonctions de la boutique, suivies par `feature_used` (`payload.name`) :

| Fonction | Quand l'événement part |
|---|---|
| `usual_cart_reorder` | « Refaire mon panier habituel » ou « Refaire ce panier » a remis des produits dans le panier |
| `compare` | Ouverture de la comparaison depuis la barre « Comparer » de la recherche |
| `filters` | Un filtre de recherche changé (rayon, régime, allergènes, Nutri-Score, prix) |
| `display_settings` | Un réglage du panneau « Affichage » changé |
| `suggestion_count` | Le nombre de suggestions changé (panneau « Affichage ») |
| `preferences_edit` | Préférences enregistrées (premier passage ou profil) |

| Indicateur | Calcul | Lecture |
|---|---|---|
| Utilisations | Nombre d'événements sur la période | |
| Villageois | Villageois différents qui l'ont utilisée sur la période | |
| Découvertes | Villageois dont le tout premier usage tombe dans la période | Beaucoup de découvertes pour peu d'utilisations : une fonction essayée puis abandonnée |
| Jamais utilisée | Aucune utilisation sur la période | Une fonction peut-être mal placée ou inutile |

Deux blocs complètent cette vue : « Activité en direct » (`GET /api/admin/activity` : visites, villageois et événements des 15 dernières minutes) et « Santé de l'instrumentation » (`GET /api/admin/instrumentation` : les 13 types reçus, gardés et refusés ; l'acheminement vers la reco ; les 50 derniers échecs).

## 6. Decisions taken from the data

### Ne plus répéter un même produit d'une liste de suggestions à l'autre

- **Session réelle** : Sofia, le 2 décembre 2026, avec le compte `V-0001` (personnalisation acceptée), sur la page Catalogue, avec la vraie API de recommandation de Louis. Pas le simulateur.
- **Chiffre** : les trois listes personnalisées affichaient 12 suggestions, mais seulement **5 produits différents**. Les 4 suggestions de « Choisi pour vous » étaient toutes déjà proposées plus haut (dans « N'oubliez pas… » ou « Vos produits habituels »), et 3 des 4 « Vos produits habituels » répétaient « N'oubliez pas… ». Ces listes sont enregistrées par les événements `recommendation_shown` de la session (`productIds` de chaque liste).
- **Hypothèse** : un villageois qui voit le même tofu trois fois ne découvre rien, et Tortimer, qui se perd vite, lit trois fois la même chose.
- **Décision** (Sofia, PR #97) : sur le catalogue, un produit déjà proposé dans une liste n'est plus répété dans les listes du dessous ; chaque liste demande plus de suggestions qu'elle n'en affiche, pour rester pleine. `recommendation_shown` ne compte plus que les produits réellement affichés. En parallèle, Louis est prévenu que son modèle « Choisi pour vous » donne trop de poids aux habitudes.
- **Vérification** : sur les sessions suivantes, les `productIds` des listes d'une même page ne se recoupent plus (test `e2e/suggestions-doublons.spec.ts`), et on suivra dans la vue « Recommandations et usage » si le taux d'ajout de « Choisi pour vous » monte.
