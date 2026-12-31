

### 1. Méthodologie : 


* L'objectif est de se connecter avec les identifiants originaux d'Amy, sans brute-force.

* Premièrement j'ai trouvé l'adresse email, d'Amy, car j'ai resolu le challange "Database Shema", j'ai donc récupéré son email amy@juice-sh.op![[Pasted image 20251218150503.png]]

* Ensuite dans ce challenge j'ai toute suite remarqué ce mot : "93.83 billion trillion trillion centuries" et j'ai décider de mettre sur la barre de recherche pour voir sur quoi je vais tomber. ![[Pasted image 20251218113949.png]]

* Je me suis rendu sur le deuxiéme site https://www.grc.com/haystack.htm?id celui-ci.


* Et ce challenge donne un indice culturel, Amy Wong c'est un personnage de Futurama et je sais que son copain c'est Kif.

* Et ce site Lexplique que le mot de passe est basé sur quelque chose d’important pour Amy. 
* Et dans Futurama, Kif est la personne la plus importante pour elle, donc c’est logique que son mot de passe commence par **Kif**.![[Pasted image 20251218115935.png]]
* Dans le même site pour le challenge de Login Amy, c'est indiquer qu'Amy a essayé de faire un mot de passe un peu sécurisé, mais pas beaucoup.

* Et j'ai appris que la plus part des utilisateurs font la même erreur qui est de remplacer par exemple les i par 1 ou remplacer les o par 0 etc... 

* Et dans le site https://www.grc.com/haystack.htm?id que j'ai visité tout a l'heure, y'a en quelque sorte un indice : ![[Pasted image 20251218120604.png]]
* C'est une mauvaise habitude très répandue, et c’est exactement ce que ce challenge  veut montrer.

* J'ai donc réfléchis qu'Amy a probablement essayé de rendre son mot de passe plus sécurisé en remplaçant la lettre i par 1, ce qui est une mauvaise pratique courante.

* J'ai aussi remarqué que le challenge nous donne un autre indice :![[Pasted image 20251218121419.png]]
* C'est indiquer que "She did not read the 'One Important Final Note" et on nous explique que, cherche cette importante note dans le site https://www.grc.com/haystack.htm?id et j'ai trouvé cette note : ![[Pasted image 20251218121838.png]]
* Note qui explique que l'exemple “D0g.....................” n’est pas un vrai bon mot de passe.
* Et si tout le monde commence à remplir son mot de passe avec des points, les attaquants vont deviner, donc il ne faut pas faire un mot de passe de ce style.

	* Au final Amy n'a pas lu cette note, ce qui signifie qu’elle a justement utilisé cette mauvaise pratique, j'en ai déduit que son mot de passe est “K1f.....................”.


### 2. Outils utilisés, sites etc.. : 

*  https://www.grc.com/haystack.htm?id Ce site qui pu retrouver le mot de passe d'Amy.

* https://pwning.owasp-juice.shop/companion-guide/latest/part2/sensitive-data-exposure.html Ce site explique aussi et donne des indices notamment le nom de son copain "Kif"

* Burp Suite (optionnel)  permet d’inspecter les requêtes et les données exposées, même si ce challenge ne nécessite pas de modification de requêtes.

### 3. Techniques : 

* Recherche d’informations exposées.
* Analyse de données publiques.
* Pas d'injection.
* Pas brute-force.
* Accès d'un mot de passe d'utilisateur sans son autorisation.

### 4. Vulnérabilité

* Type : exposition de données sensibles.
* Composant : informations utilisateur accessibles.
* Sévérité : Élevée.

### 5. Risques : 

* Compromission de comptes utilisateurs.
* Accès non autorisé à des données privées.
* Perte de confiance pour les utilisateurs.
* Possibilité d’usurpation d’identité.
* Une mauvaise gestion des données sensibles.

### 6. Actions : 

* Ne jamais exposer d’informations personnelles dans des fichiers publics.
* Eviter de laisser d’indices dans les textes visibles par l’utilisateur.
* Mettre en place une authentification a deux facteurs.

### 7. Evidences : 

![[Pasted image 20251218145510.png]]

