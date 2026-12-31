
# ADR 1 : Choix de la Stack Technique : 

**Contexte** :Nous devons construire une plateforme fullstack scalable, conteneurisée et capable de traiter des données externes.

**Décision** :

* **Frontend :** HTML/CSS/JS pour la simplicité et la performance.

- **Backend :** Node.js avec Express pour sa gestion asynchrone des appels API (WeLoveDevs).

- **Base de données :** MySQL 8.0 pour la gestion relationnelle (Users <-> Offers).

- **Infrastructure :** Docker Compose avec 3 services (Frontend, Backend, DB).

**Pourquoi ?**

* **Node.js :** Parfait pour le scraping et les appels API fréquents.

- **MySQL :** Nécessaire pour garantir l'intégrité des données.

**Compris** (Trade-offs) : 

* Nous avons envisagé **SQLite** pour la simplicité, mais nous l'avons rejeté car MySQL est plus robuste pour une mise en production réelle et permet une meilleure séparation des services Docker. Et aussi parce que nous avons déjà utilisé MySQL sur les projets précédents.

- Nous avons choisi de ne pas utiliser de **NoSQL (MongoDB)** car nos données sont fortement structurées.
