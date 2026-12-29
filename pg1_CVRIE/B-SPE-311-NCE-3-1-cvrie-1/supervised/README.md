# CVRIE - Partie Apprentissage Supervisé 

Ce module est dédié à la classification d'images IRM pour la détection de la maladie d'Alzheimer. L'objectif est de fournir à l'IA CVRIE un outil capable de diagnostiquer le stade de la maladie à partir d'un scan cérébral.

## Présentation du Projet

### Dataset utilisé
Le modèle a été entraîné sur l'Alzheimer's Dataset (OASIS) provenant de Kaggle. 
- **Objectif :** Classer les images IRM selon le stade de la maladie.
- **Classes finales :** Le modèle classifie les images en 3 catégories (Sain, Démence légère, Démence très légère). 
- **Note :** La classe "Moderate Dementia" a été volontairement exclue pour éviter un déséquilibre majeur des données et garantir la robustesse du modèle.

---

## Contenu du dossier

### 1. supervised_learning.ipynb
Ce notebook contient l'intégralité de la phase de recherche et d'expérimentation :
- **Analyse Exploratoire (EDA) :** Étude du déséquilibre des classes, analyse des dimensions des images et visualisation des données.
- **Pipeline de Prétraitement :** Redimensionnement (128x128), normalisation et gestion du split Entraînement/Test.
- **Expérimentations :** Comparaison entre deux architectures de CNN ( v1 vs Optimisée v2).
- **Évaluation :** Utilisation de matrices de confusion normalisées et rapports de classification.

### 2. supervised.py
C'est l'outil de production final. Il permet deux fonctionnalités principales :
- **Entraînement :** Téléchargement automatique du dataset (si absent), nettoyage de la RAM, entraînement du modèle et sauvegarde du fichier .pth.
- **Inférence :** Chargement du modèle sauvegardé pour prédire le diagnostic d'une nouvelle image IRM.

---

## Guide d'utilisation

### Pré-requis
Assurez-vous d'avoir installé les dépendances suivantes :
```bash
pip install torch torchvision pillow kagglehub tqdm
