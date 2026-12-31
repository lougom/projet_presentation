Injection, Login [Bender](http://bender.md)

  

## 1. Méthodologie : 
    

- J’ai ouvert la page ou se trouver tous les produits : [https://ctf.juice.cyber.epitest.eu/#/](https://ctf.juice.cyber.epitest.eu/#/) 
    
- J’ai trouvé sur le produit banana Juice, une adresse email, [bender@juice-sh.op](mailto:bender@juice-sh.op)
    
- J’ai essayé une méthode d’injection SQL avec l’adresse email.
    
- J’ai donc mit [bender@juice-sh.op](mailto:bender@juice-sh.op)’-- pour l’adresse email et le mot de passe, j’ai mis 1234 mais ce n’est pas important.

* J'ai donc appris qu'en SQL -- veut dire que tout ce qui vient après est un commentaire, donc ignoré par la base de données, donc on peut mettre une adresse mail, mais le mot de passe ne sera plus vérifié.

#### La requête normale :
```SQL
"SELECT * FROM users
WHERE email = bender@juice-sh.op'--
AND password = 1233";
```
```
  ```

 
#### La requête devient :
```SQL
"SELECT * FROM users
WHERE email = bender@juice-sh.op'--
AND password = 1233"
```
  

Donc tout ce qui est après -- est ignoré, **SQL**  lit en réalité : 

```SQL
"SELECT * FROM users
WHERE email = bender@juice-sh.op'--;"
```

--> Le mot de passe n'est plus vérifié.
--> Si l'email existe, la connexion peut passer.


## 2. Outils utilisés, sites etc.. : 
    

- J’ai utilisé ce site [https://pwning.owasp-juice.shop/companion-guide/latest/part2/injection.html#_log_in_with_benders_user_account](https://pwning.owasp-juice.shop/companion-guide/latest/part2/injection.html#_log_in_with_benders_user_account)

- https://owasp.org/www-community/attacks/SQL_Injection ce site parle du SQL Injection, et comment tester une Injection SQL.
    
- Il  explique les méthodes d’attaques comme l’injection SQL, à partir des explications, j’ai essayé de tester différentes approches,  pour mieux comprendre comment ça marche.
    

  

## 3. Techniques : 
    

- La technique employée est la méthode SQL Injection.
    

  
  

## 4. Vulnérabilité : 
    

-  Type : **SQL Injection**  
    
- Composant : Authentification avec la base de données (user).
    
- Sévérité : Critique
    

  

## 5. Risques : 
    

- Accès non autorisé aux comptes des clients.
    
- Fuite de données importantes et sensibles.
    
- Cette fuite peut donner une mauvaise image du site et faire perdre la confiance des utilisateurs.
    

  

## 6. Actions : 
    

- Pour corriger ce problème il serait préférable d’utiliser des requêtes préparées, ça empêche de mettre du code SQL.
    
- Côté serveur, un fichier ou on vérifie que l’adresse email est bien une adresse valide.
    
- Caractères spéciaux  interdits pour les adresses email, pour éviter d’avoir des soucis pour les requêtes.
    
- Et enfin mettre en place une surveillance pour pouvoir voir les tentatives d’injection SQL et alerter les admins.
    

  

## 7. Evidences  :![[Pasted image 20251214211826.png]]