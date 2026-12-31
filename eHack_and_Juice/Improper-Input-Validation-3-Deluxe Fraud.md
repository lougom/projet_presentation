

### 1. Méthodologie : 

* J'ai ouvert l'onglet en me connectant avec un compte sur le site : https://ctf.juice.cyber.epitest.eu/#/search ![[Pasted image 20251216164340.png]]

* J'ai trouvé sur le menu gauche l'onglet Deluxe Membership, et je suis ramener directement sur cette page : https://ctf.juice.cyber.epitest.eu/#/deluxe-membership

* Après cette page s'affiche ou on doit ajouter une carte bancaire ![[Pasted image 20251216164714.png]]
* On remplit les informations nécessaires : ![[Pasted image 20251216164848.png]]
* Par la suite avant de cliquer sur "submit" on se rend sur Burp Suite : ![[Pasted image 20251216165125.png]]
* On allume l'intercepteur pour voir notre requête "POST" : ![[Screenshot from 2025-12-16 16-52-06.png]]
* Ensuite on revient sur le site https://ctf.juice.cyber.epitest.eu/#/payment/deluxe et on appuie sur ctrl shift I pour pouvoir afficher l'inspecteur de navigation : ![[Pasted image 20251216165712.png]]
* On selectionne la fléche gauche pour pouvoir trouver une ligne facilement : ![[Screenshot from 2025-12-16 16-58-38.png]]
* Je sélectionne "PAY" et je suis directement emmener sur cette "div" 

* Par la suite faudra modifier cette ligne et remplacer certains mots dans une balise : disabled="true" deviendra --> disabled="false"

* On se rend sur Burp Suite et on allume l'intecepteur 

* Et faudra aussi effacer une ligne de balisage mat-mdc-raised-button mat-primary  faudra effacer la ligne mat-mdc-button-disabled

* Toujours avec l'intercepteur allumer, il faudra effacer la ligne disabled="false", on retourne par la suite sur Burp Suite en cherchant une requête "POST" ![[Screenshot from 2025-12-16 17-16-39.png]]
* Modifier le paymentMode, retirer "wallet" et renvoyer la requête, faire "PAY"

* Aprés avoir fait toutes ces étapes on devrait avoir ça : ![[Screenshot from 2025-12-16 17-23-42.png]]


### 2. Outils utilisés, sites etc.. : 

* Ce site ma permis de comprendre comment fonctionne la ligne de code " disabled=True" dans le balisage du HTML, et pourquoi il est possible de modifier côté client pour réactiver un bouton normalement bloqué.   https://developer.mozilla.org/fr/docs/Web/HTML/Reference/Attributes/disabled 

* Et sinon le reste ça a été des connaissances et des tests, qui ont marcher. 


### 3. Techniques : 

* Manipulation de données côté client. 
* Faille logique de l'application.
* Modifier le champ sensible et interdir la modification de celui-ci.

### 4. Vulnérabilité : 

* Type : Manipulation de données côté client. 
* Composant : API panier, onlglet Deluxe Membership
* Sévérité : Élevée

### 5. Risques : 

* Possibilité d'acheter un produit à un prix incorrect.
* Perte financière pour l'entreprise Juice-Shop.
* Perte de confiance des utilisateurs si cela arrivaient, en production, vente.

### 6. Actions : 

* Ne pas faire confiance aux données envoyées par le navigateur.
* Mettre en place une validation de serveur stricte. 
* Avoir une alerte en cas de requêtes suspectes, et suspendre le compte voir l'appareil. 

### 7. Evidences : ![[Pasted image 20251216223511.png]]

