
# ADR 4 : Implémentation de l'IA de Résumé d'Offres



**Context :** Les offres d'emploi contiennent souvent des informations redondantes. Pour améliorer l'expérience utilisateur, nous avons intégré une IA capable d'extraire uniquement les informations essentielles (compétences, missions principales, technologies).

**Décision :**

- **Modèle :** Utilisation d'une librairie spécialisée `Xenova`pour resumer le texte.

- **Contrainte technique :** Le modèle pèse moins de 500 Mo et tourne localement sur notre serveur Node.js (pas d'appel API externe type OpenAI).


**Comment ça marche :**

1. L'IA analyse le texte brut de l'offre WeLoveDevs.

2. Elle identifie les mots-clés liés aux **compétences** (ex: React, SQL).

3. Elle résume les missions en identifiant les verbes d'action.


**Compromis (Trade-offs) :**

- **Avantage :** Confidentialité totale des données et aucune dépendance à une API payante.

- **Inconvénient :** Le résumé est moins "littéraire" qu'un modèle GPT-4, mais il est beaucoup plus rapide et suffisant pour une analyse technique.