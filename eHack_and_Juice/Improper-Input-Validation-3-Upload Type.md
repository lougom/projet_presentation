

### 1. Méthodologie : 

* Premièrement je me suis rendu sur le site https://ctf.juice.cyber.epitest.eu/#/complain et sur l'onglet à gauche j'ai selectionner "complaint" :  ![[Pasted image 20251217094819.png]]
* Après avoir selectionner cet onglet nous devons sur cette page https://ctf.juice.cyber.epitest.eu/#/complain : ![[Pasted image 20251217095126.png]]
* Une fois ici on peut mettre le message qu'on souhaite, mais pour mettre un fichier j'ai choisis un fichier PDF : ![[Pasted image 20251217095330.png]]
* Avant d'appuyer sur submit, je dois d'abord me rendre sur Burp Suite et allumer l'intercepteur  :![[Pasted image 20251217095500.png]]
* Une fois l'intercepteur allumer, je dois recevoir une requête "POST" : ![[Screenshot from 2025-12-17 09-55-46.png]]
* Une fois la requête intercepter, on selectionne cette requête et on l'envoi au Repeater CTRL R : ![[Screenshot from 2025-12-17 10-04-40.png]]
* Dans le repeater on modifie le filename qui passe de filename="test.pdf" à filename="test.jpg" pourquoi jpg car on veut remplacer le format du fichier pour passer d'un fichier PDF à un fichier JPG. 

* Je remplace aussi le Content-Type: application/pdf par Content-Type: application/jpeg![[Pasted image 20251217101025.png]]
* La prochaine étape est de supprimer toutes les lignes rouges à partir de %PDF-1.4 jusqu'à la dernière ligne : ![[Screenshot from 2025-12-17 10-12-44.png]]
* On va venir mettre d'autres lignes d'un fichier JPG ouvert avec le BlocNote, TextEditor sur Ubuntu.
* Après avoir trouver votre image jpg et ouvert sur le BlocNote/TextEditor , on vient selectionner toutes les lignes avec un CTRL A pour tout selectionner, et un CTRL C pour copier ces lignes : ![[Screenshot from 2025-12-17 10-16-48.png]]
* Je colle ces lignes la ou y'avait les lignes que j'avais supprimé : ![[Screenshot from 2025-12-17 10-20-16.png]]
* Et j'appuie sur "Send" sur Burp Suite. 


### 2. Outils utilisés, sites etc.. : 

* J'au utilisé ce site https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/MIME_types il m'a permis de comprendre comment fonctionne les fichiers et pourquoi un fichier peut être accepté même si son contenu ne correspond pas réellement à son extension.

* Ce site aussi https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload m'a permis de comprendre les risques liés aux uploads mal vérifiés et comment certaines applications se basent uniquement sur l’extension du fichier.

* J'ai regardé aussi ce site ou se trouve une vidéo https://portswigger.net/burp/documentation/desktop/tools/proxy/intercept-messages ou on observer la requête d’upload et vérifier ce que l’application envoie réellement.

* Et j'ai aussi quelques connaissances apprise. 

### 3. Techniques : 

* Manipulation de type de fichier.
* Renommage d'extension.
* Test de validation côté client / côté serveur

### 4. Vulnérabilité : 

* Type : Mauvaise validation du type de fichier.
* Composant : Fonction upload.
* Sévérité : Élevée surtout pour des GE.

### 5. Risques : 

* Upload des fichiers non autorisés.
* Possibilité d'envoyer des fichiers dangereux si le serveur ne vérifie pas correctement. 
* Perte de contrôle sur un contenu stocké par le site Juice-Shop.

### 6. Actions : 

* Vérifier le type de fichier côté serveur.
* Limiter les extentions autorisées. 
* Empêcher le renommage simple d'un fichier pour contourner la validation.
* Mettre en place un anti-virus qui analyse les uploads sensibles. 

### 7. Evidences : 

![[Screenshot from 2025-12-15 10-57-46.png]]


