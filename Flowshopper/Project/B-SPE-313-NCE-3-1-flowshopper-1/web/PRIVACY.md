# Flowshopper | Données personnelles

Ce que la boutique sait des villageois, pourquoi, combien de temps, qui le voit, et comment ils le consultent ou l'effacent. Issues #21 (consentements), #29 (consultation et effacement) et #32 (pseudonymisation et rôles du back-office). La même information est affichée sur `/confidentialite`.

- **Responsable** : l'équipe projet Flowshopper (Epitech Nice, B-SPE-313), pour la boutique de l'équipe de Nook. Contact : via le dépôt du projet.
- **Périmètre** : la boutique web (`web/`), le système de recommandation (`reco/`), le paiement Stripe en mode test.
- **Principe** : on n'utilise que ce que le villageois déclare ou fait sur le site, jamais rien de deviné (ni santé, ni handicap, ni situation personnelle). Projet d'école : aucune vraie donnée de paiement, des villageois fictifs.

## 1. Data register

| Donnée | Finalité | Base légale (RGPD, art. 6) | Où | Durée | Qui y accède |
|---|---|---|---|---|---|
| Compte : identifiant `V-xxxx`, prénom (facultatif), date de création | Savoir à qui sont le panier, les préférences et les données | Exécution du contrat (6.1.b) : pas de commande sans compte | Table `villager` | Tant que le compte existe | Le villageois ; le gérant sous pseudonyme (section 4) |
| Préférences déclarées : régimes, allergies, rayons favoris | Filtrer les produits dangereux et personnaliser les suggestions | Exécution du contrat (6.1.b) : ne pas proposer un produit dangereux, adapter la boutique ; envoyées à la reco seulement avec le consentement personnalisation | Table `villager` | Tant que le compte existe | Le villageois ; le gérant sous pseudonyme ; la reco (section 6) |
| Réglages d'affichage, nombre de suggestions | Adapter l'affichage | Exécution du contrat (6.1.b) | Table `villager` (ou navigateur pour un visiteur) | Tant que le compte existe | Le villageois |
| Session : empreinte SHA-256 du jeton (cookie `fs_session`, HttpOnly) | Rester connecté | Exécution du contrat (6.1.b) | Table `session` | 30 jours, ou jusqu'à la déconnexion ; supprimée chaque jour une fois expirée | Le serveur seulement |
| Consentements : chaque choix, sa date, la version du texte affiché | Prouver le consentement | Obligation légale (6.1.c) : prouver le consentement | Table `consent` | Tant que le compte existe | Le villageois ; le gérant sous pseudonyme |
| Panier : produits, quantités, origine de l'ajout | Préparer la commande | Exécution du contrat (6.1.b) | Table `cart_item` | Tant que le compte existe | Le villageois |
| Commandes : produits, prix payés, date, statut (jamais la carte) | Vendre, compter, « Refaire mon panier habituel » | Exécution du contrat (6.1.b), puis obligation légale de conserver les pièces comptables (6.1.c) | Tables `customer_order`, `order_item` | 10 ans (comptabilité), détachées du profil après un effacement | Le villageois ; le gérant (ventes agrégées, achats sous pseudonyme) ; Stripe (lignes de la commande, section 6) |
| Événements de personnalisation : produits vus, ajoutés, achetés | Nourrir le système de recommandation | Consentement « Personnaliser mes suggestions » (6.1.a) | Table `event` | Jusqu'à l'effacement du compte (voir la section 8) ; plus rien n'est collecté ni envoyé après un retrait | Le villageois ; le gérant sous pseudonyme ; la reco |
| Événements statistiques : pages vues, suggestions utilisées | Statistiques d'usage de la boutique | Consentement « Mesurer l'usage du site » (6.1.a) | Table `event` | 13 mois au plus, supprimés chaque jour par le serveur | Le villageois ; l'équipe de Nook, seulement en chiffres agrégés |
| Choix d'un visiteur non connecté | Ne pas reposer la question à chaque page | Obligation légale (6.1.c) : respecter son choix | Cookie `fs_consent` | 6 mois, puis la question est reposée | Le navigateur seulement |

Un visiteur non connecté ne laisse que son choix pour les statistiques et, s'il accepte, des événements statistiques sans identifiant.

## 2. Minimization

| Donnée non collectée | Pourquoi |
|---|---|
| Nom complet, e-mail, téléphone, mot de passe du villageois | La connexion par identifiant suffit à savoir à qui est le panier ; la solidité de la connexion n'est pas un objectif du projet (`ARCHITECTURE.md`) |
| Adresse postale | La boutique ne livre pas |
| Données de carte bancaire | Saisies uniquement sur la page de Stripe ; le site ne les voit jamais |
| Âge, sexe, situation familiale | Inutiles pour suggérer des courses |
| Handicap, état de santé | Jamais demandés ni déduits : acheter du pain sans gluten ne fait pas de quelqu'un un cœliaque. Les réglages d'affichage disent ce que le villageois veut voir, pas pourquoi |
| Adresse IP, navigateur, appareil | Pas stockés : les statistiques n'en ont pas besoin |
| Budget de courses | Gardé seulement dans le navigateur du villageois (`localStorage`), jamais envoyé au site : la jauge et les remplacements moins chers se calculent sur place |
| Identifiant de villageois dans les statistiques d'un visiteur | Un visiteur reste anonyme ; seul un numéro de session tiré au hasard regroupe ses pages vues |

## 3. Consents

- **Deux choix séparés** : « Personnaliser mes suggestions » et « Mesurer l'usage du site », acceptés ou refusés indépendamment, rien n'est pré-coché.
- **Quand ils sont demandés** : à l'inscription, puis modifiables à tout moment dans le profil et sur `/confidentialite`. Un visiteur voit un bandeau pour les statistiques, avec « Accepter » et « Refuser » au même niveau ; un visiteur n'a jamais de personnalisation.
- **Stockage** : chaque choix est une ligne de la table `consent` (villageois, finalité, oui ou non, version du texte, date) ; l'historique est gardé et visible dans « Mes données ». Pour un visiteur : le cookie `fs_consent`, 6 mois.
- **Rien avant le consentement** : le navigateur ne met même pas en file un événement non consenti, et le serveur revérifie chaque événement (`consent_missing`).
- **Retrait à tout moment, effet immédiat** :
  - statistiques : la page suivante n'envoie plus rien ;
  - personnalisation : les envois en attente vers la reco sont abandonnés (`consent_withdrawn`), la reco reçoit `DELETE /villagers/{id}/profile`, et les suggestions redeviennent non personnalisées.
- **En cas de refus** : la boutique marche entièrement. Sans personnalisation, le villageois voit les produits populaires de l'île, filtrés par les allergies qu'il a déclarées ; sans statistiques, rien de son usage n'est mesuré.
- **Ce qui ne dépend pas du consentement** : le compte, la session, le panier, la commande et le paiement (exécution du contrat, 6.1.b), la conservation des commandes (obligation comptable, 6.1.c), et le filtrage des produits contenant une allergie déclarée (exécution du contrat : ne pas proposer un produit dangereux). Le détail par donnée est dans le registre (section 1).

## 4. Pseudonymization and roles

**Pseudonymes.** Dans le back-office, un villageois n'apparaît jamais sous son identifiant `V-xxxx`, son nom ou un numéro de commande : seulement sous un pseudonyme `P-` suivi de 10 caractères (`server/src/privacy/pseudonym.ts`).

- Calcul : HMAC-SHA256 de l'identifiant avec une clé secrète (`PSEUDONYM_SECRET`, une valeur par environnement). Le même villageois garde le même pseudonyme, ce qui permet de suivre son parcours sans savoir qui il est.
- La clé ne quitte jamais le serveur : sans elle, impossible de remonter du pseudonyme à l'identifiant. Seul le serveur fait ce chemin, pour afficher la vue d'un villageois.
- Ce n'est pas une anonymisation : avec la clé et la base, on peut ré-identifier. Les données restent donc des données personnelles.
- Les canaux temps réel du back-office ne portent aucun identifiant de villageois (CONTRACT.md, section 7).

**Rôles.** Deux rôles dans l'équipe de Nook (connexion `/admin/connexion`) :

| Vue ou action | Gérant (`nook`) | Analyste (`isabelle`) |
|---|---|---|
| Ventes et stock, alertes de stock (#31, #41) | Oui | Oui |
| Recommandations et usage, santé de l'instrumentation, activité (#26, #27, #30) | Oui | Oui, sans le direct |
| Corriger un stock, renvoyer des événements ou des ruptures à la reco | Oui | Non |
| Flux de données vers la reco : événements envoyés, rejetés, échoués (#33) | Oui | Non |
| Ce que la reco reçoit sur un villageois : achats, événements, préférences, consentements (#32) | Oui, sous pseudonyme | Non |
| Identifiant, nom ou commandes nominatives d'un villageois | Non | Non |

- Pourquoi l'analyste ne voit pas le détail d'un villageois : il travaille sur des chiffres agrégés, le détail ne lui sert pas (minimisation, RGPD article 5). Le gérant en a besoin pour vérifier ce qui part vers la reco.
- Les droits sont vérifiés par le serveur sur chaque route (`requireStaff('manager')`, réponse `403`) et sur chaque canal temps réel, pas seulement par l'interface. L'interface cache en plus les liens et les sections : un rôle sans droit qui tape l'adresse voit « Accès réservé ».
- Testé : `server/test/backoffice-privacy.test.ts` (refus de l'analyste, d'un villageois et d'un visiteur ; aucun identifiant `V-xxxx` dans les réponses) et `e2e/backoffice-vues.spec.ts` (l'analyste ne voit ni lien, ni page, ni flux de données).

## 5. Villagers' rights

Depuis la page **« Mes données »** (`/mes-donnees`, lien dans le pied de page) :

- **Accès** : profil, préférences, consentements et leur historique, panier, nombre de commandes, événements (les 200 plus récents affichés, tous dans le fichier).
- **Portabilité** : « Télécharger mes données » donne un fichier JSON (`GET /api/me/data?download=1`).
- **Rectification** : préférences et consentements modifiables à tout moment (profil).
- **Effacement** (`DELETE /api/me/data`, avec une confirmation explicite) :
  1. Avant : une étape de confirmation dit ce qui sera effacé et ce qui sera gardé ; rien ne part tant que « J'ai compris » n'est pas coché.
  2. Côté site, tout de suite et dans une seule transaction : profil, préférences, consentements, panier, sessions, événements, suggestions ignorées. Les commandes restent, sans lien avec le profil. Les onglets ouverts sont déconnectés.
  3. Côté reco : `DELETE /villagers/{id}` (contrat, section 6). Un `404` compte comme un succès. Si la reco ne répond pas, la demande est renvoyée (1, 5, 15 min, puis toutes les heures) jusqu'à confirmation, et reste visible dans le back-office (« Effacements en attente côté reco »).
  4. Après : une page confirme l'effacement côté boutique, et dit si la reco a déjà confirmé ou si la demande est en cours.
- **Retrait du consentement** : section 3.

Tests : `server/test/myData.test.ts` (« après effacement, les événements ont disparu des deux côtés »), `e2e/mes-donnees.spec.ts`, `server/test/consents.test.ts`, `e2e/consentements.spec.ts`.

## 6. Data shared with third parties

| Destinataire | Ce qu'il reçoit | Quand | Pourquoi |
|---|---|---|---|
| Système de recommandation (équipe IA) | Événements de personnalisation, profil déclaré (`PUT /villagers/{id}`) | Seulement avec le consentement personnalisation | Calculer les suggestions personnalisées |
| Système de recommandation, sans identifiant | Allergies et régimes déclarés dans chaque demande de suggestions | À chaque demande, sans qu'il les stocke | Filtrer les suggestions non personnalisées et le cold start |
| Système de recommandation | Ruptures de stock (`PUT /products/{id}/availability`) | À chaque rupture | Ne pas suggérer un produit indisponible ; ne concerne aucun villageois |
| Stripe (sous-traitant) | Produits, quantités et prix d'une commande, et son identifiant `O-S-…` ; aucune donnée personnelle | Au paiement | Encaisser le paiement : le villageois saisit sa carte chez Stripe |
| Équipe de Nook (back-office) | Ventes, stock, flux de données ; villageois sous pseudonyme (section 4) ; aucun identifiant de villageois dans le temps réel | En continu | Faire tourner la boutique |

Les statistiques ne quittent jamais la base du site.

## 7. GDPR compliance

| Principe (art. 5) | Comment la boutique le respecte |
|---|---|
| Licéité, loyauté, transparence | Une base légale par donnée (section 1) ; deux consentements séparés, sans case pré-cochée, aussi faciles à refuser qu'à accepter (section 3) ; chaque suggestion dit pourquoi elle est proposée ; cette page est aussi affichée sur `/confidentialite` |
| Limitation des finalités | Les événements de personnalisation ne servent qu'aux suggestions, les statistiques qu'au back-office ; les statistiques ne quittent jamais la base du site, et la reco ne reçoit que ce qui est consenti (section 6) |
| Minimisation | Ni e-mail, ni adresse, ni carte, ni âge, ni IP, rien de deviné sur la santé (section 2) ; l'analyste ne voit que des chiffres agrégés (section 4) |
| Exactitude | Le villageois corrige ses préférences et ses consentements à tout moment (section 5) |
| Limitation de la conservation | Une durée par donnée (section 1) ; statistiques de plus de 13 mois et sessions expirées supprimées chaque jour par le serveur (`server/src/privacy/retention.ts`) ; commandes détachées du profil après un effacement |
| Intégrité et confidentialité | Sessions : jeton aléatoire, seule son empreinte SHA-256 est en base, cookie HttpOnly, SameSite=Lax, Secure en production ; chaque route ne montre que les données du villageois connecté (une ressource d'un autre villageois répond `404`) ; le temps réel vérifie l'origine de la page ; webhook Stripe vérifié par signature, clés de test jamais commitées ; mot de passe du back-office comparé en temps constant ; pseudonymes et rôles dans le back-office (section 4) |
| Droits des personnes | Accès, portabilité, rectification, effacement des deux côtés et retrait du consentement depuis « Mes données » (section 5) |

## 8. Known limits

Ce qu'une vraie boutique devrait encore ajouter :

- **Événements de personnalisation après un retrait** : plus rien n'est collecté ni envoyé, mais ceux déjà reçus restent dans la base du site jusqu'à l'effacement du compte. Une vraie boutique les supprimerait au retrait.
- **Connexion** : un identifiant suffit pour se connecter, sans mot de passe ni second facteur, et il n'y a pas de quota sur la création de comptes (`ARCHITECTURE.md`). Quiconque connaît un identifiant voit les données de ce villageois.
- **Pseudonymisation, pas anonymisation** : avec la clé `PSEUDONYM_SECRET` et la base, on peut ré-identifier un villageois.
- **Stripe** : une vraie boutique signerait un accord de sous-traitance (art. 28) et documenterait le transfert hors de l'Union européenne.
- **Organisation** : pas de délégué à la protection des données, pas de registre des traitements tenu à jour hors de ce document, pas de procédure en cas de fuite de données (notification sous 72 h, art. 33).
- **Chiffrement** : la base n'est pas chiffrée au repos, et le site tourne en HTTP en local.
