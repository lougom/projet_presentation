# Flowshopper | Journal des décisions

Une entrée par décision, la plus récente en premier.

---

## 06/12/2026 · Tri de /reco/buy-again : probabilité de rachat, pas date du dernier achat

### Contexte
Le contrat de la reco (`reco/flowshopper_IA/CONTRAT.md`, v0.6) décrivait `/reco/buy-again` comme les produits classés par date du dernier achat. Le code renvoie les produits triés par probabilité de rachat, décroissante (`src/api/api.py`, `src/models/buy_again.py`). Le sujet demande une classification binaire pour cette feature. Le contrat d'interface (section 5) ne fixe que « la meilleure suggestion d'abord », ce qui correspond au code.

### Positions
- IA : le modèle gardé (gradient boosting) trie par probabilité. Sur le jeu de test, sa PR-AUC est de 0,840, contre 0,713 pour la baseline de fréquence (`RESULTATS_MODELES.md`).
- Web : pas encore consultée. Le contrat d'interface ne demande que la meilleure suggestion d'abord.

### Décision
Proposition, pas encore validée : garder le tri par probabilité et corriger le contrat de la reco (v0.7). Le tri par date du dernier achat n'a pas été mesuré et n'est pas une approche comparée.

Décidé par : à valider par Louis et l'équipe Web.

### Impact
- IA : aucun changement de code. `reco/flowshopper_IA/CONTRAT.md` passe en v0.7, avec un exemple qui affiche les vrais scores et les vraies raisons.
- Web : aucun changement de format. Le site doit utiliser l'ordre de la liste, sans supposer un tri par date.
- Planning : aucun.

### Changement de contrat
Contrat de la reco : v0.6 → v0.7 (section `GET /reco/buy-again`). Contrat d'interface : aucun changement.

---

## 01/12/2026 · Le site suit le format de l'API de Louis

### Contexte
La première version de l'API reco de Louis (`reco/flowshopper_IA`, routes `/reco/popular` et `/reco/usual`) ne suit pas le format provisoire du mock (entrée du 27/11/2026) : réponse en liste, champs en snake_case, pas de `requestId`. La section 5 du contrat est toujours vide.

### Positions
- Web : le mock n'a servi qu'à avancer ; c'est la version de Louis qui fait foi.

### Décision
- Le site envoie ses paramètres en snake_case (`villager_id`, `product_id`, `favorite_categories`…) et lit la liste de Louis (`[{ product_id, score, reason }]`). Il lit aussi toujours l'enveloppe du mock.
- Sans `requestId` dans la réponse, le site en crée un par liste : il relie l'affichage, le clic, l'ajout et le rejet dans les événements (section 4).
- « N'oubliez pas… » appelle `/reco/buy-again`, le nom de Louis. Le mock répond au même format, et accepte encore son ancienne écriture.

Décidé par : Sofia.

### Impact
- Web : rien à changer de plus quand Louis ajoute ses routes (`buy-again`, `similar`, `for-you`, `cold-start`), tant qu'elles gardent ce format.
- IA : la section 5 est écrite à partir de son `CONTRAT.md` et de son code, avec son accord, à relire par lui. Restent à faire côté reco : `cold-start`, `search-reorder`, `PUT /villagers/{id}` (section 6), les ruptures de stock et le format de `POST /events`.

### Changement de contrat
v0.4 : section 5 (Recommendation API) écrite ; le corps de `POST /reco/search-reorder` passe en snake_case (`villager_id`, `product_ids`), schémas mis à jour.

---

## 27/11/2026 · Suggestions : raison, « Ignorer » et reco absente

### Contexte
Tortimer veut savoir pourquoi un produit lui est proposé et pouvoir l'écarter facilement ; la boutique doit continuer si la reco est absente ou lente (issue #14).

### Positions
- Web : le navigateur ne parle jamais à la reco directement ; le serveur du site l'appelle, ajoute les produits de notre base et applique les consentements.
- Contraintes : un produit ignoré ne doit pas revenir au rechargement, même si la reco le propose encore ; une reco lente ne doit pas retarder la page.

### Décision
- `GET /api/recommendations` appelle la reco avec un délai maximum de 1,5 s (`RECO_TIMEOUT_MS`). Absente, lente ou réponse mal formée : `503 reco_unavailable`, et la zone de suggestions ne s'affiche pas.
- Une suggestion sans raison est retirée : chaque carte affiche « Pourquoi ? » et sa raison, lue par le lecteur d'écran avec le nom du produit.
- « Ignorer » est gardé par le site (table `suggestion_dismissal`, migration 004) pour ce villageois et cette feature, en plus de l'événement `recommendation_dismissed` envoyé à la reco. Effacer un villageois efface ses rejets.
- `recommendation_shown` : la moitié de la zone visible pendant 1 s, ou la moitié de l'écran quand la zone est plus haute que l'écran (téléphone).

Décidé par : Sofia.

### Impact
- Web : carte de suggestion commune, zone de suggestions sur l'accueil du catalogue, tests E2E avec le mock en mode normal et « down ».
- IA : aucun changement demandé. La reco reçoit `recommendation_dismissed` comme prévu ; le site filtre aussi de son côté.

### Changement de contrat
Aucun : routes du site documentées dans docs/api-conventions.md.

---

## 27/11/2026 · Noms et recherche en français

### Contexte
Le catalogue fourni est en anglais : un villageois qui tape « pain » ou « lait » ne trouvait rien de pertinent (issue #63).

### Positions
- Web : traduire les noms sans toucher au CSV fourni, et chercher en français comme en anglais.
- Contraintes : la traduction doit être relue, rejouable à chaque import, et ne rien changer pour la reco (les identifiants et le CSV restent les mêmes).

### Décision
- Table de traduction relue à la main, `web/server/db/translations/products-fr.json` : pour chacun des 390 noms (sans marque ni contenance), le nom français et des mots-clés (« pain » pour la baguette).
- Trois colonnes ajoutées à `product` (migration 003) : `name_fr`, `search_name` et `search_text`, ces deux dernières en minuscules sans accents ni ligatures. Le seed les remplit à chaque lancement, même sur une base déjà remplie.
- `GET /api/products` renvoie `nameFr` à côté de `name` ; `?q=` cherche dans les deux langues, les mots-clés, la marque et la description, sans tenir compte des accents.
- Le site affiche le nom français partout ; le nom d'origine reste en petit sur la fiche produit.

Décidé par : Sofia, Sarra.

### Impact
- Web : seed, route des produits, affichage des noms, tests mis à jour.
- IA : aucun. Les identifiants et le CSV ne changent pas ; `nameFr` est en plus.

### Changement de contrat
Aucun : `nameFr` est un champ en plus dans l'API du site (docs/api-conventions.md).

---

## 27/11/2026 · Format provisoire de l'API reco, porté par le mock

### Contexte
Le mock de l'API reco (#4) doit suivre la section 5 du contrat, encore vide. Pour ne pas bloquer le site, le mock est construit d'abord et propose un format ; Louis l'ajustera en écrivant la section 5.

### Positions
- Web : partir du `CONTRAT.md` du repo de Louis (`/reco/popular`, `/reco/usual`, `product_id`, `score`, `reason`), en reprenant les conventions déjà dans le contrat commun : identifiants `FS-xxxx` et `V-xxxx`, champs en camelCase comme les sections 4 et 6, `requestId` pour relier les événements, noms de features de la section 4.
- IA : la section 5 reste à Louis ; il peut changer les routes ou les noms, le mock suivra.

### Décision
- Réponse : `{ requestId, feature, items: [{ productId, score (0 à 1), reason }] }`, erreurs au format commun `{ error: { code, message, details } }`.
- Une route par feature (`/reco/popular`, `/reco/usual`, `/reco/dont-forget`, `/reco/similar`, `/reco/for-you`, `/reco/cold-start`, `POST /reco/search-reorder`), détaillées dans `web/mock-reco/README.md`.
- Schémas JSON dans `contract/schemas/`, et un test qui valide le mock comme la vraie API.

Décidé par : Sofia, en attente de la relecture de Louis.

### Impact
- Web : le site peut brancher les suggestions sur le mock avec `RECO_API_URL`.
- IA : la section 5 et l'API FastAPI s'alignent sur ce format, ou le changent avec une nouvelle entrée ici.

### Changement de contrat
Section 8 complétée (lancement du mock, format provisoire, schémas). La section 5 reste à écrire par Louis.

---

## 26/11/2026 · Formes « île » sur la direction visuelle

### Contexte
La direction « Marché du village » avait les bonnes couleurs mais restait proche d'un e-commerce classique. Sofia voulait une ambiance plus proche des sites de la communauté Animal Crossing (acpatterns.com, acislove.com).

### Positions
- Web : garder la palette et les polices du 23/11, et reprendre les formes de ces sites plutôt que leurs couleurs pastel, trop claires pour le texte.
- Contraintes communes : contrastes AA, aucun élément de Nintendo (logos, personnages, icônes, polices du jeu), pictos dessinés par l'équipe.

### Décision
- Fond crème à motif dessiné au trait, en-tête et pied de page au bord en vague, ombres plates couleur sable.
- Titres de page en ruban terracotta, compteurs en pastille.
- Rayons en bulles rondes légèrement penchées, cartes très arrondies avec image à pois teintée par rayon, boutons pastille avec ombre.
- Texte toujours foncé ; les teintes pastel servent seulement aux fonds et aux décorations.

Décidé par : Sofia.

### Impact
- Web : tokens et composants dans `web/client/src/`, maquette « Catalogue · style île » sur le canvas des maquettes. Le catalogue filtre par rayon (`?rayon=Bakery`).
- IA : aucun.

### Changement de contrat
Aucun.

---

## 25/11/2026 · Champ allergènes vide dans le catalogue

### Contexte
Dans `flowshopper_catalog.csv`, 603 produits sur 896 ont un champ `allergens` vide, dont 286 produits alimentaires. Aucun produit n'indique explicitement « aucun allergène » : un champ vide est donc ambigu. Le sujet impose qu'« un champ allergène inconnu n'est jamais considéré comme sûr ». Il faut savoir si un champ vide veut dire « aucun allergène » ou « allergènes inconnus » avant d'écrire le schéma de la base et le filtre des recommandations.

### Positions
- Web (Sarra, Sofia) : traiter un champ vide comme **inconnu** tant qu'on n'a pas de preuve contraire. La base stocke `allergens = NULL` pour ces produits (proposition de Sofia : une seule colonne, `NULL` = inconnu, `{}` = aucun allergène). Le site affiche « Allergènes non renseignés » et ne propose jamais ces produits à un villageois qui a déclaré au moins un allergène. Sofia demande de noter la limite que ça crée (voir Impact).
- IA : 

### Décision
Vide = inconnu, pour les recommandations comme pour l'affichage. La limite est assumée et sera discutée avec Louis pour le contrat.

Décidé par : Sarra, Sofia. À valider par Louis.

### Impact
- Web : colonne `product.allergens` (`text[]`, nullable), renvoyée telle quelle par l'API (`allergens: null`). Badge « Allergènes non renseignés » sur la fiche produit, « Replace with... » proposé aussi pour ces produits.
- IA : le filtre allergènes exclut les produits dont `allergens` est `null` pour tout villageois ayant déclaré un allergène.
- **Limite** : un villageois qui a déclaré une allergie ne se verra jamais proposer
  - aucun fruit ni légume : 102 sur 102 ont un champ vide ;
  - la plupart des produits étiquetés « sans gluten » : 286 des 447 produits alimentaires `gluten_free` ont un champ vide ;
  - au total, 55 % des produits achetés dans l'historique (233 496 lignes de commande sur 421 220).
- Piste à discuter avec Louis : se servir des labels quand ils prouvent l'absence d'un allergène (un produit `gluten_free` peut être proposé à un villageois allergique au gluten, mais pas à un villageois allergique au lait).

### Changement de contrat
La règle est déjà dans la section 3 (règles communes) depuis la v0.2. À ajouter en v0.3 : le format du champ `allergens` des produits (`null` = inconnu) dans la section 6.

---

## 25/11/2026 · Stack web

### Contexte
Issue #1 : le site, le back-office, le simulateur et le mock de l'API reco doivent partager une stack choisie dès S1. Sofia a déjà codé les composants des maquettes en React, TypeScript et Tailwind.

### Positions
- Web : un seul langage du front au back, une base relationnelle (les données sont des commandes, des produits et des villageois, très liés entre eux), et un lancement en une commande avec Docker.
  - Sarra proposait JavaScript, pour aller plus vite.
  - Sofia préfère TypeScript, ses composants étant déjà en TS : les types aident à respecter les formats du contrat avec Louis. Elle demande aussi d'ajouter Tailwind.
- IA : 

### Décision

| Partie | Choix | Alternatives écartées |
|---|---|---|
| Front (boutique + back-office) | React 19 + Vite + Tailwind CSS, une seule application, back-office sous `/admin` protégé par rôle. Polices Fredoka et Nunito installées avec `@fontsource` (voir l'entrée du 23/11/2026) | Next.js : rendu serveur inutile ici, et WebSockets et webhooks Stripe plus pénibles à brancher. Deux applications séparées : composants partagés plus compliqués. CSS écrit à la main : plus long pour respecter partout les tailles et contrastes des maquettes. |
| Back | Node.js 24 + Express 5, WebSockets avec `ws` | Fastify : équivalent, mais Express est déjà connu de l'équipe (bootstrap W1). Socket.IO : protocole propriétaire, `ws` suffit avec une reconnexion faite à la main. |
| Base de données | PostgreSQL 16, SQL écrit à la main, client `pg`, migrations `.sql` numérotées | SQLite : plus simple, mais écritures concurrentes limitées (simulateur + webhooks + events en même temps). ORM (Prisma) : une dépendance de plus et du SQL moins visible pour la doc. |
| Tests | Vitest (unitaires + couverture), Supertest (API), Playwright (e2e, desktop + mobile), axe-core | Jest : plus lent et configuration ESM pénible. Cypress : moins bon en multi-navigateurs. |
| Lancement | `docker compose up` à la racine : base + web (+ reco ajouté par Louis) | Lancement manuel : contraire au sujet (« sans modifier le code »). |
| Langage | TypeScript partout. Côté serveur, Node exécute directement les `.ts` (pas d'étape de build) et `tsc` vérifie les types dans la CI | JavaScript : plus rapide à écrire, mais aucune vérification des formats échangés avec le front et la reco. |

Décidé par : Sarra et Sofia. À valider par Louis en review.

### Impact
- Web : structure `web/server` (API + WebSocket + webhooks) et `web/client` (React), workspaces npm. Les composants de Sofia remplacent le squelette de `web/client`.
- IA : l'API reco est appelée en HTTP par `web/server`, peu importe la stack de `reco/`. Louis ajoute son service dans `docker-compose.yml`.
- Planning : le squelette lançable via `docker compose up` débloque #5 (CI), #6 (connexion) et #7 (events).

### Changement de contrat
Aucun.

---

## 23/11/2026 · Direction visuelle « Marché du village »

### Contexte
Les maquettes devaient être validées avant de coder les composants de l'issue #1. La première version, verte, faisait trop « boutique bio » et ne se distinguait pas d'un site e-commerce classique.

### Positions
- Web : trois directions comparées (Lagon, Marché du village, Soleil levant), toutes inspirées d'une ambiance de village insulaire, sans reprendre aucun élément visuel d'un jeu existant.
- Contraintes communes : contrastes AA, boutons de 48 px minimum, avertissements toujours accompagnés d'une icône et d'un mot.

### Décision
- Direction « Marché du village » : terracotta `#A8452A`, crème `#FBF4E6`, cacao `#33241A`, Fredoka pour les titres, Nunito pour le texte.
- Deux niveaux d'avertissement distincts du terracotta : moutarde (attention) et framboise (bloquant).
- Polices hébergées dans le projet, sans Google Fonts.

Décidé par : Sofia.

### Impact
- Web : maquettes dans `docs/maquettes/` et sur Figma, tokens et composants dans `web/client/src/`.
- IA : aucun.

### Changement de contrat
Aucun.

---

## 17/11/2026 · Répartition du travail

### Contexte
Le sujet prévoit deux personnes côté IA et deux côté web. L'équipe compte Sofia et Sarra (web) et Louis (IA). Il fallait répartir le travail dès le lancement.

### Positions
- Web : chacune fait le front et le back de ses fonctionnalités, plutôt qu'un découpage front / back.
- IA : Louis prend en charge toute la partie IA (les 5 features, leurs comparaisons et l'API).

### Décision
- Le travail web est découpé par fonctionnalité, une responsable par issue, l'autre en relecture.
- Les issues à la frontière web / IA sont partagées avec Louis.
- L'équipe web n'intervient sur la partie IA qu'à la demande de Louis.

Décidé par : Sofia, Sarra, Louis.

### Impact
- 4 sprints (S1 à S4), environ 41 points par personne côté web.
- IA : Louis signale au plus tôt ce qui le bloque, pour que l'aide arrive à temps.

### Changement de contrat
Aucun.
