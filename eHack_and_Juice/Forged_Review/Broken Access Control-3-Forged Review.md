# Forged Review
*(Broken Access Control – Niveau 3)*

---

## 1. Objectif du challenge

Le défi *Forged Review* consiste à publier ou modifier un avis (review) en le faisant apparaître comme venant d’un autre utilisateur, en exploitant un manque de contrôle serveur sur l’auteur (`author`) dans les requêtes liées aux reviews.

---

## 2 Raisonnement et démarche
### 2.1 Observation du comportement via Burp Suite

Burp Suite a été activé afin d’observer les requêtes envoyées lors des actions suivantes :

- Ajouter une review
![[Pasted image 20251217152213.png]]
 La requête de review observé est :

```
PUT /rest/products/<productId>/reviews
```

![[Pasted image 20251212182350.png]]

---

### 2.2 Identification de la structure des reviews

Pour comprendre le format attendu, une requête `GET` a été effectuée sur :

```
GET /rest/products/42/reviews
```

Le serveur renvoie un JSON contenant une liste d’objets review, par exemple :

- `message`
- `author`
- `product`
- `likesCount`
- `likedBy`
- `_id`

![[Pasted image 20251217150824.png]]
Cela permet de récupérer une structure valide d’objet review et de voir comment l’auteur est représenté (email).

![[Pasted image 20251212182555.png]]

---
### 2.3 Tentative d’envoi et problème rencontré

Une première tentative consistait à reprendre le contenu du `GET` et à l’envoyer tel quel en `PUT` (plusieurs objets).  
Cela a provoqué un échec, car la requête envoyait un contenu non conforme (ex. plusieurs objets/format incorrect).

Erreur observée (exemple) :
- `Unexpected non-whitespace character after JSON ...`
![[Pasted image 20251212182718.png]]
Conclusion :
- Le serveur n’accepte pas un tableau ou plusieurs objets envoyés en une seule fois dans ce contexte
- Il faut envoyer un seul objet JSON valide



---

### 2.4. Exploitation : forger l’auteur d’une review

Une fois la structure comprise, une requête `PUT` a été envoyée avec un seul objet JSON.

Exemple d’objet envoyé :


![[Pasted image 20251217153010.png]]
Le point clé de l’exploitation est la modification du champ :

```json
"author": "stan@juice-sh.op"
```

Ce champ permet de faire apparaître la review comme écrite par un autre utilisateur.

Le serveur accepte la requête et renvoie :

- `HTTP/2 201 Created`
- `status: "success"`


![[Pasted image 20251217153127.png]]

---

### 2.5 Résultat visible côté application

Après l’envoi du `PUT`, le commentaire apparaît dans l’interface produit sous le nom (`author`) choisi, confirmant l’usurpation.


![[Pasted image 20251217153325.png]]
![[Pasted image 20251212183911.png]]

---

## 3. Résolution du défi


### 3.1 Écrire un commentaire
![[Pasted image 20251217152213.png]]

### 3.2 Récupérer le contenu de la requête via beur suite

![[Pasted image 20251212182350.png]]

### 3.3 Modifier le champ author

![[Pasted image 20251217155044.png]]

### 3.4 Vérifier que le commentaire s'affiche bien avec le nouvel Email
![[Pasted image 20251217153325.png]]
### 3.5 Récupérer le Flag
![[Pasted image 20251212183911.png]]


---


## 4. Vulnérabilité exploitée

- Type : Broken Access Control / Insecure Direct Object Reference (logique d’autorisation manquante)
- Cause :
  - Le serveur accepte un champ `author` fourni par le client
  - Aucune vérification ne garantit que `author` correspond à l’utilisateur authentifié
  - Le client peut donc écrire au nom d’un autre compte

---

## 5. Impacts potentiels

- Usurpation d’identité sur les avis
- Diffamation / spam / manipulation de réputation produit
- Perte de confiance dans le système de reviews
- Exploitation automatisable

---

## 6. Améliorations recommandées

- Ignorer le champ `author` côté serveur et déterminer l’auteur uniquement depuis la session/token
- Vérifier que l’utilisateur authentifié a le droit de créer/modifier la review ciblée (via son token)
- Stockez les requêtes étrange non attendu par le serveur

---

## 7. Outils utilisés

- Burp Suite Community Edition (Proxy, Repeater)
- Navigateur web

---

## 8.  Évidence

- Capture de la requête PUT
	![[Pasted image 20251212183143.png]]
-  Capture UI montrant l’avis posté sous un autre auteur
	![[Pasted image 20251217153325.png]]
-  Capture du Flag
	![[Pasted image 20251212183917.png]]