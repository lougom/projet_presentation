# HelpHub Projet Web YOWL :

**Analyse utilisateur au MVP**

## 1. Présentation du projet :

HelpHub est une petite application web pensée pour faciliter l’entraide locale. L’idée est simple : permettre à des personnes proches géographiquement de se rendre service facilement (petits dépannages, aide du quotidien, etc.).

Le projet se déroule en deux grandes étapes :

1. **Product Design** : recherche, analyse, personas, parcours utilisateur, wireframes, prototype, tests.

2. **MVP** : développement d’une version minimale permettant de montrer le flux principal.


Ce dépôt regroupe l’ensemble du travail de conception ainsi que le code du MVP.

## 2. Structure du dépôt :

Code

```
.
|-- README.md
|-- docs/
|   |-- 01_research/
|   |-- 02_personas/
|   |-- 03_user_journey/
|   |-- 04_wireframes/
|   |-- 05_mockups/
|   |-- 06_prototype/
|   |-- 07_feedback/
|   |-- 08_prioritization/
|   |-- 09_pitch/
|
|-- mvp/
    |-- <code du MVP> (plusieurs dossiers backend et frontend, database..)
```

Chaque dossier dans `/docs/` contient un petit README qui explique ce qu’on y trouve.

## 3. Installation et lancement :

### 3.1 Backend :

Code

```
cd mvp/backend
npm install
npm start
```

Le serveur tourne ensuite sur `http://localhost:3000`.

### 3.2 Frontend :

Il suffit d’ouvrir :

Code

```
mvp/frontend/index.html
```

dans un navigateur.

## 4. Déploiement :

Le frontend peut être hébergé sur n’importe quel service statique (Netlify, Vercel, GitHub Pages). Le backend peut être déployé sur un service Node (Railway, Render, etc.).

Une fois les deux déployés, il suffit de mettre à jour les URLs du frontend pour pointer vers l’API en ligne.

## 5. Choix techniques :

### 5.1 Frontend :

- HTML / CSS / JavaScript Choix simple et adapté à un MVP. Pas de framework pour garder un code léger et facile à comprendre.


### 5.2 Backend :

- Node.js + Express Rapide à mettre en place, parfait pour une API simple.


### 5.3 Base de données

- MySQL Suffisant pour gérer les utilisateurs et les données du MVP.


## 6. Prototype :

Le lien vers le prototype (Figma) est disponible dans :

Code

```
/docs/06_prototype/
```

## 7. Contenu du dossier /docs :

- **01_research** : benchmark, interviews, problématique, objectifs

- **02_personas** : personas basés sur la recherche

- **03_user_journey** : scénario d’usage principal

- **04_wireframes** : wireframes basse fidélité

- **05_mockups** : mockups haute fidélité + justification

- **06_prototype** : prototype cliquable

- **07_feedback** : retours de tests

- **08_prioritization** : priorisation + définition du MVP

- **09_pitch** : pitch deck PDF pour la soutenance


## 8. MVP Ce qui est inclus :

- Inscription

- Connexion

- Complétion du profil

- Choix de la distance maximale

- Géolocalisation

- Interface simple et fonctionnelle


Le but est de montrer le parcours principal, pas de faire toutes les fonctionnalités imaginées.

## 9. Tag de release :

La version livrée du MVP est taguée :

Code

```
v1.0-mvp
```



Tarek Leo, Louis