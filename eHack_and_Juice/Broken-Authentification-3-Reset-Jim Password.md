
### 1. Méthodologie : 

* Pour commencer, j’ai résolu le challenge Database Schema (niveau 3). Ce revèle la structure interne de la base de données, y compris les tables liées aux utilisateurs, mail etc... En analysant ces informations, j’ai pu retrouver l’adresse email de Jim jim@juice-sh.op, ce qui constitue la première étape nécessaire pour tenter une réinitialisation de mot de passe de Jim.![[Screenshot from 2025-12-19 13-04-03.png]]

* Cette approche est similaire à celle que j'avais utilisé pour le challenge GDPR Data Erasure avec Chris pour son adresse mail.

* Je sais aussi que Jim est une référence directe à James Tiberius Kirk, le capitaine iconique de Star Trek.
* Je suis donc aller sur https://fr.wikipedia.org/wiki/James_Tiberius_Kirk pour chercher des informations sur lui.

* Sur cette page de wikipedia, j'ai trouvé son père : George Kirk, sa mère : Winona Kirk son frère : George Samuel Kirk (qu'on appelle souvent  Samuel).

* Et personellement je sais que les mots de passe dans la vrai vie sont souvent basés sur un prénom de parent, prénom de frère ou sœur, date de naissance ou un nom important dans la vie de la personne comme pour Amy par exemple.![[Pasted image 20251219134252.png]]
* Et utilisant cette logique, j’ai testé plusieurs prénoms liés à la famille de Jim.

 * Et en utilisant cette logique, j’ai testé plusieurs prénoms liés à la famille de Jim Kirk, et en essayant Samuel, le prénom de son frère, la réinitialisation du mot de passe a fonctionné.
 ![[Pasted image 20251219135850.png]]


### 2. Outils utilisés, sites etc.. : 

* Challenge Database Schema pour récupérer l’adresse email de Jim.

* Wikipedia, https://fr.wikipedia.org/wiki/James_Tiberius_Kirk pour obtenir des informations permettant de deviner un mot de passe plausible.

* OSINT (Open Source Intelligence) une recherche d’informations publiques pour deviner un mot de passe basé sur la vie du personnage.


### 3. Techniques : 

* OSINT (Open Source Intelligence) recherche d’informations publiques sur Jim Kirk afin d’identifier des éléments importants pouvant servir de mot de passe.

* Utilisation du challenge Database Schema pour retrouver l’adresse email de Jim dans la structure interne de la base.

* Deviner un mot de passe basé sur des informations personnelles Test de prénoms liés à la famille de Jim Kirk, en se basant sur la logique que les utilisateurs choisissent souvent des mots de passe liés à leur entourage.


### 4. Vulnérabilité : 

* Type : Mauvaise pratique de mot de passe.
* Composant : Mécanisme de réinitialisation de mot de passe.
* Sévérité : Élevée

### 5. Risques : 

* Mot de passe devinable via OSINT.
* Compromission de compte.
* Faible sécurité du mécanisme de reset.
* Risque d’usurpation d’identité.
* Risques d'obtention d'information personnelles.

### 6.Actions : 

* Interdire les mots de passe basés sur des informations personnelles.
* Ajouter une vérification forte lors du reset ( token, email)
* Avertir les utilisateurs sur les risques liés aux mots de passe faibles.
* Authentification a deux facteurs.(email ou tel).

### 7. Evidences : 

![[Pasted image 20251219140848.png]]