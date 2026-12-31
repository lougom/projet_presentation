> **Demo:** [Discord video](https://lougom.github.io/projet_presentation/demos/eliza/discord.mp4) · [Web video](https://lougom.github.io/projet_presentation/demos/eliza/web.mp4)

# AeroGuide : Le Chatbot d'Analyse de Vols

Développé par : L'Agence Flying to the Moon Statut : [versions 2]

  

# Introduction

*AeroGuide* est un assistant intelligent basé sur l'intelligence artificielle, conçu pour aider les utilisateurs à trouver et à analyser des informations pertinentes concernant les vols potentiels et les données de voyage. En résolvant le problème de la perte de temps dans la recherche d'informations de voyage, AeroGuide offre une réponse contextuelle et naturelle.

  

Ce bot fonctionne en se connectant à un modèle Ollama pour fournir des réponses naturelles et interactives, en traitant les données de manière implicite.

  

# Fonctionnalités Clés

Analyse Contextuelle : Comprend implicitement les requêtes des utilisateurs pour fournir des informations pertinentes sur les vols.

Interaction Naturelle : Répond aux questions de manière fluide et interactive via le modèle SLM.

Gestion de la Mémoire : Possède une fonction de mémoire conversationnelle.

Nettoyage de la Session : Permet à l'utilisateur de réinitialiser complètement la conversation avec la commande simple init.

Intégration Discord : Fonctionne comme un bot complet sur le serveur Discord.

# Technologies Utilisées

Langage : Python

Frameworks/Librairies : discord, python-dotenv

Modèle d'IA : gpt-oss:20b-Cloud dans Ollama (pour le traitement du langage naturel)

Configuration : .env (pour les clés secrètes)

Scripts : setup.sh (pour l'installation)

# Installation

Pour installer et configurer AeroGuide, suivez les étapes suivantes :

# Prérequis 
# Pour Windows  : 

Python 3.x installé.

Ollama installé et fonctionnel sur votre système.
Le modèle installé   (  gpt-oss:20b-Cloud  ) .

Un jeton d'accès Discord pour le bot.
Un serveur prêts à l'emploi sur discord avec le bot dessus.

Étapes d'Installation

## Clonez le dépôt & ( commande ) :

1) git clone [git@github.com:EpitechBachelorPromo2028/B-AIA-210-REN-2-1-eliza-4.git]

2) cd B-AIA-210-REN-2-1-eliza-4/project/chatbot

3) pip install -r requirements.txt

4) echo TOKEN_DOT = Replaced_with_your_Discord_token > .env 

5) ollama create AeroGuide -f ModelFile 

# Pour Linux : 

Python 3.x installé.

Un jeton d'accès Discord pour le bot.
Un serveur prêts à l'emploi sur discord avec le bot dessus.

## Clonez le dépôt & ( commande ) :

1) git clone [git@github.com:EpitechBachelorPromo2028/B-AIA-210-REN-2-1-eliza-4.git]

2)  cd B-AIA-210-REN-2-1-eliza-4/project

3)  ./setup.sh



Configuration du Jeton : Ouvrez le fichier .env et insérez votre jeton d'accès Discord (Bot Token) :

  
.env  dedans :  
* TOKEN_DOT = VOTRE_TOKEN_IC 



  

# Utilisation du Bot

Une fois installé, le bot est prêt à être utilisé sur votre serveur Discord.

  

Démarrer la Conversation

Interagissez avec le bot directement dans un canal Discord en posant vos questions sur les vols potentiels. L'intelligence du bot lui permettra de comprendre l'intention de votre requête.

  

Exemple d'utilisation :

```txt
1. ### pro99744 
    
    coucou ca va ?
    
2. ### AeroGuideAPP 
    
    Salut ! Je vais bien, merci.  
    Quelles est ta ville de départ pour ton vol ?
    
3. ### pro99744 
    
    Paris Tokyo
    
4. ### AeroGuideAPP
      
    Je vois que tu veux partir de Paris en direction de Tokyo.  
    Nous disposons d’une offre disponible :  
    
    - Compagnie : Air France
    - Date de départ : 7 juin 2026
    - Durée : 14 h
    - Prix : 400 €
    - Lien : https://wwws.airfrance.fr
    
    Dis‑moi si tu souhaites réserver cette date ou si tu préfères une autre date ou une classe différente
```

  

Réinitialiser la Mémoire

Pour effacer toute la mémoire de la conversation et commencer une nouvelle session contextuelle, utilisez la commande suivante directement dans le chat :
### init

# Contribution

Nous accueillons les contributions ! Si vous souhaitez améliorer AeroGuide, n'hésitez pas à soumettre vos suggestions ou à contribuer au code.

  


# Créateurs

## Louis Gomard
## Tarek Boutaaloult
