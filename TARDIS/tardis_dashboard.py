import streamlit as st
import pandas as pd
import joblib

# je charge les ressources
model = joblib.load("model.joblib")
df = pd.read_csv("cleaned_dataset.csv")

st.title("TARDIS Dashboard")
st.subheader("Estimation du retard des trains")

# je collecte les donnees utilisateur

# je retire les NaN avec .dropna() avant de les trier
# listes propres
liste_dep = sorted(df["Gare de départ"].dropna().astype(str).unique())
liste_arr = sorted(df["Gare d'arrivée"].dropna().astype(str).unique())
liste_srv = sorted(df["Service"].dropna().astype(str).unique())


dep = st.selectbox("Gare de départ", liste_dep)
arr = st.selectbox("Gare d'arrivée", liste_arr)
srv = st.selectbox("Service", liste_srv)
mois = st.slider("Mois du trajet", 1, 12)


# je traite et prediction
if st.button("Lancer la prédiction"):
    # je creer un tableau de donnees pour le modele
    entree = pd.DataFrame([{
        "Gare de départ": dep,
        "Gare d'arrivée": arr,
        "month": int(mois),
        "Service": srv,
        
        
    }]) 

    # Encodage et alignement automatique avec les colonnes du modèle
    # Le reindex est indispensable pour que le modèle reconnaisse les colonnes
    X = pd.get_dummies(entree).reindex(columns=model.feature_names_in_, fill_value=0)

    # Calcul du résultat
    prediction = model.predict(X)[0]

    # Affichage clair
    st.divider()
    st.metric(label="Retard estimé", value=f"{prediction:.2f} minutes")