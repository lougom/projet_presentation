"""
Anonymiseur de données sensibles avec GLiNER
=============================================
Ce script est une application Streamlit qui détecte et remplace automatiquement
les entités sensibles (noms, numéros de téléphone, adresses, etc.) dans un texte,
en utilisant le modèle de NER (Named Entity Recognition) GLiNER.

Flux de traitement :
    Texte brut
        → nettoyage des accents (optionnel)
        → découpage en phrases
        → regroupement en blocs de N phrases
        → prédiction GLiNER sur chaque bloc
        → construction d'un dictionnaire de remplacement global
        → reconstruction du texte anonymisé final
"""

import os

# ── MODE OFFLINE FORCÉ ────────────────────────────────────────────────────────
# Ces variables d'environnement DOIVENT être définies avant tout import de
# transformers ou huggingface_hub, car ces bibliothèques lisent les variables
# à l'initialisation du module (au moment de l'import, pas à l'exécution).
#
# Sans elles, le tokenizer DeBERTa contacte systématiquement l'API HuggingFace
# au démarrage pour vérifier s'il est un modèle Mistral — même si le modèle
# est déjà entièrement disponible en local. C'est ce qui causait le crash
# httpx.ConnectError en mode avion.
#
# HF_DATASETS_OFFLINE=1  : désactive les appels réseau de la lib `datasets`
# TRANSFORMERS_OFFLINE=1 : désactive les appels réseau de `transformers`
#                          (tokenizers, configs, poids)
# HF_HUB_OFFLINE=1       : désactive tous les appels de `huggingface_hub`
#                          (model_info, list_models, etc.)
#
# Comportement résultant :
#   - Si le modèle est en cache local → chargement immédiat, zéro réseau
#   - Si le modèle n'est PAS encore téléchargé → erreur claire au lieu d'un
#     crash réseau silencieux (voir le bloc try/except dans load_resources)
os.environ["HF_DATASETS_OFFLINE"]  = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_OFFLINE"]       = "1"
# ─────────────────────────────────────────────────────────────────────────────

import streamlit as st
from gliner import GLiNER
import pandas as pd
import re
import unicodedata
from pygrammalecte import grammalecte_text  # Importé mais non utilisé dans ce script


# ─────────────────────────────────────────────────────────────
# FONCTIONS UTILITAIRES
# ─────────────────────────────────────────────────────────────

def remove_accents(text: str) -> str:
    """
    Supprime tous les accents et caractères diacritiques d'un texte.

    Pourquoi : GLiNER (selon la version/langue du modèle) peut avoir du mal
    à reconnaître des entités accentuées. Normaliser le texte améliore le taux
    de détection au prix d'une légère perte de lisibilité.

    Étapes :
        1. Remplacements manuels pour les ligatures (œ → oe, æ → ae) car la
           décomposition NFD ne les sépare pas automatiquement.
        2. Décomposition NFD : chaque lettre accentuée devient une lettre de
           base + un caractère combinant (ex : é → e + ́).
        3. Suppression de tous les caractères combinants (catégorie Unicode Mn).

    Args:
        text: Le texte à nettoyer. Peut être vide ou None.

    Returns:
        Le texte sans accents, ou une chaîne vide si l'entrée est falsy.
    """
    if not text:
        return ""

    # Ligatures non décomposables par NFD — doivent être remplacées manuellement
    text = text.replace('œ', 'oe').replace('Œ', 'Oe')
    text = text.replace('æ', 'ae').replace('Æ', 'Ae')

    # Décomposition canonique : sépare les lettres de leurs diacritiques
    nfd_form = unicodedata.normalize('NFD', text)

    # Filtre : on conserve uniquement les caractères qui ne sont PAS des diacritiques
    # unicodedata.combining(c) renvoie 0 pour les caractères normaux, > 0 pour les diacritiques
    result = "".join([c for c in nfd_form if not unicodedata.combining(c)])

    return result


def split_into_sentences(text: str) -> list[str]:
    """
    Découpe un texte en liste de phrases.

    CORRECTION DU BUG PRINCIPAL :
    L'ancienne version utilisait r'.' comme pattern de split, ce qui en regex
    signifie "n'importe quel caractère". Le texte était donc découpé lettre
    par lettre, produisant des milliers de "phrases" vides ou d'un seul
    caractère. GLiNER ne pouvait rien détecter dans ces micro-fragments.

    La regex correcte est un "lookbehind" : on coupe APRÈS un signe de
    ponctuation forte (.  !  ?) suivi d'un ou plusieurs espaces, uniquement
    si le caractère suivant est une majuscule (latine ou accentuée).
    Cela évite de couper sur les abréviations courantes comme "M. Dupont"
    ou "Mme. Martin".

    Args:
        text: Le texte source.

    Returns:
        Une liste de phrases (chaînes non vides).
    """
    # Lookbehind positif sur [.!?] + espace(s) + lookahead sur majuscule
    # (?<=[.!?]) : la coupure se fait APRÈS le signe de ponctuation
    # \s+        : consomme le ou les espaces entre les phrases
    # (?=[A-ZÀ-Ü]) : la phrase suivante doit commencer par une majuscule
    sentence_endings = r'(?<=[.!?])\s+(?=[A-ZÀ-Ü])'
    sentences = re.split(sentence_endings, text)

    # On filtre les chaînes vides qui pourraient résulter du split
    return [s.strip() for s in sentences if s.strip()]


# ─────────────────────────────────────────────────────────────
# CHARGEMENT DES RESSOURCES (mis en cache sur disque + mémoire)
# ─────────────────────────────────────────────────────────────

# Dossier local où le modèle est sauvegardé après le premier téléchargement.
# Modifier ce chemin si vous souhaitez stocker le modèle ailleurs.
MODEL_LOCAL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gliner_model_local")

@st.cache_resource
def load_resources():
    """
    Charge le modèle GLiNER sans jamais contacter le réseau si le modèle
    est déjà disponible en local.

    Stratégie en deux niveaux :

    1. Cache disque (persistant entre les redémarrages) :
       - Au premier lancement, le mode offline est temporairement levé pour
         télécharger le modèle depuis HuggingFace, puis le sauvegarder dans
         MODEL_LOCAL_PATH.
       - Aux lancements suivants, le modèle est chargé depuis le disque.
         Les variables HF_*_OFFLINE=1 définies en haut du fichier bloquent
         tout appel réseau résiduel (notamment le check Mistral du tokenizer
         DeBERTa qui causait le crash httpx.ConnectError en mode avion).

    2. Cache mémoire (@st.cache_resource) :
       - Une fois chargé, le modèle reste en mémoire pour toute la durée
         de vie du processus Streamlit.

    Returns:
        Une instance GLiNER prête à l'emploi.
    """
    if os.path.isdir(MODEL_LOCAL_PATH):
        # ── Cas nominal : modèle déjà sur disque ─────────────────────────
        # Les variables OFFLINE sont actives → aucun appel réseau possible.
        # Le tokenizer DeBERTa ne peut plus contacter HuggingFace, ce qui
        # corrige le crash en mode avion.
        model_gliner = GLiNER.from_pretrained(MODEL_LOCAL_PATH)

    else:
        # ── Premier lancement : téléchargement nécessaire ─────────────────
        # On lève temporairement le mode offline le temps du téléchargement,
        # puis on le réactive immédiatement après la sauvegarde.
        os.environ["HF_DATASETS_OFFLINE"]  = "0"
        os.environ["TRANSFORMERS_OFFLINE"] = "0"
        os.environ["HF_HUB_OFFLINE"]       = "0"

        try:
            model_gliner = GLiNER.from_pretrained("urchade/gliner_multi-v2.1")
            model_gliner.save_pretrained(MODEL_LOCAL_PATH)
        except Exception as e:
            # Si le téléchargement échoue (pas de réseau dès le premier lancement),
            # on affiche un message clair plutôt qu'un crash cryptique.
            st.error(
                f"❌ Modèle introuvable en local et impossible à télécharger.\n\n"
                f"Connectez-vous à Internet pour le premier téléchargement, "
                f"puis le modèle sera sauvegardé dans `{MODEL_LOCAL_PATH}` "
                f"pour tous les lancements suivants.\n\nErreur : {e}"
            )
            st.stop()
        finally:
            # Réactivation du mode offline dans tous les cas (succès ou échec)
            os.environ["HF_DATASETS_OFFLINE"]  = "1"
            os.environ["TRANSFORMERS_OFFLINE"] = "1"
            os.environ["HF_HUB_OFFLINE"]       = "1"

    return model_gliner


# Chargement effectif du modèle (exécuté une seule fois par processus Streamlit)
model = load_resources()


# ─────────────────────────────────────────────────────────────
# CONFIGURATION DES LABELS D'ENTITÉS
# ─────────────────────────────────────────────────────────────

# Liste complète des types d'entités sensibles que GLiNER peut détecter.
# GLiNER est un modèle zero-shot : il n'a pas besoin d'être ré-entraîné pour
# de nouveaux labels — il comprend les labels en langage naturel.
ALL_LABELS = [
    # Identité personnelle
    "nom de personne", "prénom", "nom", "membre de la famille",
    "pseudonyme", "animal",
    # Coordonnées
    "numéro de téléphone", "adresse email", "adresse postale",
    "ville", "code postal",
    # Documents officiels
    "numéro de sécurité sociale", "numéro de passeport",
    "numéro de carte d'identité",
    # Finance
    "IBAN", "numéro de compte bancaire", "montant financier",
    # Professionnel
    "nom d'entreprise", "poste occupé", "nom d'organisation",
    # Autres
    "date", "mot de passe", "CODE SECRET",
]


# ─────────────────────────────────────────────────────────────
# INTERFACE STREAMLIT
# ─────────────────────────────────────────────────────────────

st.set_page_config(
    page_title="Anonymiseur Pro",
    page_icon="🛡️",
    layout="wide",
)
st.title("🛡️ Anonymiseur de Données Sensibles (Mode Robuste)")

# --- Panneau de configuration (barre latérale) ---
with st.sidebar:
    st.header("Configuration")

    # Seuil de confiance : en dessous de cette valeur, une entité détectée
    # par GLiNER est ignorée. Une valeur basse (0.1–0.2) augmente le rappel
    # (moins de faux négatifs) mais augmente aussi les faux positifs.
    threshold = st.slider(
        "Seuil de confiance",
        min_value=0.1, max_value=1.0, value=0.3, step=0.05,
    )

    # Sélection des types d'entités à anonymiser (tous activés par défaut)
    selected_labels = st.multiselect(
        "Types de données à masquer",
        ALL_LABELS,
        default=ALL_LABELS,
    )

    # Option pour normaliser les accents avant la détection
    clean_accents = st.checkbox(
        "Supprimer tous les accents (Améliore la détection)",
        value=True,
    )

    # Taille des blocs de phrases envoyés à GLiNER.
    # GLiNER a une limite de tokens en entrée. Regrouper N phrases permet
    # de profiter du contexte inter-phrases (meilleure précision) sans
    # dépasser la fenêtre d'attention du modèle.
    chunk_size = st.number_input(
        "Nombre de phrases par bloc",
        min_value=1, max_value=10, value=3,
    )

# --- Zone de saisie du texte ---
text_g = st.text_area("Collez votre texte ici :", height=300)


# ─────────────────────────────────────────────────────────────
# TRAITEMENT PRINCIPAL
# ─────────────────────────────────────────────────────────────

if st.button("Lancer l'anonymisation"):
    if text_g:
        with st.spinner("Analyse sécurisée par blocs en cours..."):

            # ── ÉTAPE 1 : Pré-traitement global ──────────────────────────
            # On travaille sur une copie du texte pour ne pas modifier l'original
            working_text = text_g
            if clean_accents:
                working_text = remove_accents(working_text)

            # ── ÉTAPE 2 : Découpage en phrases ───────────────────────────
            sentences = split_into_sentences(working_text)

            # Initialisation des structures de données partagées entre les blocs :
            #   mapping  : dict {texte_original → placeholder}, construit au fil des blocs
            #              et réutilisé pour la cohérence (même entité = même placeholder)
            #   counts   : compteur par label pour générer des placeholders uniques
            #              ex : [NOM_DE_PERSONNE_1], [NOM_DE_PERSONNE_2], ...
            #   processed_chunks : liste des blocs anonymisés, réassemblés à la fin
            mapping: dict[str, str] = {}
            counts: dict[str, int] = {label: 0 for label in selected_labels}
            processed_chunks: list[str] = []

            # ── ÉTAPE 3 : Traitement par blocs ───────────────────────────
            # On itère sur les phrases par tranches de `chunk_size` phrases.
            # Traiter par blocs plutôt que phrase par phrase améliore la
            # détection des entités qui s'étendent sur plusieurs mots (ex :
            # "Jean-Pierre Dupont, directeur de ...") et reste dans la limite
            # de tokens de GLiNER.
            for i in range(0, len(sentences), chunk_size):

                # Assemblage du bloc courant (les dernières phrases peuvent
                # former un bloc incomplet si len(sentences) % chunk_size != 0)
                chunk = " ".join(sentences[i : i + chunk_size])

                # Prédiction GLiNER : renvoie une liste de dicts
                # [{"text": "Jean Dupont", "label": "nom de personne", "score": 0.87}, ...]
                entities = model.predict_entities(
                    chunk,
                    selected_labels,
                    threshold=threshold,
                )

                # Tri par longueur décroissante du texte de l'entité.
                # IMPORTANT : si on remplace d'abord "Dupont" puis "Jean Dupont",
                # le deuxième remplacement échoue car "Dupont" a déjà disparu.
                # En commençant par les plus longues, on évite ce problème.
                entities = sorted(entities, key=lambda x: len(x["text"]), reverse=True)

                # ── Construction du mapping global ───────────────────────
                for ent in entities:
                    original_text = ent["text"].strip()
                    label = ent["label"]

                    # On ne crée un nouveau placeholder que si cette entité
                    # n'a pas déjà été rencontrée dans un bloc précédent,
                    # garantissant la cohérence sur l'ensemble du document.
                    if original_text not in mapping:
                        counts[label] += 1
                        # Normalisation du label pour le placeholder :
                        # "nom de personne" → "NOM_DE_PERSONNE"
                        clean_label = label.upper().replace(" ", "_")
                        placeholder = f"[{clean_label}_{counts[label]}]"
                        mapping[original_text] = placeholder

                # ── Remplacement dans le bloc courant ────────────────────
                chunk_anonymized = chunk

                # On trie les clés du mapping global par longueur décroissante
                # pour la même raison que ci-dessus (entités longues en premier)
                sorted_keys = sorted(mapping.keys(), key=len, reverse=True)

                for key in sorted_keys:
                    placeholder = mapping[key]
                    # re.escape() protège les caractères spéciaux dans le texte original
                    # (ex : "M. Dupont" contient un point qui serait interprété en regex)
                    # \b assure que le remplacement ne touche pas les sous-mots
                    # re.IGNORECASE gère les variations de casse (DUPONT, dupont, Dupont)
                    pattern = re.compile(
                        r'\b' + re.escape(key) + r'\b',
                        re.IGNORECASE,
                    )
                    chunk_anonymized = pattern.sub(placeholder, chunk_anonymized)

                processed_chunks.append(chunk_anonymized)

            # ── ÉTAPE 4 : Reconstruction du texte final ───────────────────
            # On réassemble tous les blocs anonymisés en un seul texte.
            final_text = " ".join(processed_chunks)

            # ─────────────────────────────────────────────────────────────
            # AFFICHAGE DES RÉSULTATS
            # ─────────────────────────────────────────────────────────────
            col1, col2 = st.columns(2)

            with col1:
                st.subheader("Texte Anonymisé")
                st.text_area("Résultat :", value=final_text, height=400)
                st.download_button(
                    label="Télécharger",
                    data=final_text,
                    file_name="anonymise.txt",
                )

            with col2:
                st.subheader("🔍 Dictionnaire de remplacement")
                if mapping:
                    # Tableau de correspondance : texte original → placeholder
                    df_map = pd.DataFrame(
                        list(mapping.items()),
                        columns=["Original (Normalisé)", "Anonymisé"],
                    )
                    st.table(df_map)
                else:
                    st.write("Aucune donnée sensible détectée.")

    else:
        st.warning("Veuillez entrer du texte.")
