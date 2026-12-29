# CVRIE - Apprentissage non supervisé

## Présentation

Cette partie du projet CVRIE consiste à regrouper automatiquement des
témoignages de patients selon leurs ressemblances textuelles.

Les témoignages ne possèdent pas de catégories utilisables pendant
l'entraînement. Le projet utilise donc des méthodes d'apprentissage non
supervisé afin de créer automatiquement des groupes, appelés clusters.

Les catégories produites correspondent uniquement à des regroupements
textuels. Elles ne constituent pas des diagnostics médicaux.

---

## Objectifs

La partie non supervisée permet de :

- analyser la structure et la qualité du dataset ;
- préparer les témoignages pour l'analyse textuelle ;
- transformer les textes en représentations numériques ;
- comparer plusieurs représentations et modèles de clustering ;
- sélectionner une méthode finale ;
- attribuer une catégorie à chaque témoignage ;
- exporter les résultats dans un nouveau fichier CSV ;
- visualiser les regroupements obtenus.

---

## Structure des fichiers

```text
racine_du_projet/
├── unsupervised.ipynb
└── unsupervised/
    ├── data/
    │   └── Student_Dataset.csv
    ├── unsupervised.py
    └── clustered_testimonies.csv
