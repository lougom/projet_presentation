  
## Admin Registration

## 1. Objectif du challenge

**Objectif :**  
S’inscrire en tant qu’utilisateur **avec des privilèges administrateur**, en exploitant une **faille de contrôle d’accès** lors du processus d’inscription côté serveur.

## 2. Raisonnement et démarche

### 2.1 Observation initiale

Au début, je me suis simplement **créé un compte utilisateur classique** via le formulaire d’inscription de l’application.

![[Pasted image 20251217100734.png]]

Pendant cette étape, **aucune option visible** ne permet de choisir un rôle (admin ou utilisateur), ce qui laisse penser que les privilèges sont attribués **automatiquement côté serveur**.

---

### 2.2 Interception et analyse des requêtes

J’ai ensuite activé **Burp Suite** afin d’intercepter la requête envoyée lors de l’inscription.

![[Pasted image 20251217100913.png]]

La requête envoyée vers l’API est une requête : POST /api/Users/


Le corps de la requête contient uniquement :
- l’adresse e-mail
- le mot de passe
- la question de sécurité
- la réponse à la question de sécurité

Aucun champ concernant un **rôle utilisateur** ou des **privilèges administrateur** n’est visible dans la requête envoyée par le client.

Cela signifie que les privilèges utilisateur sont **gérés uniquement côté serveur** et ne sont **pas contrôlés par les données envoyées par le client** lors de l’inscription.

---
### 2.3 Analyse des headers côté client

Après ce constat, j’ai décidé d’observer plus précisément les **en-têtes HTTP (headers)** envoyés par un utilisateur classique et par un administrateur.

Pour cela, j’ai simplement **ajouté un article au panier** afin de générer une requête authentifiée, puis j’ai **capturé la requête avec Burp Suite**.

![[Pasted image 20251217102018.png]]

J’ai ensuite comparé cette requête avec une requête équivalente réalisée depuis un **compte administrateur**.

![[Pasted image 20251217102028.png]]

En comparant les headers (Authorization, cookies, User-Agent, etc.), **aucune différence visible** ne permet d’identifier un **grade**, un **rôle** ou des **privilèges administrateur**.

Aucune information liée au rôle utilisateur n’apparaît explicitement dans les headers envoyés par le client.

---

### 2.4 Analyse du stockage local (Local Storage)

À ce moment-là, je me suis dit qu’il fallait peut-être **observer les données stockées côté navigateur**.

Je me suis donc rendu dans les **outils de développement → Application → Stockage local (Local Storage)**.

![[Pasted image 20251217103000.png]]

J’y ai remarqué la présence d’une clé nommée **`token`**, qui contient un jeton d’authentification.

J’ai ensuite comparé le **Local Storage** :
- d’un **compte administrateur**
- et d’un **compte utilisateur classique**

![[Pasted image 20251217103036.png]]

La structure est identique, seule la **valeur du token** change.

---

### 2.5 Modification manuelle du token

J’ai alors décidé de **remplacer manuellement** le token du compte utilisateur par **le token d’un compte administrateur** dans le Local Storage.

![[Pasted image 20251217103116.png]]
![[Pasted image 20251217103131.png]]
Après avoir remplacé le token, j’ai **rafraîchi la page**.

---

### 2.6 Accès à la zone d’administration

Suite à cette modification, j’ai constaté que la section normalement réservée aux administrateurs était désormais accessible, alors que je n’étais pas connecté avec un compte administrateur.

![[Pasted image 20251217103316.png]]

URL accessible : https://ctf.juice.cyber.epitest.eu/#/administration

---
### 2.7 Résultat obtenu et limite rencontrée

Même si l’accès à la page d’administration est possible après la modification du token dans le Local Storage, **le challenge n’est pas validé** par l’application.

Cela indique que :
- l’accès visuel à `/#/administration` **ne suffit pas**,
- le mécanisme de validation du challenge repose sur **une action serveur spécifique**,
- la simple modification du token côté client **n’est pas considérée comme une réussite complète** du défi.

À ce stade, l’élévation de privilèges est visible côté interface, mais **aucune validation officielle du challenge n’est déclenchée**.



---

### 2.8 Relecture de la consigne et recentrage

Juste après, j’ai **relu attentivement la consigne du challenge**.

La consigne précise clairement :
> *Register as a user with administrator privileges.*

J’ai alors compris que la méthode utilisée jusqu’ici **n’était pas la bonne**, car elle intervient **après l’inscription**, alors que le challenge insiste sur le moment du **Register**.

Je suis donc revenu à l’hypothèse initiale :  
il fallait obligatoirement **agir au moment de la requête POST d’inscription**, lors de la création du nouvel utilisateur, et non après la connexion.

À partir de là, j’ai recentré mes tests uniquement sur la **requête POST `/api/Users/`** envoyée lors de l’enregistrement d’un nouveau compte.

---

### 2.9 Indice externe et nouvelle piste

Dans un premier temps, j’ai demandé **un indice à un camarade**.

Il m’a indiqué que la **base de données était réécrite lors de la création d’un nouvel utilisateur**, et que certaines données pouvaient être **traitées sans contrôle strict** au moment de l’inscription.

À la suite de cela, **AER** m’a montré qu’il était possible de **lire et analyser un token JWT** afin d’en apprendre davantage sur son contenu.

Pour cela, j’ai utilisé un décodeur JWT en ligne afin d’observer les informations contenues dans un token.

Site utilisé :  https://logto.io/fr/jwt-decoder
![[Pasted image 20251217104125.png]]
	
Cette étape m’a permis de mieux comprendre **la structure du token** et les données qu’il transporte.

---

### 2.10   Analyse du contenu du token JWT

Je me suis alors empressé d’utiliser un **décodeur JWT** afin de décortiquer le token d’un **compte administrateur**.  

![[Pasted image 20251217104712.png]]

En analysant la charge utile du token administrateur, j’ai observé plusieurs informations intéressantes, notamment la présence explicite du champ :

```json
"role": "admin"
```

J’ai ensuite réalisé la même analyse avec le **token d’un utilisateur classique**.

![[Pasted image 20251217104802.png]]

Dans ce cas, la différence est flagrante :  
le champ `role` contient la valeur suivante

```json
"role": "customer"
```


Cette comparaison montre que la **différence de privilèges** entre un administrateur et un utilisateur standard repose directement sur la **valeur du champ `role` dans le token JWT**.

---

### 2.11 Injection du rôle administrateur lors de l’inscription

En repensant à ce qu’avait indiqué un camarade concernant la **réécriture non contrôlée de la base de données** lors de l’inscription, je me suis dit qu’il était peut-être possible **d’ajouter un objet supplémentaire** dans le corps de la requête.

Je suis donc revenu sur la requête :

POST /api/Users/
et j’ai ajouté manuellement un champ supplémentaire dans le body JSON :
```json
"role": "admin",
```

![[Pasted image 20251217105635.png]]

Je me suis ensuite connecté avec ce **nouvel utilisateur**.

Après connexion :

- les **sections administrateur** étaient accessibles,
    
- la page `/#/administration` était disponible,
    
- et surtout, **le challenge a été validé**.
    

![[Pasted image 20251217105719.png]]
![[Pasted image 20251217095709.png]]

Le flag a alors été obtenu, confirmant que l’utilisateur a bien été enregistré **avec des privilèges administrateur dès l’inscription**.


---

## 3. Résolution du défi

- Ouvrir le formulaire d’inscription de l’application.
- Intercepter la requête avec Burp Suite lors de l’envoi du formulaire.
- Identifier la requête :

POST /api/Users/
![[Pasted image 20251217100913.png]]

---

### Étape 2 – Modifier le body JSON

Dans le corps de la requête d’inscription, **ajouter manuellement** le champ suivant :

```json
"role": "admin"
```
Exemple de body modifié :

![[Pasted image 20251217105635.png]]
### Étape 3 – Envoyer la requête

- Envoyer la requête modifiée
    
- Vérifier que la réponse serveur est **positive**
    
- Observer la présence du champ :

### Étape 4 – Se connecter avec le compte créé

- Se connecter avec les identifiants du compte nouvellement créé

### Étape 5 – Validation du challenge

- La sections administrateur et accessible
	![[Pasted image 20251217105719.png]]    
- Le **challenge est validé
	![[Pasted image 20251217105719.png]]
	![[Pasted image 20251217095709.png]]

---

## 4. Vulnérabilité exploitée

- **Nom** : Mass Assignment  (def : le serveur accepte des champs non prévus)
- **Composant affecté** : API d’inscription (`POST /api/Users/`)
- **Gravité estimée** : Critical

---


## 5. Conséquences et risques

### Impact technique

- Création de comptes avec **privilèges administrateur** sans autorisation
- Contournement total du **contrôle d’accès côté serveur**
- Accès aux fonctionnalités réservées aux administrateurs :
  - gestion des utilisateurs
  - consultation / suppression de données
  - accès à des endpoints sensibles

---
### Impact / sécurité sur le site

- **Élévation de privilèges critique** dès l’inscription
- Aucune trace spécifique permettant de distinguer un faux administrateur d’un vrai
- Perte de confiance dans le système d’authentification.
- Risque de :
>	suppression ou modification de données.
>	uite d’informations sensibles.
>	abus des fonctionnalités internes.


---


## 6. Améliorations et remédiations

### Sécurité

- Définir qu’il ne peut y avoir **qu’un seul ou plusieurs compte administrateur sur un nombre prédéfini.**
- Implémenter une **clé unique côté base de données** sur le rôle administrateur

Exemple de règle :
- Un utilisateur avec le rôle `admin` ne peut exister **qu’une seule fois**
- Toute tentative de création d’un second administrateur est refusée côté serveur






