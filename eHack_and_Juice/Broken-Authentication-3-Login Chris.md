

### 1. Méthodologie : 

* J’ai commencé par résoudre le challenge Database Schema (niveau 3), ce challenge expose la structure interne de la base de données, y compris les tables liées aux utilisateurs en analysant ces informations, j’ai pu retrouver l’adresse email de Chris![[Screenshot from 2025-12-18 15-05-17.png]]
* Une fois l’adresse email récupérée, je me suis rendu sur la page de connexion du Juice Shop.
* J’ai ensuite tenté différentes approches pour accéder à son compte, comme une méthode d’injection que j’avais déjà utilisée dans d’autres challenges m’a permis de confirmer que le compte de Chris n’était pas réellement supprimé.
```SQL
"email : chris.pike@juice-sh.op'-- 
 mot de passe : 1234 "
```

![[Screenshot from 2025-12-18 15-10-14.png]]


### 2. Outils utilisés, sites etc.. :

* Burp Suite pour le Challenge Database Schema que j'ai utilisé pour récupérer l’adresse email de Chris.


### 3. Techniques : 

* Analyse de schéma de base de données.
* Test d’accès à un compte censé être supprimé.

### 4. Vulnérabilité : 

* Type : non respect du RGPD.
* Composant : gestion des utilisateurs.
* Sévérité : Élevée.

### 5. Risques : 
* Violation du RGPD.
* Compromission de données personnelles.
* Perte de confiance  des utilisateurs.
* Accès non autorisé à un compte censé être supprimé.

### 6. Actions : 
* Implémenter une suppression réelle des comptes.
* Désactiver immédiatement les identifiants après une demande d’effacement.
* Ajouter un mécanisme de purge automatique des données. 

### 7. Evidences : 

![[Pasted image 20251218152303.png]]