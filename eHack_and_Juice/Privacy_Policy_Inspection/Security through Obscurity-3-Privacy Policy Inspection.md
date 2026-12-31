## Privacy Policy Inspection
*(Security through Obscurity – Niveau 3)*

---
## 1. Objectif du challenge

- Trouver URL caché dans la politique de confidentialité.
- Prouver qu'on l'a bien lu.


---
## 2. Raisonnement et démarche

### 2.1 Lire la politique de confidentialité

- Je suis allé lire la politique de confidentialité.
	![[Pasted image 20251219124757.png]]
	![[Pasted image 20251219124831.png]]

### 2.2 Première piste d'attaque
- Après avoir bien lu le n'ai pas trouvé de mots Flag ou ctf / ou de mot suspect.
	Je suis alors parti voir dans Burp Suite. 
	J'ai ouvert l'intercepteur d'éléments et rafraîchis la page.
	
	![[Pasted image 20251219125521.png]]
	
-  Je l'ai emmené dans la rubrique répéteur 
	![[Pasted image 20251219125659.png]]
	
- J'ai appuyé sur le bouton Send pour voir la réponse du serveur.
	![[Pasted image 20251219125752.png]]
	
- J'ai utilisé l'outil de recherche mais je n'ai pas trouvé de mots comme Flag / juice .
	![[Pasted image 20251219125954.png]]

### 2.3 Arrêt d'utilisation de Burp Suite 2nde piste d'attaque

- La recherche a trouvé des éléments mais peu intéressants.
	J'ai alors arrêté mes recherches sur Burp Suite pour m'orienter vers le côté de la page HTML, Via l'inspecteur d'éléments.
	![[Pasted image 20251219130444.png]]
	
+ J'ai regardé les commentaires tout en haut de la page Mais il ne contenait pas le mot Flag, ni 
	d'indices.
	![[Pasted image 20251219130544.png]]
	
- J'ai regardé alors la ``div`` qui contenait La politique de confidentialité.
	![[Pasted image 20251219130639.png]]
	
- J'ai alors décortiqué chaque élément pour trouver le mot Flag .
	![[Pasted image 20251219130806.png]]
	J'ai trouvé une ``div`` assez intéressante. 
	![[Pasted image 20251219130839.png]]

### 2.4 Trouvailles intéressantes 

- Et j'ai mis alors ma souris sur l'écriture correspondant dans la Politique de confidentialité .
	
	![[Pasted image 20251219130939.png]]
	
- C'est très intéressant Je remarque que cette dernière et colorier. 
	Mais que ce n'était pas la seule plein d'autres mots sont courriers de cette façon.
	
	![[Pasted image 20251219131310.png]]
	![[Pasted image 20251219131420.png]]
	![[Pasted image 20251219131432.png]]
	![[Pasted image 20251219131548.png]]
	![[Pasted image 20251219131717.png]]
	
- J'ai donc pu récolter une liste de mots:
	- ``https://ctf.juice.cyber.epitest.eu``
	- ``We may also``
	- ``instruct you``
	- ``to refuse all``
	- ``reasonably necessary``
	- ``responsibility``
	Ce qui m'a interpellé le plus, c'est que le premier mot a été colorié, c'est un URL. 
	Je me suis dit, du coup, peut-être qu'il faudrait mettre cette liste de mots dans un URL.
	![[Pasted image 20251219132739.png]]
	``https://ctf.juice.cyber.epitest.eu/We may also/instruct you/to refuse all/reasonably necessary/responsibility``
	
- J'ai essayé de rechercher cette URL. Mais sans succès, je me suis dit alors qu'il fallait que 
	j'enlève les espaces et les remplacer plutôt par ``/``. 
	``https://ctf.juice.cyber.epitest.eu/We/may/also/instruct/you/to/refuse/all/reasonably/necessary/responsibility``
	![[Pasted image 20251219133311.png]]
	
	
- Et là, je suis tombé sur cette page. Je suis alors revenu au point de départ
	![[Pasted image 20251219133324.png]]
### 2.5 Réussite du défi !

- Je suis allé vérifier si le défi n'était pas validé. 
	A ma grande surprise, je l'avais réussi. 
	Le Flag n'était juste pas apparu.
	
	![[Pasted image 20251219133630.png]]


---
## 3. Résolution du défi

### 3.1 Aller à la page de politique de confidentialité

![[Pasted image 20251219124757.png]]
![[Pasted image 20251219124831.png]]

### 3.2 Ouvrir l'inspecteur d'éléments

![[Pasted image 20251219130444.png]]

### 3.3 Appuyer sur ``CTRF + F``  Recherchez l'élément ``<span>`` 

![[Pasted image 20251219134636.png]]

### 3.4 Prendre tout le contenu à partir de 74 a 79

![[Pasted image 20251219134800.png]]
![[Pasted image 20251219134844.png]]

### 3.5 Concaténer les chaînes de caractères trouvées
Faire de la concaténation des chaînes de caractères jus qu'à obtenir:
``https://ctf.juice.cyber.epitest.eu/We/may/also/instruct/you/to/refuse/all/reasonably/necessary/responsibility``

### 3.6 Appuyez sur entrée et récupérer le Flag


---
## 4 Outils utilisé

- Burt suite.
- Inspecteur d'éléments intégrer dans le Navigateur
- Navigateur Internet

--- 

## 5  Vulnérabilité exploitée
 Aucune catégorie Easter egg

--- 
## 6. Conséquences / risques

Risque très bas.

---
## 7. Améliorations et remédiations

Aucune.
Si ils veulent garder ce style de texte qui s'illumine, ils peuvent le garder, sinon il faut enlever le Javascript et la Div ``<span>``.