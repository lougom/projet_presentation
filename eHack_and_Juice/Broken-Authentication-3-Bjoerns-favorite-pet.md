Bjoern’s Favorite Pet :

  

### 1. Méthodologie : 
    

- J’ai premièrement exploser les fichiers sensible en mettant dans l’URL `/ftp` : [https://ctf.juice.cyber.epitest.eu/ftp](https://ctf.juice.cyber.epitest.eu/ftp)
    
- J’ai trouvé diverses données, mais je n’ai pas trouvé ce que je cherchais, j’ai par la suite parcourue les différents produits sur la page et j’ai regardé  tout les review de chaque produit et j’ai finalement trouver l’adresse email de Bjoern, bjoern@owasp.org
    
- J’ai donc utilisé l’adresse email pour réinitialiser le mot de passe mais il me fallaitl’animal favori de Bjoern’s, j’ai trouvé une vidéo de 42 min où il présente le site juice-shop et il déclare qu'il a un chat de famille nommé Zaya, qui est la réponse à la question secrète pour réinitialiser son mot de passe.

  ![[Pasted image 20251215103759.png]]
### 2. Outils utilisés, sites etc.. :
    

- [https://www.youtube.com/watch?v=Lu0-kDdtVf4](https://www.youtube.com/watch?v=Lu0-kDdtVf4) 4 min 30 sec ou j’ai trouvé l'information du nom de son chat.

- J’ai aussi utilisé un site qui donne des pistes pour comprendre.
    
- [https://help.owasp-juice.shop/part2/broken-authentication.html](https://help.owasp-juice.shop/part2/broken-authentication.html) ce site m'a permis de comprendre.
    

  

### 3. Techniques : 
    

- Récupération d’une adresse mail via un produit posté sur le site voir image en dessus. 
    
- Récupération d’un mot de passe via une présentation/vidéo du site Juice-Shop.
    

  

### 4. Vulnérabilité : 
    

- Accès à des données sensibles.
    
- Information dévoilée à travers le site et dans une vidéo de présentation et dans le site Juice-Shop.
    

### 5. Risques : 
    

- Usurpation d'identité.
    
- Exploration d’un compte et de données personnelles.
    
- Une perte de confiance des utilisateurs.
    

  
  
  
  

### 6. Actions : 
    

- Supprimer l’adresse mail qui est affichée via un produit dans le site ( review ).
    
- Mettre en place une authentification + forte, authentification à deux facteurs par exemple. 
    
-  Réinitialisation de mot de passe uniquement avec un code envoyé via un numéro de téléphone ou adresse mail.
    
- Éviter les questions de sécurité basées sur des informations publiques.
    

  

### 7. Evidences : ![[Pasted image 20251216223757.png]]
    

