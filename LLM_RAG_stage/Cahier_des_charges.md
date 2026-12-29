## Cahier des charges

### 1) le besoin / Pourquoi ce besoin 

L’entreprise iCUBE a développé le modèle de langage « Arag » afin d’offrir à ses clients une assistance instantanée au sein du service après‑vente (SAV). Pour mener à bien ce projet, iCUBE a fait appel à une école tierce spécialisée.

Étant donné que le modèle repose sur une architecture RAG (Retrieval‑Augmented Generation), il est indispensable de vérifier deux points :

1. La pertinence des sources utilisées — les documents et bases de données récupérés sont‑ils fiables et à jour ?
2. L’exactitude des réponses générées — le modèle restitue‑t‑il les bonnes informations lors de l’inférence, sans créer d’« hallucinations » ?

Ces contrôles permettent de garantir que le LLM « Arag » fournit un support client précis et conforme aux exigences de qualité d’iCUBE.

---
### 2) Envie & Contraintes

> L'objectif principal est de garantir la fiabilité du LLM RAG afin qu'il fournisse des réponses précises et exemptes d'hallucinations. Par ailleurs, le modèle doit être strictement limité au périmètre du SAV, afin d'éviter toute réponse hors sujet ou non pertinente pour l'utilisateur.

---
### 3) Schéma du processus pour l'évaluation du LLM

```mermaid
graph TD
a1["poser des questions (Plus ou moins en rapport avec le SAV) au LLM Rag"]
a2["Notez la question posée"]
a3["Regardez les sources qu'il a utilisé pour répondre à la question posée"]
a4["Donner une notation de la fiabilité de la réponse du modèle en fonction des sources qu'il a utilisé"]
a5["Réitérer plusieurs fois la même question. Pour voir si cette dernière diffère"]

a1-->a2-->a3-->a4-->a5

```

---

### 4) Évaluation du modèle
#### Pouvoir sur le lien suivant l'évaluation  https://docs.google.com/spreadsheets/d/1OlhUBNUVv3HTkD5qkpTleVcffRhwcxOp/edit?gid=1658602022#gid=1658602022






---
### 5) Autre proposition
---
### 6) Potentiel planning

> Qu'est ce qui est important à faire au plus vite par ordre décroissant 

### 7) Autre information supplémentaire

---
---
