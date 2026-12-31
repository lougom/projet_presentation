

### 1. Méthodologie : 

* Alors grâce au challenge Database Schema, j’ai pu identifier l’adresse email de Bender : ![[Pasted image 20251219153817.png]]

* Cette étape est importante car la fonctionnalité “Forgot Password” nécessite un email valide.

* Je me rends dans :Login  Forgot Password, j’entre l’adresse email de Bender. ![[Screenshot from 2025-12-19 14-57-00.png]]

* L’application affiche alors sa question de sécurité : “Company you first work as adult” ![[Screenshot from 2025-12-19 15-31-35.png]]
* Et cette question fait référence à l’univers de Futurama, dont Bender est un personnage principal, du coup j’ai effectué une recherche OSINT sur https://futurama.fandom.com/wiki/Bender_Bending_Rodr%C3%ADguez et https://futurama.fandom.com/wiki/Suicide_Booth

* Et Futurama, Bender travaille pour la première fois dans une **cabine de suicide**, appartenant à l’entreprise Stop’n’Drop.

* Par la suite j'entre la réponse Stop'n'Drop, puis je choisis un nouveau mot de passe et le site  valide la réponse et autorise la réinitialisation.
* Le challenge est alors automatiquement validé.

### 2. Outils utilisés, sites etc.. : 

* OSINT Recherche d’informations publiques sur le personnage Bender dans l’univers de Futurama via https://futurama.fandom.com/wiki/Suicide_Booth , ces sources permettent d’identifier la réponse correcte à la question de sécurité.

* La fonctionnalité “Forgot Password” du Juice Shop repose sur un mécanisme classique : l’utilisateur doit répondre à une question de sécurité définie dans la base de données. Dans le cas de Bender, la question affichée est :  “Company you first work as adult" ca m'as permit de deviner la question.

### 3. Techniques : 

* Identification d'email : Grâce au challenge Database Schema, j’ai pu récupérer l’adresse email de Bender.

* En entrant l’email dans la page "Forgot Password", l’application affiche la question de sécurité associée au compte qui est : “Company you first work as adult”.

* Une recherche OSINT : j’ai effectué une recherche sur le personnage de Bender dans Futurama. On apprend que son premier “travail” en tant qu’adulte robot est dans une cabine de suicide, appartenant à l’entreprise fictive : Stop’n’Drop.

### 4. Vulnérabilité : 

* La question de sécurité basées sur des informations publiques.
* Réponse est trouvable via Internet.
* Mécanisme faible et facilement contournable.

### 5. Risques : 

* Compromission de comptes, n'importe qui peut réinitialiser le mot de passe d’un utilisateur en trouvant la réponse via OSINT.

* Usurpation d’identité, n'importe qui peut accéder au compte et agir à la place de l’utilisateur.

* Perte d’intégrité des données, n'importe qui peut modifier les informations sensibles.

* Perte de confiance des clients/utilisateurs.

### 6. Actions : 

* Supprimer les questions de sécurité.
* Utiliser un reset par email.
* Ajouter une authentification a deux facteurs pour réinitialisation de mot de passe.
* Limiter les tentatives a 3.
* Alerte en cas d'erreur de mot de passe au bout de 3 fois.

### 7. Evidences : 

![[Pasted image 20251219155811.png]]

