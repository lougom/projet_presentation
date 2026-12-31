
# ADR 3 : Choix et Implémentation de la Sécurité 


### 1. Pourquoi (Context)

Le projet manipule des données utilisateurs (emails, mots de passe) et des accès privilégiés (Admin). Le sujet impose une protection contre les injections, le brute-force et une gestion stricte des rôles.

### 2. Comment (Implementation)

- **Gestion des Rôles :** Utilisation des middlewares `auth.js` et `auth_admin.js` pour protéger les routes. Un utilisateur avec le rôle `user` ne peut pas accéder aux fonctions de bannissement ou d'import de données.

- **Protection contre les Injections SQL :** Utilisation systématique de **requêtes préparées** avec la bibliothèque `mysql2`.

- **Sécurisation des Mots de Passe :** Les mots de passe ne sont jamais stockés en clair. Ils sont hachés avant insertion en base de données.

- **Brute-force Mitigation :** Implémentation du middleware `AuthLimit.js`pour limiter le nombre de tentatives de connexion infructueuses.


### 3. Compromis (Trade-offs)

- **Choix :** Nous avons choisi de centraliser la validation dans un middleware plutôt que dans chaque route.

- **Avantage :** Cela rend le code plus maintenable et garantit qu'aucune route n'est oubliée lors d'une mise à jour de sécurité.

