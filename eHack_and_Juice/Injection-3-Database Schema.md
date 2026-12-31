
### 1. Méthodologie :

* J'ai ouvert la page où se trouvent tout les produits : https://ctf.juice.cyber.epitest.eu/#/search avec un page web que j'ai ouvert avec Burp Suite, pour pouvoir voir les différentes requêtes, GET, POST.

* J'ai remarqué sur HTTP history que la recherche de produits utilise un paramètre q dans l'URL, /rest/products/search?q=![[Pasted image 20251215111648.png]]

* J'ai envoyé la requête dans un Repeater pour pouvoir la modifier :![[Pasted image 20251215112021.png]]

* J'ai essayé caractères spéciaux dans ce paramètre comme l'apostrophe ' qui sert a ouvrir ou fermer une chaîne de texte par exemple : 
 ```SQL 
 "SELECT * FROM Products WHERE name = 'banana' ";
 ```
* Du coup si j'ajoute un ' en trop je casses la chaîne, ce qui peut provoquer **une erreur en SQL** si le site/application ne protège pas correctement la requête.

* Le ' sert donc à tester si une entrée est mal protégée.

* Si fais par exemple q=apple : ![[Pasted image 20251215115350.png]]

* Je vois que le status est success, et je vois donc le name,id,description,price,deluxePrice etc... 

* J'ai ensuite essayé une méthode d’injection SQL avec UNION SELECT pour comprendre combien de colonnes la requête utilise.

* J'utilise des )) parce que la requête SQL originale contient déjà des parenthèses, le site juice-shop a 2 parenthèses ouvertes avant, donc je dois mettre 2 parenthèses fermantes. Sans ces parenthèses la syntaxe SQL est invalide comme dans l'exemple ci-dessous : ![[Pasted image 20251215165546.png]]

* Après plusieurs essais, j’ai trouvé que la requête attend 9 colonnes, j'ai donc fait ça :   '))UNION+SELECT+1,2,3,4,email,6,7,8,9+FROM+Users-- 

* La dernière requête j'ai pris l'exemple pour question les adresse emails mais on aurait pu faire avec d'autres données.
* Pour voir le schéma j'ai utilisé '))UNION+SELECT+1,2,3,sql,5,6,7,8,9+FROM+sqlite_master-- 
* J'ai pu voir les noms des différentes noms de tables  en rajoutant sql, sans ce sql je ne pouvais pas voir les noms de tables![[Pasted image 20251216111133.png]] 


### 2. Outils utilisés, sites etc.. : 
* https://wiki.tcl-lang.org/page/sqlite_master j'ai utilisé ce site pour comprendre sql et puis précisement sqlite_master.

* J'ai utilisé aussi ce site https://owasp.org/www-community/attacks/SQL_Injection afin de comprendre injection SQL.

* Et enfin ce dernier site avec une vidéo qui explique c'est qui une SQL Injection https://portswigger.net/web-security/sql-injection

* Ces sites expliquent les injections SQL, et les attaques UNION et le rôle de sqlite_master.

### 3. Techniques : 

* La technique que j'ai utilisé est une SQL Injection de type UNION, utilisée pour récupérer des informations sur la structure de la base de données.


### 4. Vulnérabilité : 

* Type : SQL Injection ( UNION ).
* Composant : Le paramètre q de la recherche produit .
* Sévérité : Critique, dangereux.

### 5. Risques : 

* Accès au schéma de la base de données.
* Accès aux données des utilisateurs, email etc..
* Perte de confiance des utilisateurs.

### 6. Actions : 

* Utiliser des requêtes préparées.
* Empêcher l'utilisation de caractères spéciaux dans les paramètres sensibles
* Mettre en place une surveillance des requêtes suspectes. ( alerte ).


### 7. Evidences : 

![[Pasted image 20251216173037.png]]
