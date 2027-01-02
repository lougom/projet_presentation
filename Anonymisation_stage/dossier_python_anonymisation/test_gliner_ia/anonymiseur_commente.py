import streamlit as st
from gliner2 import GLiNER2  
import pandas as pd
import re
import unicodedata

# ─────────────────────────────────────────────────────────────────────────────
# CONFIGURATION
# ─────────────────────────────────────────────────────────────────────────────
BASE_STOP_WORDS = {"vous", "je", "tu", "il", "elle", "nous", "ils", "elles", "le", "la", "les", "un", "une", "des" , "salut ca" }
STOP_WORDS = {word.lower() for word in BASE_STOP_WORDS}

# Mapping pour traduire les labels Anglais du modèle vers ton interface Française
LABEL_MAP = {
    "person": "nom de personne",
    "family member": "membre de la famille",
    "age": "Âge",
    "nickname": "pseudonyme",
    "animal": "animal",
    "phone number": "numéro de téléphone",
    "email": "adresse email",
    "address": "adresse postale",
    "city": "ville",
    "zip code": "code postal",
    "social security number": "numéro de sécurité sociale",
    "passport number": "numéro de passeport",
    "id card number": "numéro de carte d'identité",
    "iban": "IBAN",
    "bank account number": "numéro de compte bancaire",
    "money": "montant financier",
    "organization": "nom d'organisation",
    "job title": "poste occupé",
    "date": "date",
    "password": "mot de passe",
    "secret code": "CODE SECRET"
}

# ─────────────────────────────────────────────────────────────────────────────
# FONCTIONS UTILITAIRES
# ─────────────────────────────────────────────────────────────────────────────

def remove_accents(text: str) -> str:
    if not text: return ""
    text = text.replace('œ', 'oe').replace('Œ', 'Oe').replace('æ', 'ae').replace('Æ', 'Ae')
    nfd_form = unicodedata.normalize('NFD', text)
    return "".join([c for c in nfd_form if not unicodedata.combining(c)])

def split_into_sentences(text: str) -> list[str]:
    sentence_endings = r'(?<=[.!?])\s+(?=[A-ZÀ-Ü])'
    return [s.strip() for s in re.split(sentence_endings, text) if s.strip()]

def normalize_gliner_dict(raw_output):
    """
    Convertit le format {'entities': {'label': [text1, text2]}} 
    en une liste plate : [{'text': '...', 'label': '...'}]
    """
    normalized = []
    if not isinstance(raw_output, dict) or 'entities' not in raw_output:
        return []
    
    entities_dict = raw_output['entities']
    for eng_label, texts in entities_dict.items():
        # Traduction du label anglais vers le français
        fr_label = LABEL_MAP.get(eng_label, eng_label)
        for t in texts:
            if t:
                normalized.append({"text": t, "label": fr_label})
    return normalized

# ─────────────────────────────────────────────────────────────────────────────
# CHARGEMENT
# ─────────────────────────────────────────────────────────────────────────────

@st.cache_resource
def load_resources():
    model_name = "fastino/gliner2-large-v1"
    return GLiNER2.from_pretrained(model_name)

model = load_resources()

# On utilise les valeurs du mapping pour l'interface
ALL_LABELS = list(set(LABEL_MAP.values()))

# ─────────────────────────────────────────────────────────────────────────────
# INTERFACE
# ─────────────────────────────────────────────────────────────────────────────

st.set_page_config(page_title="Anonymiseur Pro v2", page_icon="🛡️", layout="wide")
st.title("🛡️ Anonymiseur de Données Sensibles (GLiNER2)")

with st.sidebar:
    st.header("Configuration")
    threshold = st.slider("Seuil de confiance", 0.1, 1.0, 0.3, 0.05)
    selected_labels = st.multiselect("Types de données à masquer", ALL_LABELS, default=ALL_LABELS)
    clean_accents = st.checkbox("Supprimer tous les accents", value=True)
    chunk_size = st.number_input("Nombre de phrases par bloc", 1, 15, 5)

text_g = st.text_area("Collez votre texte ici :", height=300)

# ─────────────────────────────────────────────────────────────────────────────
# TRAITEMENT
# ─────────────────────────────────────────────────────────────────────────────

if st.button("Lancer l'anonymisation"):
    if text_g:
        with st.spinner("Analyse GLiNER2 en cours..."):
            working_text = text_g
            if clean_accents:
                working_text = remove_accents(working_text)

            sentences = split_into_sentences(working_text)
            mapping: dict[str, str] = {}
            counts: dict[str, int] = {label: 0 for label in ALL_LABELS}
            processed_chunks: list[str] = []
            progress_bar = st.progress(0)

            for i in range(0, len(sentences), chunk_size):
                chunk = " ".join(sentences[i : i + chunk_size])
                
                try:
                    # Appel au modèle
                    raw_entities = model.extract_entities(
                        text=chunk,
                        entity_types=selected_labels,
                        threshold=threshold
                    )
                    
                    # NORMALISATION du dictionnaire spécifique
                    entities = normalize_gliner_dict(raw_entities)
                    
                except Exception as e:
                    st.error(f"Erreur de prédiction : {e}")
                    continue

                # STRATÉGIE DE REMPLACEMENT PAR TEXTE
                # On trie les entités par longueur de texte (la plus longue d'abord)
                # pour éviter de remplacer "Jean" dans "Jean-Pierre"
                entities = sorted(entities, key=lambda x: len(x["text"]), reverse=True)

                for ent in entities:
                    original_text = ent["text"].strip()
                    label = ent["label"]

                    if original_text.lower() in STOP_WORDS or not original_text:
                        continue
                    
                    # On ne garde que les labels sélectionnés dans la sidebar
                    if label not in selected_labels:
                        continue

                    if original_text not in mapping:
                        counts[label] = counts.get(label, 0) + 1
                        clean_label = label.upper().replace(" ", "_")
                        placeholder = f"[{clean_label}_{counts[label]}]"
                        mapping[original_text] = placeholder
                    
                    placeholder = mapping[original_text]
                    # Remplacement direct dans le texte du chunk
                    chunk = chunk.replace(original_text, placeholder)

                processed_chunks.append(chunk)
                progress_bar.progress(min((i + chunk_size) / len(sentences), 1.0))

            final_text = " ".join(processed_chunks)

            col1, col2 = st.columns(2)
            with col1:
                st.subheader("Texte Anonymisé")
                st.text_area("Résultat final :", value=final_text, height=400)
            with col2:
                st.subheader("🔍 Dictionnaire")
                if mapping:
                    st.table(pd.DataFrame(list(mapping.items()), columns=["Original", "Anonymisé"]))
                else:
                    st.info("Aucune donnée détectée. Essayez de baisser le seuil.")
    else:
        st.warning("Veuillez entrer du texte.")
