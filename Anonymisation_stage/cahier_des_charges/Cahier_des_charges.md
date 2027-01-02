## Cahier des charges

### 1) le besoin / Pourquoi ce besoin 

> Comprendre les lois juridiques qui entourent ce dernier si cela est nécessaire

---
### 2) Envie & Contraintes

> Qu'est ce que veut réellement le client? Par quoi on est limité? 
> Comment devrait fonctionner la chose (ex : Outil produit Architecture  ... ) qui demande .

---
### 3) Schéma d'utilisation

---

### 4) La vu d'ensemble sur l'existant

1. S'il existe déjà un outil répondant à ce besoin, proposer ce dernier, citer les sources.
2. Si aucun outil est trouvé se préparer à le fabriquer.
3. Choix de l'outil final.
4. Schéma de l'utilisation et du jeu de données de l'outil.

---
### 5) Autre proposition
---
### 6) Potentiel planning

> Qu'est ce qui est important à faire au plus vite par ordre décroissant 

### 7) Autre information supplémentaire

---
---

## Cahier des charges rempli 

### Comprendre le besoin / Pourquoi ce besoin

>   Un cabinet de psychologie est venu nous voir dans l'optique bien précis de passer moins de temps, dans l'administration. Pour cela, ils nous ont demandé des outils bien précis.
>   
>  Besoin Utilisateur : Les psychologues du cabinet passent trop de temps à synthétiser manuellement les dossiers patients pour se remettre en contexte avant chaque séance. Ils demandent l'implémentation d'un outil de résumé automatique de texte.
>
> Objectif  : Transformer les notes de séance en rapports synthétiques pour faciliter la prise de connaissance rapide du dossier patient et optimiser l'enchaînement des consultations
>  
>  Le deuxième outil servirait à **anonymiser ces rapports** pour ensuite les mettre dans une intelligence artificielle sans se soucier de la souveraineté des données.
>  Sans doute pour affiner ses choix de séances futures et avoir un œil nouveau sur le patient.
>
> Le 3e outil serait un outil de transcription.
> Permettant alors aux psychologues d'être cent pourcent présents avec le patient, sans avoir la contrainte de prise de note.

---
### Envie & Contraintes

Ils nous ont donné quelques contraintes sois :
1. Les outils doivent respecter la souveraineté des données.
2. Il demande une utilisation d'intelligence artificielle de préférence suisses.
3. Le prix est un facteur important pour eux [Le moins cher et le mieux].
4. Il y a une précision sur le fait que ça soit un cabinet médical.
	1. Installation facile des outils.
	2. Robustesse.
		1. Gestion des erreurs si outil locale.
		2. Plan d'abonnement pas trop contraignant.
		3. Contact dans l'entreprise facile.


---

### Schéma d'utilisation

```mermaid
graph TD
    A[Début d'une consultation] 
    
    B[Lancement par le psychologue de la transcription]
	A-->B
	
	C[Fin de la consultation]
    B-->C
    
    D[Vérification par le psychologue de la transcription]
    C-->D
    
    E[Lancement en parallèle de l'outil d'anonymisation de texte, par le psychologue]
    C-->E
    
    F[Relecture du dossier patient, anonymisé]
    E-->F
    
    G[Stockage du dossier patient]
    F-->G
    D-->G
    
 
    H[Utilisation d'une intelligence artificielle extérieure du dossier patient anonymisé]
    G-->H
    
```


---

### La vu d'ensemble sur l'existant

#### 1e outil (Résumé de texte)
##### Quelles sont les lois juridiques si il y en a.

Si l'anonymisation du texte est faite préalablement, aucune loi n'est nécessaire. Sinon, voici ce qui s'applique :

> Pour l'outil de résumé de texte
> D'après la source [boucoupsy.fr](https://boucoupsy.fr/article/rgpd-psychologue) Un psychologue ne doit pas divulguer publiquement  

**Tout élément permettant l'identification du patient** de manière directe ou indirecte est concerné par ce dispositif : nom, prénom, date de naissance, adresse, numéro de sécurité sociale, numéro de téléphone, adresse e-mail, photographies, vidéos, enregistrements vocaux, etc.

> On peut donc conclure que si le processus de résumer ou d'anonymisation fait par les logiciels (X) ne respecte pas la confidentialité, cela devient dangereux en termes de souveraineté des données.

Ces règles s'appliquent sur toute l'Union européenne, y compris la Suisse.
Pour ce qui est du point de vue des stockages de données, voici un extrait du texte.

**Peut-on garder les dossiers psychologiques des patients sur les clouds américains (Apple, Google, Microsoft) ?**

Le règlement général sur la protection des donnée est conçu pour protéger la vie privée de chacun au sein de l'Union Européenne. Bien que les États-Unis prévoient certaines dispositions visant un objectif similaire, ils ne respectent pas les obligations précises du RGPD. Les informations personnelles stockées sur les cloud américains comme Google Drive, Apple iCloud ou Microsoft OneDrive peuvent, par exemple, être consultées par les services de renseignements américains s'ils en font la demande (voir [cet article](https://www.nextinpact.com/article/44419/health-data-hub-sombre-diagnostic-dr-cnil)).

> On peut donc conclure qu'il vaut mieux utiliser des cloud européens.


##### La vu d'ensemble sur l'existant 
| Nom du logiciel           | Decopy.ai                                                                                                                   | Lumo (Proton)                                                                                                                                                                                                                                           | Ollama                                                                                                                                                 | Euria (Infomaniak)                                                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source                    | [decopy.ai](https://decopy.ai/)                                                                                             | [lumo.proton.me](https://lumo.proton.me/about)                                                                                                                                                                                                          | [ollama.com](https://ollama.com/)                                                                                                                      | [euria.infomaniak.com](https://euria.infomaniak.com/)                                                                                                                                                                                |
| Prix par mois             | 0$ (Free) à 29.99$                                                                                                          | Gratuit / Lumo Plus (CHF 9,99p)<br><br>- Discussions illimitées<br>    <br>- Historique étendu du chat<br>    <br>- Projets illimités<br>    <br>- Téléverser plusieurs fichiers et fichiers volumineux<br>    <br>- Favoris illimités dans le chat<br> | Gratuit (Usage local)                                                                                                                                  | Gratuit                                                                                                                                                                                                                              |
| Données stockées          | Oui : Très certainement flou sur la politique de confidentialité [Voir About](https://decopy-ai.com/about-us/)              | Oui : Historique chiffré (Zero-access). [Voir Privacy](https://proton.me/support/lumo-privacy)                                                                                                                                                          | Non (Local) / Oui (Cloud) : Transitoire.<br> ([politique de confidentialité](https://ollama.com/privacy))                                              | Oui : Stockées en Suisse dans des datacenters sécurisés. [Politique de confidentialité](https://www.infomaniak.com/fr/cgv/politique-de-confidentialite)<br>[Autre politique de confidentialité](https://www.infomaniak.com/fr/euria) |
| Données utilisées pour IA | Probablement : Politique floue. [Voir Extension](https://decopy.ai/extension-privacy-policy/)                               | Non : Engagement explicite. [Voir Privacy](https://proton.me/support/lumo-privacy)                                                                                                                                                                      | Non : Pas de collecte de donner dans le cloud car transitoire. Juste pour l'inférence.  ([politique de confidentialité](https://ollama.com/privacy))   | Non : [Chart très forte](https://www.infomaniak.com/fr/euria) Infomaniak garantit que vos données ne servent pas à entraîner les modèles.                                                                                            |
| Quelle IA                 | Modèle propriétaire.                                                                                                        | Modèles Open Source (Nemo, OLMO 2, etc.).                                                                                                                                                                                                               | Large choix de modèles Open Source (Llama 3, etc.).                                                                                                    | Divers modèles (Mistral, Llama 3.1, etc.) selon le choix.                                                                                                                                                                            |
| Précision                 | Variable.                                                                                                                   | Haute (modèles optimisés).                                                                                                                                                                                                                              | Dépend du modèle choisi.                                                                                                                               | Haute (dépend du modèle sélectionné).                                                                                                                                                                                                |
| Installation              | Aucune (Web).                                                                                                               | Aucune (Web / App).                                                                                                                                                                                                                                     | Oui (Installation locale).                                                                                                                             | Aucune (Web).                                                                                                                                                                                                                        |
| Plateforme multi-outils   | Oui : Résumé, détection, humaniseur.                                                                                        | Non : seulement plateforme pour inférence.                                                                                                                                                                                                              | Non : seulement plateforme pour inférence.                                                                                                             | Non : seulement plateforme pour inférence.                                                                                                                                                                                           |
| Description               | Outils de rédaction et détection de contenu IA.                                                                             | Assistant IA privé et sécurisé par Proton.                                                                                                                                                                                                              | Solutions pour faire tourner des LLM locales ou (cloud privilégiés).                                                                                   | Plateforme d'IA souveraine suisse offrant un accès à plusieurs modèles LLM.                                                                                                                                                          |
| Position des datacenters  | États-Unis (probablement).                                                                                                  | Suisse / Europe.                                                                                                                                                                                                                                        | Local (PC) ou Cloud Américain.                                                                                                                         | Suisse (Genève).                                                                                                                                                                                                                     |
| Toto                      | 3 Seul :<br><br>Installation,<br>Plateforme multi-outils,<br>Précision.<br><br>Répondre correctement au cahier des charges. | 4.5 Seul :<br><br>Données stockées,<br>Données utilisées pour IA,<br>Précision,<br>Installation,<br>(Position des datacenters 0.5).<br><br>Répondre correctement au cahier des charges.                                                                 | 4 Seul :<br><br>Données stockées,<br>Données utilisées pour IA,<br>Précision,<br>Installation,<br><br><br>Répondre correctement au cahier des charges. | 5 Seul :<br><br>Données stockées,<br>Données utilisées pour IA,<br>Précision,<br>Installation,<br>Position des datacenters.<br><br>Répondre correctement au cahier des charges.                                                      |


#####  Idée d'outils à créer 

Sur la base du projet [github](https://github.com/yunesghasempour/local-LLM-summarizer), l'idée était de créer un script Python avec une fonctionnalité de _drag and drop_. Ce script serait connecté à Ollama pour utiliser un modèle doté d'un prompt système optimisé pour le résumé de texte.

Le modèle envisagé était [Apertus-8B](https://apertvs.ai/docs/guides/ollama/) (modèle suisse de 8 milliards de paramètres, 5,1 Go). Cependant, les ressources matérielles se sont avérées insuffisantes pour faire tourner ce modèle efficacement. De plus, ne s'agissant pas d'un modèle de type "thinking", la précision des réponses restait insuffisante. 

#####  Autre option

1.  Favoriser la création d'un outil d'anonymisation pour ensuite envoyer le rapport anonymiser à une IA de préférence Suisse qui serait capable d'en faire un résumé. Euria (Infomaniak)

##### Choix définitif 

L'implémentation locale avec le modèle Apertus-8B ayant été écartés pour des raisons de ressources, nous avons opté pour la solution cloud Euria d'Infomaniak. Cette option, respectueuse du RGPD et basée en Suisse, satisfait la plupart des exigences du cahier des charges.
[Exemple d'utilisation pour un texte anonymis](anonymis-à-résumé)

##### Schéma de l'utilisation et du jeu de données de l'outil

>  Le [HTTPS](https://www.cloudflare.com/learning/ssl/what-is-https/) désigne une implémentation du chiffrement [TLS](https://www.cloudflare.com/fr-fr/learning/ssl/transport-layer-security-tls) en surcouche du protocole [HTTP](https://www.cloudflare.com/learning/ddos/glossary/hypertext-transfer-protocol-http/) utilisé par l'ensemble des sites web, ainsi que par certains autres services web. Tout site web qui utilise le HTTPS s'appuie donc sur le chiffrement [TLS](https://www.cloudflare.com/fr-fr/learning/ssl/transport-layer-security-tls). 

Voici le schéma qu'on peut donc conclure :


```mermaid
graph TD

A[L'utilisateur écrit le message]

B[L'utilisateur appuie sur Envoyer]

C[Le message est chiffré]

D[Le message est envoyé]

E[Le message arrive sur les serveurs Infomaniak]

F[Le message est déchiffré]

G[Le message est traité par le modèle IA<br/>utilisation CPU/GPU]

H[Le modèle génère une réponse]

I[La réponse est chiffrée]

J[La réponse est envoyée]

K[La réponse est reçue par le navigateur]

L[La réponse est déchiffrée]

M[La réponse est lisible par l'utilisateur]

N[Historique activé ?]

O[Conservation de l'historique selon les paramètres du service. <br> <br>  On ne sait pas si la donnée est stockée en brut ou est chiffré dans la base de données]

P[Suppression ou non-conservation de l'historique]

A-->B
B-->C
C-->D
D-->E
E-->F
F-->G
G-->H

H-->N

N-- Oui -->O
N-- Non -->P

O-->I
P-->I

I-->J
J-->K
K-->L
L-->M
```



---
---

#### 2e outil pour anonymiser un rapport
##### Quelles sont les lois juridiques si il y en a.

Toujours les mêmes lois juridiques que l'outil de résumé de texte. 
Voir au-dessus.

##### La vu d'ensemble sur l'existant 

| mon du logiciel           | CamoText                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source                    | [CamoText](https://camotext.ai/)                                                                                                                                                                                                                                                                                                                                   |
| Prix                      | International<br><br>Application de bureau en anglais, espagnol, français, allemand et italien<br><br>- Toutes les fonctionnalités de Pro<br>- Reconnaisseurs et interfaces anglais, espagnol, français, allemand et italien<br>- Paramètres utilisateur compatibles avec Pro<br>- Un seul bouton pour changer de langue<br>- Mises à jour gratuites pendant un an |
| Données stockées          | Non tout est hors ligne                                                                                                                                                                                                                                                                                                                                            |
| Données utilisées pour IA | Non tout reste sur l'ordinateur                                                                                                                                                                                                                                                                                                                                    |
| Précision                 | Sûrement précis                                                                                                                                                                                                                                                                                                                                                    |
| Installation              | Oui une application                                                                                                                                                                                                                                                                                                                                                |
| Plateforme multi-outils.  | Donc seulement de l'anonymisation                                                                                                                                                                                                                                                                                                                                  |
| Description               | [CamoText](https://camotext.ai/) Est une application pour anonymiser du texte elle a été dédiée pour ça.<br>                                                                                                                                                                                                                                                       |
| Position des datacenters  | Aucun tout est en local.                                                                                                                                                                                                                                                                                                                                           |



#####  Idée d'outils à créer 

1. Test d'implémentation locale pour l'anonymisation de données
	
	Dans le cadre de mes tests en environnement local, j'ai déployé le modèle Nemotron-3-Nano (4B, 2.8 Go) via Ollama. Afin de guider le modèle, j'ai configuré le prompt système suivant :
	
	_« Anonymise le texte suivant en remplaçant toutes les informations sensibles (Noms, Emails, Téléphones, IBAN, IP, Sécurité Sociale, Adresses) par des balises génériques comme [NOM], [EMAIL], [TEL], [BANQUE], [IP], [SSN], [ADRESSE]. Conserve la structure grammaticale de la phrase. »_
	
	Exemple de traitement :
	
	Input : `DOSSIER : PROJET CHIMÈRE (CLASSIFIÉ TOP SECRET) Date d'extraction : 22 Novembre 2023 Source : Serveur Backup BKP-SVR-09 / Cluster GENEVA-S2 PARTIE 1 : Interceptions de Courriels (Flux informel) De : Julian Vane (j.vane@chimera-biotech.test) À : Sarah Jenkins (s.jenkins@proton-mail.fake) Objet : Urgent : Transfert de fonds.`
	
	Output : `(DOSSIER : PROJET CHIMÈRE (CLASSIFIÉ TOP SECRET) Date d'extraction : [DATE] Source : Serveur Backup BKP-SVR‑09 / Cluster GENEVA‑S2 PARTIE 1 : Interceptions de Courriels (Flux informel) De : [NOM] ([EMAIL]) À : [NOM] ([EMAIL]) Objet : Urgent : Transfert de fonds.)`
	
	Analyse des résultats et limites : Bien que le résultat soit correct sur des extraits courts, plusieurs problèmes sont apparus lors de l'augmentation du volume de données. Le modèle a tendance à perdre en précision et à mal anonymiser certains segments lorsque le texte est trop long.
	
	Pour pallier ce problème, j'ai testé une segmentation du texte (limitation à trois phrases par génération). Toutefois, cette approche a révélé un nouveau goulot d'étranglement : la latence d'inférence. Avec un temps de traitement d'environ 4 secondes par génération, le processus devient prohibitif pour des sessions de travail prolongées.
	Sans compter la fluctuation de la puissance de l'ordinateur du particulier.


2. J'ai développé un script Python s'appuyant sur la librairie [GLiNER](https://github.com/urchade/GLiNER), un modèle généraliste et 
	léger de reconnaissance d'entités nommées (NER). Pour optimiser les résultats, j'ai fait évoluer ce choix vers [GLiNER 2](https://github.com/fastino-ai/GLiNER2), qui offre des performances accrues et un catalogue de modèles plus vaste. Cette seconde version s'est avérée plus simple à implémenter localement, nécessitant moins de code pour le chargement du modèle. J'ai ainsi pu expérimenter avec différentes variantes (modèles "lourds" pour une précision maximale ou "légers" pour la rapidité), constatant une amélioration nette de la précision des détections.
	
	La force majeure de ce modèle réside dans sa flexibilité : il permet de définir des labels personnalisés (lieux, noms, IBAN, mots de passe) sans nécessiter de réentraînement complexe. Les performances sont très probantes : le traitement d'une transcription audio d'une heure et douze minutes (soit environ 10 000 mots) a été réalisé en une minute et 48 secondes. L'outil permet également une gestion sélective des labels ; par exemple, il est possible d'exclure les dates de l'anonymisation principale pour les répertorier dans un tableau récapitulatif en fin de compte rendu.
	
	Auparavant, j'avais envisagé l'utilisation de la bibliothèque [Presidio](https://pypi.org/project/presidio-analyzer/). Cependant, cette solution s'est avérée insuffisante car elle repose sur des modèles optimisés pour le contexte américain. Malgré l'activation du support pour la langue française, la précision restait insuffisante. De plus, Presidio s'appuie largement sur des expressions régulières (Regex), une approche trop rigide : toute variation de format (par exemple, un numéro de téléphone écrit avec des points : `0.6.07...`) entraînait un échec de détection, rendant l'outil peu fiable face à la diversité des saisies humaines.


##### Schéma de l'utilisation et du jeu de données de l'outil
```mermaid
graph TD
a0["L'utilisateur lance l'application"]

a1["Un streamly en Python apparaît, indiquant que le modèle ( GLiNER 2 ) commence à charger dans la RAM"]
a0 --> a1

a2["L'utilisateur peut alors coller son texte"]
a1 --> a2

a3["A sa gauche il y a une barre où il peut choisir le seuil de confiance du modèle plus c'est proche de 1.00 plus c'est précis"]
a2 --> a3

a4["En dessous de ce curseur, l'utilisateur peut enlever certains labels, tels que la date ou les personnes. S'il veut éviter d'anonymiser certaines choses"]
a3 --> a4

a5["L'utilisateur a la possibilité de supprimer ou non des caractères pour améliorer grandement l'efficacité de l'anonymisation"]
a4 --> a5

a6["Il peut ensuite choisir le nombre de phrases qui seront traitées simultanément , minimum cinq. Plus on monte, plus il y a de chances que le modèle fasse des erreurs"]
a5 --> a6

```

##### Choix définitif 
Le choix définitif set porté sur le script avec [GLiNER 2](https://github.com/fastino-ai/GLiNER2). 
Ce dernier permet un traitement rapide, gratuit et local. [Voici un exemple](Texte_brut_vers_anonymisation)
#####  Autre option

1.  Anonymisez le texte via Une solution cloud Sécurisé à 100% Tel que Lumo ou Euria.


---
---


#### 3e besoin un outil de transcription 

##### Quelles sont les lois juridiques si il y en a

Toujours les mêmes lois juridiques que l'outil de transcription de texte. 
Voir au-dessus.

##### La vu d'ensemble sur l'existant 

| mon du logiciel           | OfflineTranscribe                                                                                                                                                                                                                                                  | Application dictaphone                                                                                                                                                                      | Vibe                                                                                      | Handy                                                           | Murmure                                   | API Euria                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source                    | [OfflineTranscribe](https://offlinetranscribe.de/)                                                                                                                                                                                                                 | [Apple Dictaphone](https://apps.apple.com/fr/app/dictaphone/id1069512134)                                                                                                                   | [Vibe](https://thewh1teagle.github.io/vibe/)                                              | [Handy](https://handy.computer/)                                | [Murmure](https://www.murmure.app/)       | [API Euria](https://developer.infomaniak.com/docs/api/post/1/ai/%7Bproduct_id%7D/openai/audio/transcriptions)                                                                                    |
| Prix par mois             | Licence nécessaire  <br>(1 an Utilisateur unique 49,99€)  <br>(3 ans Utilisateur unique 127€).  <br>  <br>(Licences multi-utilisateurs /  <br>Terminal Server  <br>  <br>De plus amples informations  <br>sur ces licences sont  <br>disponibles sur le site web). | 0€.                                                                                                                                                                                         | 0€                                                                                        | 0€                                                              | 0€                                        | CHF0.006 /minute                                                                                                                                                                                 |
| Données stockées          | Oui uniquement sur le PC.                                                                                                                                                                                                                                          | Oui héberger sur le téléphone.                                                                                                                                                              | Oui seulement sur le PC                                                                   | Oui uniquement sur le PC                                        | Oui uniquement sur le PC                  | Reste à confirmer                                                                                                                                                                                |
| Données utilisées pour IA | Non tout est local.                                                                                                                                                                                                                                                | Non tout est local sur le téléphone                                                                                                                                                         | Non Tout reste en local                                                                   | Non Tout reste en local                                         | Non Tout reste en local                   | Non                                                                                                                                                                                              |
| Quelle IA                 | Whisper.  <br>  <br>Whisper.cpp.  <br>  <br>Whisper.cpp BLAS.  <br>  <br>Whisper.cpp cuBLAS (Nvidia).  <br>  <br>Faster-Whisper.                                                                                                                                   | L'intelligence artificielle créée par Apple spécialisée pour la transcription.                                                                                                              | Whisper                                                                                   | Whisper (toutes tailles disponibles)                            | NVIDIA Parakeet **ou** Whisper            | [Whisper V3](https://www.infomaniak.com/fr/hebergement/ai-services/tarifs)                                                                                                                       |
| Précision                 | plus ou moins flexible en fonction du modèle.                                                                                                                                                                                                                      | Oui, très précis, entraîné uniquement pour les téléphones et un usage quotidien.                                                                                                            | Limitations observées (duplicatas textuels, réécritures multiples, désynchronisation SRT) | Dépend du modèle choisi                                         | Optimisé pour hardware modeste (Parakeet) | La précision très élevée le modèle vient de la famille Whisper.                                                                                                                                  |
| Installation              | Oui Application Desktop.                                                                                                                                                                                                                                           | Non application native sur téléphone.                                                                                                                                                       | Oui Application Desktop                                                                   | Oui Application Desktop                                         | Oui Application Desktop (Windows Store)   | nécessaire de mettre en place l'API                                                                                                                                                              |
| Plateforme multi-outils   | Non seulement transcription.                                                                                                                                                                                                                                       | Oui, application dédiée a de l'enregistrement audio et à de la transcription.                                                                                                               | Non seulement transcription                                                               | Non seulement transcription                                     | Non seulement transcription               | Possibilité de faire une plateforme multi-outils.                                                                                                                                                |
| Description               | Offline transcription est une application dédiée uniquement à la transcription Local.                                                                                                                                                                              | L'outil transcription d'Apple permet de transcrire des audios, possibilité de l'intégrer dans le cloud pour connecter les audios à différents appareils pour les récupérer plus facilement. | Transcription locale gratuite                                                             | Open-source, cross-platform, dictée temps réel au presse-papier | Privacy-first, modèle Parakeet optimisé   | [API Euria](https://developer.infomaniak.com/docs/api/post/1/ai/%7Bproduct_id%7D/openai/audio/transcriptions) Permet de transcrire des audios de haute qualité en utilisant les serveurs d'Euria |
| Position des datacenters  | Aucun data center purement local.                                                                                                                                                                                                                                  | Aucun data center purement local.                                                                                                                                                           | Aucun data center purement local                                                          | Aucun data center purement local                                | Aucun data center purement local          | En Suisse                                                                                                                                                                                        |
| Drag and drop fichier     | oui                                                                                                                                                                                                                                                                | oui                                                                                                                                                                                         | oui                                                                                       | **non** (micro + raccourci clavier)                             | **non** (micro uniquement)                | Possible                                                                                                                                                                                         |


##### Idée d'outils à créer 


Une autre piste envisagée consistait à implémenter un script Python dédié à la transcription audio, intégrant une fonctionnalité de glisser-déposer. Ce système permettrait de choisir entre plusieurs modèles de la famille Whisper (Tiny, Base, Small, Medium et Large), ainsi que l'intégration de NVIDIA NeMo pour optimiser la transcription.

Toutefois, l'analyse a révélé une contrainte majeure : bien que ces modèles occupent un espace de stockage réduit, ils exigent une puissance de calcul considérable lors de l'exécution. En conséquence, cette solution ne serait pas viable au regard des ressources matérielles disponibles sur le parc informatique.

Une autre idée consisterait à utiliser [l'API de Euria](https://developer.infomaniak.com/docs/api/post/1/ai/%7Bproduct_id%7D/openai/audio/transcriptions) permettrait de transcrire les fichiers audio au tarif de 0,006 CHF la minute, via le modèle [Whisper V3](https://www.infomaniak.com/fr/hebergement/ai-services/tarifs) et un script Python avec option de drag and drop le traitement de l'audio serait frais en Suisse.
Nécessité d'avoir un jeton d'accès.

#####  Autre option

possibilité d'utiliser un service cloud pour la transcription mais cela rendrait inutile l'anonymisation par la suite vu que toutes les données sensibles seraient déjà envoyées.

##### Choix définitif 

 Le choix final s'est porté sur l'application Vibe. Ce logiciel fonctionne intégralement en local, offrant ainsi à l'utilisateur une liberté totale d'utilisation, sans contrainte de lieu ni de volume. Malgré la complexité des modèles utilisés, la transcription s'avère rapide. Enfin, la confidentialité des données est garantie, puisque l'intégralité des informations reste stockée sur le poste de l'utilisateur. [Exemple d'un audio de 8 minutes ](Audio_transcrit_RTX4070)

##### Schéma de l'utilisation et du jeu de données de l'outil


```mermaid
graph TD
    A0["L'utilisateur commence une transcription audio Lors du début de la consultation"]

    A1["Lors de la fin de la consultation, l'utilisateur arrête l'enregistrement. Ce dernier est enregistré <br> localement sur la machine"]
    A0 --> A1

    A2{"Drag and drop sur l'application Vibe"}
    A1 --> A2

    B0["L'utilisateur appuie sur le bouton transcription dans l'application Vibe"]
    A2 -- Oui --> B0

    B1["L'utilisateur attend tranquillement que la transcription soit finie. <br>Durée estimée : 5 minutes pour une RTX 4070"]
    B0 --> B1
    B2{"L'utilisateur vérifie rapidement que l'audio est bien transcrit <br> doublons, mot manquant"}
    
    
    D0["L'utilisateur remarque qu'il y a des doublons dans la transcription"]
    B2 -- Mal transcrit --> D0
    
    D1["Il vérifie si les parties de ces doublons manquants sont importants"]
    D0 --> D1
    D2["Si ces derniers étaient importants, il peut alors réécrire en se souvenant de la consultation. Réécrire les petites parties manquantes importantes"]
    D1 -->D2
    
    E0["L'utilisateur peut passer à l'étape suivante de l'anonymisation. Ou stocker le texte sur sa machine"]
    B2 -- Bien transcrit --> E0
    
    B1 --> B2
    C0["L'utilisateur stocke l'audio sur sa machine pour le transcrire plus tard"]
    A2 -- Non --> C0

```


---

### Autre proposition.

| Nom du logiciel           | Diagnotes.ai                                                                                                                                         |                                                                                                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source                    | [app.diagnotes.ai](https://www.diagnotes.ai/)                                                                                                        | [tandemhealth.ai](https://tandemhealth.ai/fr/produit/scribe-medical-ia)                                                                                                                                        |
| Prix par mois             | 89 CHF / mois ($\approx$ 94,30 €)                                                                                                                    | $\approx$ 150 CHF / mois (tarif dégressif selon le nombre d'utilisateurs)                                                                                                                                      |
| Données stockées          | Oui : Stockées en Suisse (Dossiers, notes et facturation).<br>[Voir la politique de confidentialité](https://www.diagnotes.ai/legal#confidentialite) | Oui : Notes (30 jours par défaut). Audio : Jamais stocké (transcription directe).<br>[Voir la politique de confidentialité](https://tandemhealth.ai/fr/legal/politique-de-confidentialite)<br>+ Appelle visio. |
| Données cryptées          | Non spécifié                                                                                                                                         | Oui : AES 256 (repos) et TLS 1.2 (transit).                                                                                                                                                                    |
| Données utilisées pour IA | Non (précisé dans la politique de confidentialité).                                                                                                  | Non (pas de deep learning sur les données patients).                                                                                                                                                           |
| Quelle IA                 | Non spécifié                                                                                                                                         | Modèles propriétaires dans la cinquantaine de modèles conçus par une équipe de +60 médecins.                                                                                                                   |
| Précision                 | Haute (Transcription fidèle et synthèse précise).                                                                                                    | Haute (Médicalisation automatique des termes et filtrage disciplinaire).                                                                                                                                       |
| Installation              | Aucune (Web).                                                                                                                                        | Aucune (Web).                                                                                                                                                                                                  |
| Plateforme multi-outils   | Oui : Patients, Planning, Transcription, Facturation, To-do list.                                                                                    | Évolutif : Scribe (actuel), Diagnostic (juin), Triage/Agenda (septembre).                                                                                                                                      |
| Description               | Logiciel de gestion de cabinet médical avec transcription IA intégrée.                                                                               | Assistant médical IA (Dispositif Médical Classe 2A) visant à devenir un OS "AI Native".                                                                                                                        |
| Position des datacenters  | Suisse                                                                                                                                               | Suède (Services HDS de Microsoft Azure en Europe).                                                                                                                                                             |
| Toto (Score)              | 4 / 5 : <br>Données en Suisse, précision IA, installation simple. _(Retrait pour bugs UX facturation/patients)_.                                     | 4.5 / 5 : <br>Statut Dispositif Médical 2A, sécurité très robuste, aucun stockage audio. _(Retrait car outils de gestion encore en déploiement)_.                                                              |

---

### Potentiel planning

#### S1

| ( J )              | L   | M   | M   | J   | V   | S   | D   |
| ------------------ | --- | --- | --- | --- | --- | --- | --- |
| Rapport            | x   | x   | x   | x   | x   | x   | x   |
| Cahier des charges | Nan | x   | x   | Nan | x   | Nan | Nan |
| Résumé IA          | X   | x   | x   | Fin | Fin | Fin | Fin |
| Anonymisation IA   | Nan | Nan | Nan | Nan | x   | Nan | x   |
| Transcription IA   | Nan | Nan | Nan | Nan | x   | Nan | x   |

#### S2

| ( J )              | L   | M   | M   | J   | V   | S   | D   |
| ------------------ | --- | --- | --- | --- | --- | --- | --- |
| Rapport            | x   | Nan | x   | x   | x   | Nan | Nan |
| Cahier des charges | x   | Nan | x   | x   | Fin | Nan | Nan |
| Anonymisation IA   | x   | Nan | x   | x   | Fin | Nan | Nan |
| Transcription IA   | x   | Nan | x   | x   | Fin | Nan | Nan |
| Diapo              | Nan | Nan | x   | x   | x   | Nan | Nan |
#### S3
| ( J )                  | L   | M   | M   | J   | V   | S   | D   |
| ---------------------- | --- | --- | --- | --- | --- | --- | --- |
| Rapport                | x   | x   | x   | x   | x   | Nan | Nan |
| New Cahier des charges | x   | x   | x   | x   | Fin | Nan | Nan |
| Formulaire de contact  | x   | x   | x   | x   | Fin | Nan | Nan |
| Diapo                  | x   | x   | x   | x   | x   | Nan | Nan |

#### S4

| ( J )                  | L   | M   | M   | J   | V   | S   | D   |
| ---------------------- | --- | --- | --- | --- | --- | --- | --- |
| Rapport                | x   | x   | x   | x   | Fin | Nan | Nan |
| New Cahier des charges | x   | x   | x   | x   | Fin | Nan | Nan |
| LMM Rag                | x   | x   | x   | x   | Fin | Nan | Nan |
| Diapo                  | x   | x   | Fin | Fin | Fin | Nan | Nan |




