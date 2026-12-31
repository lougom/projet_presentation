# Forged Feedback  
*(Broken Access Control – Niveau 3)*

---

## 1. Objectif du challenge

Le défi *Forged Feedback* consiste à publier un commentaire soit un avis client (feedback) **au nom d’un autre utilisateur**, sans disposer de ses identifiants, en exploitant une mauvaise gestion de l’identité côté client et côté API.

---
## 2. Raisonnement et démarche

### 2.1 Observation de la question 
- Dans un premier temps je comprends qu'il faut que je trouve un endroit où j'ai la possibilité de 
	poster un commentaire .
	
	![[Pasted image 20251217194044.png]]
	
- J'ouvre alors le menu latéral
	
	![[Pasted image 20251217194021.png]]
	
- Je vois plusieurs sections mais seulement deux vont m'intéresser avis client ou réclamation.
	Je commence par avis client.
	
	![[Pasted image 20251217194359.png]]
	
- Je remarque une section commentaires qui a l'air de se rapprocher de ce que je veux.
	Néanmoins je décide de parcourir les autres sections dans le doute .
	J'enchaîne avec la section réclamations.
	
	![[Pasted image 20251217194534.png]]
	
- Cette section est peu intéressante du fait qu'elle n'est un champ commentaire Qui colle parfaitement avec l'énoncé de l'exercice.


---

### 2.2 Tentative initiale

- La première idée a été de se connecter en tant qu’administrateur.
	Poster un commentaire à sa place et valider le défi.
	
	![[Pasted image 20251217195844.png]]
- J'ai alors posté un commentaire dans la rubrique avis client
	
	![[Pasted image 20251217200247.png]]
- J'ai appuyé sur le bouton soumettre mais cela n'a pas validé le défi malgré le fait que j'ai  
	usurpé le compte de l'administrateur, 
	J'ai compris qu'il ne fallait pas seulement ce connecter avec le compte de l'administrateur ou d'un autre.
	Cela ne serait amplement pas suffisant pour ce défi.


---

### 2.3 . Analyse du formulaire de avis client

- Je me suis dit alors qu'il fallait observer côté HTML 
	Pour faire cela j'ai utilisé l'outil inspecteur avec les touches ``CTRL+i``.
	![[Pasted image 20251217201642.png]]
	
- J'ai commencé à analyser l'outil sélectionnez un élément.
	
	![[Pasted image 20251217201743.png]]
	
- J'ai ensuite sélectionné tout l'élément Avis client.
	
	![[Pasted image 20251217201843.png]]
	
- Puis je suis parti à la recherche de choses qui pourraient être intéressantes dans la page HTML.
	![[Pasted image 20251217202006.png]]
	
- J'ai commencé à dérouler la première section de la première dive Juste en dessous de avis
	client.
	
	![[Pasted image 20251217202147.png]]
	
- Et ce que j'ai remarqué de très intéressant c'est qu'il y avait un input quand je passais ma souris
	dessus il coloriez aucun élément de la page HTML
	![[Pasted image 20251217202513.png]]
	
- Je me suis alors attardé sur chaque bloc que je ne connaissais pas.
	
	![[Pasted image 20251217202632.png]]


---

### 2.4  Manipulation côté client

-  Un bloc m'a intéressé ``hidden`` Pourquoi ce dernier car j'ai regardé sa documentation via ce 
	site: https://developer.mozilla.org/fr/docs/Web/HTML/Reference/Global_attributes/hidden
	J'ai pu apprendre Le bloc ``hidden`` serre a caché des éléments je l'ai alors tout simplement enlevé
	![[Pasted image 20251217203139.png]]
	
- J'ai  marqué l'apparition d'un nouveau champ au dessus de l'email.
	
	![[Pasted image 20251217203253.png]]
	
- J'ai changé le numéro qui lui était associé j'ai mis 2 à la place j'ai envoyé la réponse via le 
	bouton soumettre
	![[Pasted image 20251217204641.png]]
	
- et j'ai remarqué l'apparition du Flag.
	![[Pasted image 20251212160158.png]]



---



En supprimant l’attribut `hidden` directement via l’inspecteur du navigateur, le champ `userId` devient visible et modifiable.

Il est alors possible :
- de saisir manuellement un autre identifiant utilisateur
- de remplir le commentaire normalement
- de résoudre le CAPTCHA sans modification

Le formulaire est ensuite envoyé tel quel.

Le serveur accepte la requête et publie le commentaire **au nom de l’utilisateur dont l’ID a été renseigné**, ce qui valide le défi.

Documentation utilisée pour comprendre le comportement :
https://developer.mozilla.org/fr/docs/Web/HTML/Reference/Global_attributes/hidden

![[Pasted image 20251212155925.png]]

---

### 2.2.Bis Autre manière d’exploiter la faille

Il est également possible d’arriver au même résultat sans modifier le DOM, en interceptant directement la requête réseau avec Burp Suite.

Lors de l’envoi du formulaire, une requête suivante est observée :

```
POST /api/Feedbacks
```

Avec un body JSON contenant notamment :

```json
{
  "UserId": "2",
  "captchaId": 5,
  "captcha": "-38",
  "comment": "texte du commentaire",
  "rating": 1
}
```

En modifiant simplement la valeur du champ `UserId` avant de renvoyer la requête, le feedback est publié au nom d’un autre utilisateur.

Le serveur :
- ne vérifie pas que le `UserId` correspond à l’utilisateur authentifié
- fait entièrement confiance aux données envoyées par le client.

![[Pasted image 20251212160128.png]]


---

## 3. Résolution du défi 

### 3.1  Écrire un avis client.

![[Pasted image 20251217202513.png]]
### 3.2 Rechercher le input caché dans le DOM.

![[Pasted image 20251217202513.png]]
### 3.3 Supprimer cet supprimer le petit bloc ``hidden`` qui cache l'élément input.

![[Pasted image 20251212155925.png]]

### 3.4 Modifier le nouveau champ qui vient d'apparaître avec un nouveau numéro.

![[Pasted image 20251217204655.png]]

### 3.5 Apparition du Flag

![[Pasted image 20251212160158.png]]


---
## 4. Vulnérabilité exploitée

- Type : Broken Access Control / Client-Side Trust
- Problème principal :
  - l’identité de l’auteur (`userId`) est contrôlée côté client
  - aucune vérification serveur ne garantit que l’ID appartient à l’utilisateur authentifié
  -  un simple masquage HTML (`hidden`) est utilisé comme protection

Il s’agit d’une faille de **confiance excessive dans le client**, exploitable sans privilèges élevés.

---

## 5. Impacts potentiels

- Usurpation d’identité
- Publication de contenus malveillants ou diffamatoires
- Atteinte à la réputation des utilisateurs
- Perte de confiance dans le système d’avis
- Exploitation possible à grande échelle

---

## 6. Mitigations recommandées

### Correctifs techniques

- Ne jamais accepter un `UserId` fourni par le client
- Déterminer l’identité de l’auteur uniquement à partir de la session serveur
- Ignorer toute donnée d’identification envoyée dans le body
- Vérifier systématiquement la cohérence entre token et utilisateur cible

### Bonnes pratiques

- Ne jamais utiliser `hidden` comme mécanisme de sécurité
- Tester les formulaires contre la manipulation DOM et API
- Appliquer strictement les règles OWASP sur le contrôle d’accès

---

## 7. Outils utilisés

- Navigateur web (Chrome)
- Inspecteur HTML / DevTools
- Burp Suite Community Edition
  - Proxy
  - Repeater

---

## 8. Preuves et artefacts

- Capture de La présence de l'attribut ``hidden``masquant l'ID utilisateur.
	![[Pasted image 20251217202513.png]]
	
- Capture après suppression de l’attribut ``hidden``.
	![[Pasted image 20251212155925.png]]
	
- Capture solution numéro 2 Interception de la requête POST.
	
	![[Pasted image 20251212160744.png]] 
	![[Pasted image 20251212160826.png]]
	
- Capture de la validation du challenge
	![[Pasted image 20251212160925.png]]
