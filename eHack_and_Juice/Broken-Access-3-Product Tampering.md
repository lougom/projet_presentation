### 1. Méthodologie : 

* Pour ce challenge le but est de modifier les informations d’un produit avant qu’elles soient envoyées au serveur.

* J’ai aussi remarqué que certaines valeurs (comme le nom, la description ou d’autres champs) sont envoyées depuis le navigateur, ce qui signifie que le client peut les modifier.

* J'ai donc observé les requêtes réseau lorsque j’ajoute ce produit au panier : ![[Screenshot from 2025-12-17 15-21-45.png]]
* Une fois la  requête intercepter sur Burp Suite : ![[Pasted image 20251217153031.png]]
* Par la suite je me rends sur le site  https://ctf.juice.cyber.epitest.eu/#/search?q=o-saft  et j'écris un message pour pouvoir avoir un Content-Type![[Pasted image 20251217153643.png]]
* La requête doit être celle-ci : 
	![[Screenshot from 2025-12-17 15-38-31.png]]
* Je sélectionne Content-Type: application/json et je copie avec CTRL C. 
	
* Je vais venir coller ça avec CTRL V ici : ![[Pasted image 20251217154140.png]]
* Parce si on a pas ce Content-Type: application/json  le serveur ne sait pas quel format de données il va recevoir, du coup faut bien le préciser.
	
* Je vais venir remplacer GET /api/Products/9?d=Wed%20Dec%2017%202025 par ça GET /api/Products/9 
	![[Pasted image 20251217161706.png]]
* Et collègue ma donner une technique qui consiste a voir qu'est ce qu'on peut faire sur l'API, DE GET en OPTIONS : 
	![[Screenshot from 2025-12-17 16-18-49.png]]
* Je constate que je peux faire un 
>GET  ( Lire/ récupérer des données ).
>HEAD  ( Vérifier sans récupérer le contenu, comme le GET mais sans body).
>PUT   ( Modifier/ remplacer complètement une donnée ).
>PATCH  ( Modifier partiellement une donnée ).
>POST ( Créer une nouvelle donnée, envoi de données au serveur ).
>DELETE ( Supprimer une donnée. )

 * Du coup j'essaye avec GET,  GET /api/Products/9 HTTP/2 : 
	 ![[Pasted image 20251217163142.png]]
 * Et j'obtient toutes les informations du produit.

* Et la je me suis dit que que je pourrai emprunter la meme logique que j'au utilisé dans le challenge XSS Only API .

* Je selectionne le contenu de l'object data qui est dans le body : 
	![[Pasted image 20251217163721.png]]
	

* Et je copie pour le mettre dans le body de `GET /api/Products/9 HTTP/2`, ensuite je send.

* Et maintenant j'essai avec une requête PUT et je send, modifie la description pour voir si je peux le faire : 
	![[Pasted image 20251217164600.png]]

* Et la description a bien changer mais pour verifier ça je vais verifier sur le site lui-même

* Je selectionne l'URL https://www.owasp.org/index.php/O-Saft et je le remplace par l'URL qui est sur le challenge il deviendra donc _[https://owasp.slack.com](https://owasp.slack.com)_ et ensuite je send : 
	![[Pasted image 20251217164856.png]]

* Et le send qui s'affiche est celui-ci : ![[Screenshot from 2025-12-17 16-52-24.png]]
* Donc le bon URL 



### 2. Outils utilisés, sites etc.. :

* https://owasp.org/www-community/attacks/Web_Parameter_Tampering Ce site explique la manipulation de paramètres envoyés entre le client et le serveur, exactement comme ce que tu fais quand tu modifies par exemple le body JSON, les valeurs envoyées dans la requête PUT les paramètres GET.

* Entraine avec mon collègue qui ma permit de comprendre plus d'informations et on a pu travailler en équipe.




### 3. Techniques : 

* Manipulation de données côté client.
* Modification d'une requête JSON.
* Faille logique ( pas une injection ).

### 4. Vulnérabilité : 

* Type : Faille logique, manipulation de données côté client.
* Composant : API des produits sur site Juice-Shop.
* Sévérité : Élevée.


### 5. Risques : 

* Modification non autorisée des informations d’un produit.
* Possibilité de tromper le système (prix, description, propriétés)
* Perte d’intégrité des données et modification de description sans autorisation.
* Risques de fraude dans un contexte réel.

### 6. Actions : 

* Ne jamais faire confiance aux données envoyées par le client.
* Empêcher la modification de champs critiques dans les requêtes.
* Mettre en place une validation stricte des données.

### 7. Evidences : 
![[Pasted image 20251218104722.png]]
