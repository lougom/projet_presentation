# Login Jim

(Broken Authentication – Niveau 3)

---

## 1 Objectif du challenge

Objectif : **se connecter au compte utilisateur Jim** sans connaître son mot de passe,
en exploitant une faille d’authentification côté serveur.

---


## 2 Identification de l’utilisateur Jim

En parcourant les reviews des différents produits,
ces dernières affichent automatiquement l'email de leur utilisateur.
![[Pasted image 20251214121540.png]]

Après exploration, l’email suivant a été identifié :

Email cible :
jim@juice-sh.op

---


## 3 Analyse du formulaire de login

Le formulaire de connexion demande :
- Email
- Password

Aucune validation côté client ne bloque les caractères spéciaux
dans le champ Email.

Hypothèse :
La requête SQL backend concatène directement l’email fourni.

---

## 4 Hypothèse d’attaque

Utiliser une injection SQL pour :
- Valider l’utilisateur sur l’email
- Ignorer complètement la vérification du mot de passe

```SQL
"sql": "SELECT * FROM Users WHERE email = '**' AND password = '**'
```

Le commentaire SQL " ' " Permet de sortir du cadre de la commande SQL et les caractères "--" 
permet d’ignorer la suite de la requête, soit la saisie du mot de passe.

---

## 5 Exploitation

Champ Email :
jim@juice-sh.op'--

Champ Password :
(peu importe la valeur)

Effet :
- Le guillemet ferme la chaîne SQL
- Le "--" commente la condition sur le mot de passe
- Le serveur valide uniquement l’email
![[Pasted image 20251214121328.png]]

---

## 6 Résultat

Connexion acceptée avec succès.
La session est ouverte en tant que Jim.

Message affiché par l’application :
"You successfully solved a challenge: Login Jim"


![[Pasted image 20251214121231.png]]
![[Pasted image 20251214121946.png]]

---

## 7 Vulnérabilité exploitée

Type :
Broken Authentication

Sous-type :
Injection SQL (bypass d’authentification)

Cause :
- Absence de requêtes préparées
- Entrées utilisateur non filtrées
- Logique d’authentification côté serveur vulnérable

---

## 8 Impacts potentiels

- Connexion non autorisée à des comptes utilisateurs
- Compromission totale des données personnelles
- Enchaînement possible avec d’autres attaques
  (panier, paiement, reviews, administration)

---

## 9  Mesures correctives recommandées

- Ne jamais concaténer les entrées utilisateur en SQL
- Valider strictement les champs email/password
- Journaliser les tentatives d’authentification anormales

---

## 10 Évidence

- Capture de la review contenant l’email de Jim
	![[Pasted image 20251214121457.png]]

- Capture du formulaire de login avec l’email injecté
	![[Pasted image 20251214121328.png]]
	
- Capture du message de succès du challenge
	![[Pasted image 20251214121303.png]]
	
- Capture du login
	
	![[Pasted image 20251214121923.png]]
