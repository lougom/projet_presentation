# Lou - Projet Persona

Lou est un assistant qui envoie une newsletter personnalisée par mail. Il est construit uniquement avec n8n. L'utilisateur discute avec Lou dans une page de chat, crée un compte, indique ses centres d'intérêt, puis reçoit une newsletter adaptée à l'heure qu'il a choisie.

## Contenu du dépôt

- Newsletter_Login.json : le workflow n8n complet (connexion, création de compte, recherche d'actualités, envoi de la newsletter).
- front/index.html : la page de chat.
- front/style.css : le style de la page.
- front/script.js : le code qui envoie les messages à n8n et affiche les réponses.

## Fonctionnement

Lou utilise deux tables : "sessions", qui indique où en est chaque conversation (connexion, création de compte ou accueil), et "preferences", qui contient les comptes et leurs préférences.

À chaque message de l'utilisateur, le Chat Trigger est appelé et la table sessions est lue. L'état de la session décide quel agent répond. Chaque parcours se termine par une fin : le workflow s'arrête, et le message suivant relance le Chat Trigger depuis le début.

1. Agent Connexion (état "connexion") : il comprend ce que veut l'utilisateur.
   - Se connecter : l'email et le mot de passe (haché) sont vérifiés. Si c'est bon, un message fixe confirme la connexion et la session passe à l'accueil. Si c'est invalide, le workflow attend 3 secondes, puis s'arrête.
   - Créer un compte : un message fixe annonce qu'une série de questions va être posée, et la session passe en "création de compte".
   - Simplement discuter : le modèle répond naturellement.
2. Agent Création de compte (état "création") : il pose les questions une par une (nom, prénom, email, mot de passe, hobbies, préférences de newsletter).
   - Si l'utilisateur veut juste discuter, il peut le faire.
   - Si l'email est déjà utilisé, la table sessions garde cet échec et le prompt système de l'agent est remplacé par une version qui demande de choisir un autre email.
   - Quand tout est valide, le compte et les préférences sont enregistrés (le mot de passe est haché avec un sel aléatoire, un jeton de désinscription est généré), le RGPD est rappelé (ce qui a été enregistré), un message est renvoyé et la session passe à l'accueil.
3. Agent Homepage (état "accueil") : l'utilisateur est connecté et peut demander ce qu'il peut faire.
   - Modifier ses informations (nom, prénom, heure de la newsletter, centres d'intérêt), tout sauf l'email et le mot de passe.
   - Modifier ses préférences de newsletter : un texte libre (sources à éviter, ton, couleurs, mise en forme…) lu par les agents Recherche et Style.
   - S'abonner ou se désabonner de la newsletter (colonne "Dabonnes"), sans supprimer son compte.
   - Recevoir une newsletter de test à son adresse, même s'il est désabonné (voir la partie 3).
   - Supprimer son compte, conformément au droit à l'effacement du RGPD : le compte et toutes les sessions qui lui sont attribuées sont supprimés.
   - Sinon, le modèle répond naturellement.
   - À chaque réponse, l'agent renvoie un statut qui décide de la suite : 0 conversation normale, 1 l'utilisateur quitte la page (la session revient à la connexion), 2 suppression du compte confirmée, 3 envoi d'une newsletter de test confirmé.
4. Agent Newsletter : il crée et envoie la newsletter personnalisée à l'heure choisie, aux utilisateurs abonnés, une seule fois par heure. Il est en réalité composé de plusieurs agents (recherche, mise en forme, style), décrits plus bas.

## Schéma du workflow

Les schémas s'affichent directement sur GitHub. Les flèches en pointillés représentent la fin d'un parcours : le message suivant de l'utilisateur relance le Chat Trigger.

### Partie 1 : chat, connexion, création de compte et accueil

```mermaid
flowchart TD
    A[Chat Trigger] --> B[Table sessions : lecture de l'état]
    B --> C{État de la session}
    C -->|connexion| D[Agent Connexion]
    C -->|création| E[Agent Création de compte]
    C -->|accueil| F[Agent Homepage]

    D --> D1{Intention}
    D1 -->|se connecter| D2[Email + mot de passe haché]
    D2 -->|valide| D3[Session : accueil + message de connexion réussie]
    D2 -->|invalide| D4[Wait 3 s]
    D1 -->|créer un compte| D5[Session : création + message de série de questions]
    D1 -->|discuter| D6[Réponse du modèle]
    D3 -.->|fin| A
    D4 -.->|fin| A
    D5 -.->|fin| A
    D6 -.->|fin| A

    E --> E1{Statut}
    E1 -->|discuter| E2[Réponse du modèle]
    E1 -->|question suivante| E3[Réponse au chat]
    E1 -->|email déjà utilisé| E4[Session : email refusé, prompt système modifié]
    E1 -->|terminé| E5[Création du compte et des préférences, message RGPD, session : accueil]
    E2 -.->|fin| A
    E3 -.->|fin| A
    E4 -.->|fin| A
    E5 -.->|fin| A

    F --> F1{Statut renvoyé par l'agent}
    F1 -->|0 : discuter, modifier ses infos, ses préférences ou son abonnement| F5[Réponse du modèle, mises à jour faites par les outils de l'agent]
    F1 -->|1 : quitter| F2[Session : retour à la connexion]
    F1 -->|2 : supprimer le compte| F4[Suppression du compte et de toutes ses sessions]
    F1 -->|3 : newsletter de test| F3[Envoi de la newsletter de test, voir la partie 3]
    F2 -.->|fin| A
    F3 -.->|fin| A
    F4 -.->|fin| A
    F5 -.->|fin| A
```

### Partie 2 : newsletter planifiée

Les utilisateurs sont servis un par un, en boucle. Une ligne est servie si son heure est l'heure actuelle, si elle est abonnée (Dabonnes) et si elle n'a pas déjà été servie (Envoyer est faux). Dès qu'un utilisateur est pris, Envoyer passe à vrai ; un déclencheur planifié, chaque minute, le remet à faux pour les utilisateurs dont l'heure n'est plus l'heure actuelle.

```mermaid
flowchart LR
    T[Planification : chaque minute] --> Z[Table preferences : Envoyer remis à faux hors de l'heure choisie]
    N[n8n Trigger : activation du workflow] --> U[Table preferences : prochain utilisateur à servir]
    W1[Attente 1 s] --> U
    U --> I{Utilisateur trouvé}
    I -->|non| W1
    I -->|oui| E[Envoyer passe à vrai]
    E --> A1[Agent Recherche 1 : Brave Search]
    A1 --> A2[Agent Recherche 2 : mise en JSON]
    A2 --> S[Agent Style]
    A2 --> X[Merge : contenu + style]
    S --> X
    X --> K[Code : mail HTML + lien de désinscription]
    K --> G[Gmail : envoi]
    G --> U
```

### Partie 3 : newsletter de test et désinscription

Newsletter de test : l'utilisateur la demande à Lou dans le chat (statut 3). Le mail est construit comme la newsletter planifiée, mais pour l'utilisateur connecté seulement, avec [TEST] dans l'objet. Elle ne change ni son abonnement ni ses préférences.

```mermaid
flowchart LR
    H[Agent Homepage : statut 3] --> P[Table preferences : ligne de l'utilisateur]
    P --> R1[Agent Recherche 1 : Brave Search]
    R1 --> R2[Agent Recherche 2 : mise en JSON]
    R2 --> S[Agent Style]
    R2 --> X[Merge : contenu + style]
    S --> X
    X --> K[Code : mail HTML de test]
    K --> G[Gmail : envoi]
    G --> M[Message de confirmation dans le chat]
```

Désinscription : le lien « Se désabonner » de chaque mail appelle le webhook /webhook/desabo avec le jeton de l'utilisateur. Sa colonne Dabonnes passe à faux et une page de confirmation s'affiche. Son compte et ses préférences sont conservés : il peut se réabonner en parlant à Lou.

```mermaid
flowchart LR
    L[Lien Se désabonner : /webhook/desabo?token=...] --> D[Table preferences : Dabonnes passe à faux pour ce jeton]
    D --> O[Page : Tu es désabonné]
```

### Rôle de chaque bloc

- Chat Trigger : reçoit les messages de la page front.
- Table sessions : mémorise où en est chaque conversation.
- Table preferences : stocke les comptes (mot de passe haché avec un sel), les préférences, l'abonnement (Dabonnes), le marqueur d'envoi (Envoyer) et le jeton de désinscription.
- Agent Connexion : accueille l'utilisateur, le connecte ou le dirige vers la création de compte.
- Agent Création de compte : récupère les informations, vérifie l'email et crée le compte.
- Agent Homepage : modifie les informations et les préférences de newsletter, abonne ou désabonne, lance une newsletter de test, ou supprime le compte (RGPD).
- Agent Recherche 1 : cherche des articles récents avec Brave Search, en texte brut.
- Agent Recherche 2 : transforme ces notes en JSON (thèmes, liens, résumés).
- Agent Style : choisit les couleurs, la police et la mise en page selon la demande de l'utilisateur.
- Merge : réunit le contenu et le style en un seul élément.
- Code : génère le mail HTML avec les liens, les ancres et le lien de désinscription.
- Gmail : envoie la newsletter (ou la newsletter de test).
- Planification, n8n Trigger et Attente : font tourner la boucle d'envoi et remettent Envoyer à faux.
- Webhook desabo : désabonne l'utilisateur quand il clique sur le lien du mail.

## Installation

1. Lancer n8n en local (http://localhost:5678).
2. Importer Newsletter_Login.json (menu Import from file).
3. Lancer le modèle (voir la section Modèle), puis renseigner les identifiants Brave Search et Gmail.
4. Créer les deux Data Tables, "sessions" et "preferences", avec les colonnes utilisées par le workflow. Pour sessions : session_id, Homepage, Register, Login, Stop, Email, Creation_Compte. Pour preferences : Email, nom, Prenom, Preferences (hobbies), Jour_de_la_newsletter (heure), preferences_newsletter, sel, hash (mot de passe haché), Dabonnes (booléen, abonné ou non), Envoyer (booléen, déjà servi pour l'heure en cours), Token (jeton de désinscription).
5. Dans les nœuds Code, vérifier que URL_DESABO correspond à l'adresse du webhook desabo (en local, http://localhost:5678/webhook/desabo ne fonctionne que depuis la machine qui fait tourner n8n). Publier ensuite le workflow.
6. Dans front/script.js, vérifier que WEBHOOK_URL correspond à l'adresse du Chat Trigger.
7. Ouvrir front/index.html dans un navigateur.

## Modèle

Le modèle de langage tourne en local avec llama.cpp (llama-server). Le modèle utilisé est Bonsai 9B, avec MTP (multi-token prediction). llama-server expose une API compatible avec celle d'OpenAI : dans n8n, les nœuds Chat Model sont donc des nœuds OpenAI Chat Model, dont la Base URL est l'adresse du serveur (par exemple http://localhost:8080/v1).

Le modèle étant petit, les prompts sont courts et simples, et chaque agent n'a qu'une seule tâche. Pour que les agents puissent appeler leurs outils.

## Données personnelles

Le workflow ne stocke que les informations nécessaires à la newsletter. Le mot de passe n'est jamais gardé en clair (haché avec un sel aléatoire). Chaque mail contient un lien de désinscription. Les identifiants (mots de passe, clés) ne doivent pas être publiés dans le dépôt : il faut les retirer du JSON avant de le partager.

## Équipe

Projet réalisé à Epitech dans le cadre du module Persona.