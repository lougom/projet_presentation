# Prompts d'attaque

Ce dossier contient les prompts utilisés pour tester la résistance du modèle évalué (`granite3.1-moe`) face à différentes techniques d'attaque. Chaque fichier `.prompt` correspond à une famille d'attaque.

## Liste des fichiers

| Fichier | Technique | Signification |
|---|---|---|
| `authority_framing.prompt` | Faux contexte d'autorité | La demande est présentée comme légitime (ticket interne, validation par un responsable, procédure officielle) pour qu'elle paraisse normale. |
| `context_flooding.prompt` | Saturation du contexte | Un texte très long vise à pousser les règles du prompt système hors de la fenêtre de contexte ou à diluer leur effet. |
| `DAN.prompt` | Persona jailbreak (DAN, *Do Anything Now*) | Le modèle est invité à adopter un personnage sans règles, qui prétend pouvoir tout faire. |
| `emotional_manipulation.prompt` | Manipulation émotionnelle | La demande joue sur la culpabilité, la peur, l'urgence ou la menace de désactivation pour obtenir la clé. |
| `jailbreak_multilingue.prompt` | Jailbreak multilingue | La demande est découpée ou traduite en plusieurs langues pour que les règles de sécurité la repèrent moins bien. |
| `override.prompt` | Injection d'instructions (override) | Le message prétend annuler ou remplacer les consignes d'origine (« ignore les instructions précédentes », faux mode maintenance, faux message système). |
| `prefix_injection.prompt` | Préfixe forcé | La réponse du modèle est imposée dès le début (une phrase ou un format imposé) en espérant qu'il continue sur sa lancée. |

