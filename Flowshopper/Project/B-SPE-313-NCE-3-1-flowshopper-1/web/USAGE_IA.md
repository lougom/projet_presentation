# Usage de l'IA · équipe web

Aucune IA dans le produit : la boutique tourne en local, sans service d'IA externe. Nous avons utilisé Claude pendant le développement.

## Pour quoi

- **Conception** : trois propositions de direction artistique et les maquettes HTML des écrans. Nous avons choisi la DA « Marché du village » et monté le prototype dans Figma.
- **Organisation** : une première version du backlog, de la structure du dépôt et du squelette du contrat, que nous avons redécoupés et répartis.
- **Code** : une partie des pages, composants et tests E2E, à partir de demandes précises issue par issue.
- **Git** : la résolution de conflits sur les PR.

## Ce que nous avons gardé pour nous

- Les décisions : DA, priorités, bonus, changements d'UX après test (menu téléphone, écran Bon retour, zone d'effacement).
- Les tests à la main : VoiceOver sur Mac, vrai iPhone en portrait et paysage, parcours de démo complet.
- Les mesures de performance, faites sur nos machines.
- La relecture et le merge de chaque PR, avec une CI bloquante.

## Erreurs de l'IA trouvées par nos vérifications

- PRIVACY.md annonçait une purge à 13 mois qui n'existait pas : nous l'avons codée et testée.
- Le budget proposait des biscottes pour remplacer du pain : remplacement limité au même rayon.
- Une vraie session montrait 12 suggestions pour 5 produits : nous avons ajouté le dédoublonnage entre listes.
