
### 1. Méthodologie : 

* Le but de ce challenge est de comprendre comment l'application gère la taille maximale des fichiers uploadés. 

* Comme j'avais déjà fait le challenge Upload Type, j’ai remarqué que l’upload se fait au même endroit, avec la même interface.

* Pour ce challenge, l'objectif est simplement d'envoyer un fichier plus gros que 100 Ko, car le site Juicd-Shop impose normalement une limite.

* J'ai donc créé un fichier volontairement plus lourd : ![[Pasted image 20251217121336.png]]

* J’ai ensuite uploadé ce fichier dans la même interface que pour Upload Type. Le site Juice-Shop a accepté le fichier, ce qui valide le challenge

* Cela montre que la verification de la taille du fichier est soit mal configurée soit contournable selon la manière dont le site Juice-Shop traite l’upload.



### 2. Outils utilisés, sites etc.. :

* https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/MIME_types ce site m'a permis de comprendre comment un fichier est identifié et envoyé au serveur.

* Sinon j'ai validé le test assez facilement car il été similaire au challenge Upload Type. 

### 3. Techniques : 

* Upload un fichier dépassant la limite imposée.
* Compréhension de la gestion de la taille de fichier côté client/côté serveur.
* Test validation de taille 

### 4. Vulnérabilité : 

* Type : mauvaise gestion de la taille des fichiers uploadés.
* Composant : fonction d'upload.
* Sévérité : Moyenne à élevée ( selon le contexte ).

### 5. Risques : 

* Saturation du stockage du serveur.
* Acceptation de fichiers lourds, peuvent contenir donc des malwares.
* Perte de contrôle sur les ressources du serveur.

### 6. Actions : 

* Vérifier la taille du fichier côté serveur et pas seulement côté client.
* Rejeter automatiquement les fichiers dépassant la limite.
* Mettre en place une limite stricte dans la configuration du serveur.
* En cas d'uploads suspects, alerte côté serveur.

### 7. Evidences : 

![[Screenshot from 2025-12-15 10-57-46 1.png]]