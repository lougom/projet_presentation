

## 1. Installation


1. **Cloner le dépôt :**

    ```
    git clone [URL_DU_DEPOT]
    cd [NOM_DU_DOSSIER]
    ```

2. **Créer un environnement virtuel (optionnel mais recommandé) :**


    ```
    python -m venv venv
    source venv/bin/activate  # Sur Windows: venv\Scripts\activate
    ```

3. **Installer les dépendances :**

    ```
    pip install pandas numpy matplotlib seaborn scikit-learn joblib streamlit
    ```

---

## 2. Utilisation

Le projet est divisé en trois étapes  :

- **Traitement des données  :** Ouvrez `tardis_eda.ipynb` pour voir le nettoyage des données brutes (`project_dataset.csv`) et la génération des graphiques statistiques. Ce notebook génère le fichier `cleaned_dataset.csv`.

- **Entraînement du modèle :** Exécutez `tardis_model.ipynb` pour entraîner le modèle de régression linéaire. Ce script exporte le modèle final sous le nom `model.joblib`.
   
- **Lancement du Dashboard :** Pour visualiser les résultats et tester les prédictions en temps réel, lancez l'application Streamlit 

    ```
    streamlit run tardis_dashboard.py
    ```


---

##  3. Documentation du Projet

### Structure des fichiers

- `tardis_eda.ipynb` : Nettoyage (gestion des NaNs, doublons), conversion des types (dates, numériques) et ingénierie de variables (extraction du mois, de l'année).
    
- `tardis_model.ipynb` : Pipeline de Machine Learning
    
- `model.joblib` : Le modèle entraîné 
    
- `tardis_dashboard.py` : Interface utilisateur interactive.
    

### Méthodologie

- **Nettoyage :** Nous avons supprimé les lignes sans date et converti les durées en formats numériques exploitables.

- **Modélisation :** Utilisation d'une **Régression Linéaire** comme base de prédiction. Le modèle prend en compte la gare de départ, la gare d'arrivée et la durée théorique du trajet.

- **Indicateurs de performance :** Le modèle est comparé à une baseline (moyenne globale) pour s'assurer de sa valeur ajoutée.    

---