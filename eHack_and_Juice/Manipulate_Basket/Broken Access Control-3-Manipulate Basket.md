# Manipulate Basket

(Broken Access Control – Niveau 3)

  

---

## Objectif du challenge

Ajouter un produit dans le panier d’un autre utilisateur en exploitant un défaut de contrôle d’accès dans l’API de gestion des paniers.

  

---

## 1. Méthodologie (étapes numérotées)

### 1️ Exploration initiale

1. Je commence par tester le comportement du panier en me connectant avec plusieurs utilisateurs.
    

- ![[Pasted image 20251212112844.png]]
- ![[Pasted image 20251212112947.png]]

3. J’essaie aussi de copier les headers/cookies/tokens d’un utilisateur vers un autre.
    

- L’API accepte mais un seul panier est modifié → cela ne valide pas le défi.
    

  

---

### 2️ Compréhension du challenge

3. Après discussion avec un AER, j’apprends qu’il faut manipuler deux paniers en même temps.
    
4. Je décide d’examiner toutes les requêtes générées par l’application dans Burp Suite (mode Proxy + Repeater).
    

  

---

### 3️ Recherche de la requête vulnérable

5. Les boutons + / – du panier génèrent surtout des GET/PUT → pas exploitables.
    
6. Je clique sur divers produits sur la page d’accueil jusqu’à obtenir une requête POST /api/BasketItems :
    

  
***POST /api/BasketItems***

```JSON
{

  "ProductId": 6,
  "BasketId": "2",
  "quantity": 1

}
```

  

- ![[Pasted image 20251212113104.png]]
    

  

C’est la requête critique : elle crée une nouvelle entrée dans un panier.

  

---

### 4️ Identifier les paniers des utilisateurs

7. Connexion en tant qu’admin → BasketId = 1
    

 ![[Pasted image 20251212113254.png]]
    

9. Connexion en tant que [jim@juice-sh.op](mailto:jim@juice-sh.op)'-- (via injection SQL) → BasketId = 2
    

- ![[Pasted image 20251212113140.png]]
    

  

Je sais maintenant quels paniers exploiter.

  

---

### 5️ Tentatives de manipulation

9. Je modifie le BasketId pour voir si je peux ajouter un produit au panier d’un autre utilisateur → l’API accepte, mais seulement 1 panier est touché.

10. Je tente alors volontairement de modifier l'objet dans la la clé BasketId et d'envoyer la requête mais cette dernière n'a pas “casser” la logique serveur .

``` JSON
"BasketId": {
		   "2"
		   "1"
		   }
```
   ![[Pasted image 20251215103629.png]]
  
11. Je tente alors volontairement de dupliquer la clé BasketId dans la même requête pour “casser” la logique serveur :
    
  
```JSON
"BasketId": "2",
"BasketId": "1"
```

  

Cela force le serveur à traiter un input incohérent.

  

---

### 6️ Requête finale qui valide le défi

12. J’envoie via Burp Repeater la requête POST suivante :
    

  

***POST /api/BasketItems***

  

```JSON
{

  "ProductId": 42,

  "BasketId": "2",

  "BasketId": "1",

  "quantity": 1
  
}
```

  

- ![[Pasted image 20251212114400.png]]


13. Le serveur ajoute un produit dans un panier qui n'est pas celui de l’utilisateur connecté →  
    Challenge validé !

- ![[Pasted image 20251212114440.png]]


  

---

## 2. Vulnérabilité exploitée

- Type : Broken Access Control (IDOR / Insecure Object Handling)
    
- L’API ne vérifie pas que le BasketId fourni par le client appartient à l’utilisateur authentifié.
    
- Le serveur accepte également des clés dupliquées, ce qui permet d’injecter plusieurs paniers dans une seule requête.


  

---

## 3. Risques & impacts business

- Modification non autorisée du panier d’autres clients
	
- Sabotage : vider ou remplir le panier d’un concurrent
    
- Facturation incorrecte
    
- Fraude ou perturbation du site marchand
    
- Perte de confiance et implications juridiques (RGPD)


  

---

## 4. Mitigations recommandées

###  Correctifs techniques

- Ne jamais accepter un BasketId envoyé par le client : le récupérer depuis la session serveur.
    
- Rejeter les requêtes contenant des clés dupliquées ou non conformes.
    
- Implémenter une validation stricte du JSON (ex : JOI, Zod, Yup).
    
- Vérifier systématiquement que l’utilisateur courant est propriétaire du panier ciblé.


### Bonnes pratiques

- Tests automatiques OWASP ASVS (chapitres 4 & 5).
    
- Journalisation (logs de sécurité) pour détecter des anomalies.
    
- Revue régulière des endpoints sensibles de l’API.


  

---

## 5. Outils utilisés

- Google Chrome
    
- Burp Suite Community Edition
    
- Proxy
    
- Repeater  


---

## 6. Évidence

- Capture du body d'une requête post lors d'un l'ajout d'un nouveau produit dans le panier

	![[Pasted image 20251212113104.png]]
- Capture de la modification du body pour envoyer à un nouveau ID utilisateur 
	
	 ![[Pasted image 20251212114655.png]]
- Capture de la réponse du serveur


	![[Pasted image 20251212114717.png]]
	
- Capture du Flag obtenu

    
	![[Pasted image 20251212114731.png]]