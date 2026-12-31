
# Jobs Aggregator 

Un agrégateur d'offres d'emploi tech centralisant les données de plateformes partenaires (comme WeLoveDevs) pour offrir une expérience de recherche optimisée, inclusive et enrichie par notre intelligence Artificielle.

## 1. Fonctionnalités Clés

* **Ingestion de Données :** Collecte des offres sur demande via un bouton d'action dédié sur l'interface Administrateur.

* **Normalisation & Data Cleaning :** Traitement automatique des données (dates au format international ISO 8601 format anglais).

* **Analyse IA (Locale) :** Algorithme NLP local permettant de résumer les offres d'emploi volumineuses pour en extraire l'essentiel (compétences, missions, ville).

* **Sécurité Renforcée  :** Protection contre les injections SQL, hachage des mots de passe, securisation controle les force brute et gestion des accès selon les rôles (User / Admin via les fichiers dans le dossier middlewares).

* **Haute Accessibilité (WCAG 2.1 AA) :** Interface entièrement auditée et optimisée sur Lighthouse (jusqu'à 100% de score de performance et d'accessibilité).

---

## 2. Architecture & Stack Technique

* **Frontend :** HTML, CSS, JavaScript (optimisé pour la légèreté et l'accessibilité).
* **Backend :** Node.js / Express.js.
* **Base de Données :** MySQL 8 (requêtes préparées via `mysql2`).
* **Conteneurisation :** Docker & Docker Compose.
* **CI/CD :** GitHub Actions validation des commits).

---

## 3. Installation et Lancement (Local)

### Prérequis
* Docker et Docker Compose installés sur votre machine.

### Cloner le projet
```bash
git clone <https://github.com/EpitechBachelorPromo2028/B-YEP-200-REN-2-1-jobaggregator-3> sans les crochets ;)
cd </B-YEP-200-REN-2-1-jobaggregator-3$> sans les crochets aussi !! 
```



## 4. Lancer l'application avec Docker

Exécutez la commande suivante à la racine du projet pour construire et démarrer tous les services (frontend, backend, base de données) :

```
docker-compose up --build

et pour l'arreter/supprimer docker-compose stop ou docker-compose down
```

L'application sera alors accessible sur votre navigateur.

--- 
## 5. Structure de la Documentation (`/docs`)

L'intégralité de la conception, des choix d'ingénierie et des audits du projet est documentée de manière rigoureuse dans le dossier `/docs` :

- **`docs/product_discovery.md`** : Vision du produit, problématique et présentation des fonctionnalités.

- **`docs/accessibility_report.md`** : Audit d'accessibilité complet détaillant les performances de nos **6 flux utilisateurs critiques** (Homepage, Profil, Admin, Dashboard, Login, Register) avec captures d'écran des scores Lighthouse.

- **`docs/adr/` (Architecture Decision Records)** :
    
    - `01-security-choices.md` : Choix technologiques de la stack et conteneurisation.

    - `02-data-strategy.md` : Stratégie de collecte (WeLoveDevs), normalisation des données et trigger à la demande.

    -  `03-architecture-decision.md`: Implémentation du protocole de sécurité (protection des routes, chiffrement, injections.protection contre les brute forces).

    - `04-ai-choice.md` : Choix et implémentation du modèle d'IA de résumé local (contrainte de poids < 500 Mo et respect de la vie privée).