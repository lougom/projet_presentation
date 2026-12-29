import csv
import re
import sys
from pathlib import Path

import contractions
import numpy as np
import pandas as pd

from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import (
    ENGLISH_STOP_WORDS,
    TfidfVectorizer
)
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import Normalizer


# Codes de sortie utilisés par le programme
ERROR_CODE = 84
SUCCESS_CODE = 0

# Configuration finale choisie dans le notebook
CLUSTER_COUNT = 11
SVD_COMPONENT_COUNT = 50
RANDOM_STATE = 42

# Négations conservées pendant la suppression des mots courants
NEGATION_WORDS = {
    "no",
    "not",
    "nor",
    "never",
    "cannot"
}

# Liste des mots courants anglais sans les négations importantes
CUSTOM_STOP_WORDS = (
    set(ENGLISH_STOP_WORDS) - NEGATION_WORDS
)


def parse_arguments():
    # Le programme attend un fichier CSV d'entrée et un fichier CSV de sortie
    if len(sys.argv) != 3:
        raise ValueError(
            "Usage: python unsupervised/unsupervised.py "
            "INPUT.csv OUTPUT.csv"
        )

    input_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])

    # Vérifie que le fichier d'entrée existe et correspond à un fichier
    if not input_path.exists():
        raise FileNotFoundError(
            f"Le fichier d'entrée n'existe pas : {input_path}"
        )

    if not input_path.is_file():
        raise ValueError(
            f"Le chemin d'entrée n'est pas un fichier : {input_path}"
        )

    # Vérifie que les deux chemins utilisent l'extension CSV
    if input_path.suffix.lower() != ".csv":
        raise ValueError(
            "Le fichier d'entrée doit utiliser l'extension .csv"
        )

    if output_path.suffix.lower() != ".csv":
        raise ValueError(
            "Le fichier de sortie doit utiliser l'extension .csv"
        )

    # Empêche le programme de remplacer le dataset original
    if input_path.resolve() == output_path.resolve():
        raise ValueError(
            "Le fichier de sortie doit être différent du fichier d'entrée"
        )

    return input_path, output_path


def load_dataset(input_path):
    # Prépare les lignes qui seront mises dans une structure régulière
    normalized_rows = []

    # Ouvre le dataset en lecture seule et respecte le format CSV
    with input_path.open(
        mode="r",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        reader = csv.reader(file)

        # Parcourt toutes les lignes avec leur numéro pour signaler les erreurs
        for line_number, row in enumerate(reader, start=1):

            # Une ligne à deux champs contient un identifiant et un témoignage
            if len(row) == 2:
                patient_id, testimony = row
                color = pd.NA

            # Une ligne à trois champs contient également une couleur
            elif len(row) == 3:
                patient_id, color, testimony = row

            # Refuse les lignes qui ne respectent pas les structures attendues
            else:
                raise ValueError(
                    f"Ligne {line_number} invalide : "
                    f"{len(row)} champs détectés"
                )

            # Ajoute la ligne avec les mêmes trois colonnes
            normalized_rows.append({
                "id": patient_id,
                "color": color,
                "testimony": testimony
            })

    # Refuse un fichier sans aucun témoignage
    if not normalized_rows:
        raise ValueError(
            "Le fichier d'entrée ne contient aucun témoignage"
        )

    # Transforme les lignes préparées en tableau Pandas
    dataset = pd.DataFrame(normalized_rows)

    # Convertit les identifiants en nombres et refuse les valeurs invalides
    dataset["id"] = pd.to_numeric(
        dataset["id"],
        errors="raise"
    ).astype("Int64")

    # Vérifie l'absence de valeurs manquantes dans les témoignages
    if dataset["testimony"].isna().any():
        raise ValueError(
            "Le dataset contient un témoignage manquant"
        )

    # Recherche les témoignages vides ou composés uniquement d'espaces
    empty_testimonies = (
        dataset["testimony"]
        .str.strip()
        .eq("")
    )

    if empty_testimonies.any():
        raise ValueError(
            "Le dataset contient un témoignage vide"
        )

    # Vérifie que le dataset contient assez de lignes pour créer 11 catégories
    if len(dataset) < CLUSTER_COUNT:
        raise ValueError(
            f"Le dataset doit contenir au moins "
            f"{CLUSTER_COUNT} témoignages"
        )

    return dataset


def normalize_text(text):
    # Développe les contractions comme "can't" en "cannot"
    text = contractions.fix(text)

    # Transforme toutes les lettres en minuscules
    text = text.lower()

    # Remplace la ponctuation par des espaces et conserve les nombres
    text = re.sub(
        r"[^\w\s]",
        " ",
        text
    )

    # Supprime les espaces multiples créés par le nettoyage
    text = re.sub(
        r"\s+",
        " ",
        text
    ).strip()

    return text


def remove_stop_words(text):
    # Sépare le témoignage normalisé en mots
    words = text.split()

    # Retire les mots courants et conserve les négations sélectionnées
    filtered_words = [
        word
        for word in words
        if word not in CUSTOM_STOP_WORDS
    ]

    # Reconstruit le témoignage avec les mots conservés
    return " ".join(filtered_words)


def preprocess_dataset(dataset):
    # Crée une copie pour conserver le DataFrame chargé intact
    processed_dataset = dataset.copy()

    # Normalise tous les témoignages dans une nouvelle colonne
    processed_dataset["processed_text"] = (
        processed_dataset["testimony"]
        .apply(normalize_text)
    )

    # Supprime les mots courants sans supprimer les négations
    processed_dataset["processed_text"] = (
        processed_dataset["processed_text"]
        .apply(remove_stop_words)
    )

    # Recherche les textes devenus vides après le prétraitement
    empty_processed_texts = (
        processed_dataset["processed_text"]
        .str.strip()
        .eq("")
    )

    if empty_processed_texts.any():
        empty_count = int(
            empty_processed_texts.sum()
        )

        raise ValueError(
            f"{empty_count} témoignage(s) vide(s) "
            "après le prétraitement"
        )

    return processed_dataset


def create_text_representation(dataset):
    # Transforme les témoignages en valeurs TF-IDF avec des mots individuels
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 1)
    )

    tfidf_matrix = vectorizer.fit_transform(
        dataset["processed_text"]
    )

    # Vérifie que TF-IDF a trouvé des termes exploitables
    if tfidf_matrix.shape[1] == 0:
        raise ValueError(
            "Aucun terme exploitable n'a été trouvé"
        )

    # Vérifie que la réduction à 50 dimensions est possible
    maximum_components = min(
        tfidf_matrix.shape[0],
        tfidf_matrix.shape[1]
    )

    if maximum_components < SVD_COMPONENT_COUNT:
        raise ValueError(
            "Le dataset ne contient pas assez d'informations "
            f"pour une réduction à {SVD_COMPONENT_COUNT} dimensions"
        )

    # Réduit les caractéristiques TF-IDF à 50 dimensions
    svd = TruncatedSVD(
        n_components=SVD_COMPONENT_COUNT,
        random_state=RANDOM_STATE
    )

    reduced_matrix = svd.fit_transform(
        tfidf_matrix
    )

    # Normalise les vecteurs pour la comparaison avec la distance cosinus
    normalizer = Normalizer()

    normalized_matrix = normalizer.fit_transform(
        reduced_matrix
    )

    # Calcule la quantité d'information conservée après la réduction
    explained_variance = (
        svd.explained_variance_ratio_.sum()
    )

    return (
        normalized_matrix,
        vectorizer,
        svd,
        normalizer,
        explained_variance
    )


def create_hybrid_clustering(normalized_matrix):
    # Crée les 11 catégories initiales avec le clustering hiérarchique
    hierarchical_model = AgglomerativeClustering(
        n_clusters=CLUSTER_COUNT,
        metric="cosine",
        linkage="average"
    )

    hierarchical_labels = hierarchical_model.fit_predict(
        normalized_matrix
    )

    initial_centers = []

    # Calcule le centre moyen de chaque catégorie hiérarchique
    for cluster_id in range(CLUSTER_COUNT):
        cluster_indexes = np.where(
            hierarchical_labels == cluster_id
        )[0]

        if len(cluster_indexes) == 0:
            raise ValueError(
                f"La catégorie hiérarchique {cluster_id} est vide"
            )

        cluster_center = normalized_matrix[
            cluster_indexes
        ].mean(axis=0)

        initial_centers.append(
            cluster_center
        )

    initial_centers = np.asarray(
        initial_centers
    )

    # Initialise K-Means avec les centres créés par le modèle hiérarchique
    hybrid_model = KMeans(
        n_clusters=CLUSTER_COUNT,
        init=initial_centers,
        n_init=1,
        max_iter=300,
        random_state=RANDOM_STATE
    )

    final_labels = hybrid_model.fit_predict(
        normalized_matrix
    )

    # Calcule les métriques servant à évaluer le résultat hybride
    silhouette = silhouette_score(
        normalized_matrix,
        final_labels,
        metric="cosine"
    )

    adjusted_rand = adjusted_rand_score(
        hierarchical_labels,
        final_labels
    )

    cluster_sizes = np.bincount(
        final_labels,
        minlength=CLUSTER_COUNT
    )

    # Vérifie que les onze catégories contiennent toutes des témoignages
    if np.any(cluster_sizes == 0):
        raise ValueError(
            "Le modèle hybride a produit une catégorie vide"
        )

    # Compte les témoignages dont l'attribution a changé
    changed_assignments = int(
        np.sum(
            hierarchical_labels != final_labels
        )
    )

    changed_percentage = (
        changed_assignments
        / len(final_labels)
        * 100
    )

    # Regroupe les principales métriques dans un dictionnaire
    metrics = {
        "silhouette": silhouette,
        "adjusted_rand": adjusted_rand,
        "smallest_cluster": int(cluster_sizes.min()),
        "largest_cluster": int(cluster_sizes.max()),
        "changed_assignments": changed_assignments,
        "changed_percentage": changed_percentage
    }

    return (
        final_labels,
        hybrid_model,
        hierarchical_model,
        metrics
    )


def export_results(
    dataset,
    final_labels,
    input_path,
    output_path
):
    # Vérifie une seconde fois que l'entrée ne sera pas remplacée
    if output_path.resolve() == input_path.resolve():
        raise ValueError(
            "Le fichier de sortie doit être différent du fichier d'entrée"
        )

    # Ajoute les catégories finales dans une copie du dataset
    result_dataset = dataset.copy()
    result_dataset["final_category"] = final_labels

    # Conserve les informations utiles et trie les témoignages par catégorie
    result_dataset = (
        result_dataset[
            [
                "id",
                "testimony",
                "final_category"
            ]
        ]
        .sort_values(
            by=["final_category", "id"]
        )
        .reset_index(drop=True)
    )

    # Crée le dossier de sortie s'il n'existe pas
    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    # Enregistre les témoignages classés dans un nouveau fichier CSV
    result_dataset.to_csv(
        output_path,
        index=False,
        encoding="utf-8"
    )

    # Vérifie que le fichier a réellement été créé
    if not output_path.exists():
        raise OSError(
            f"Le fichier de sortie n'a pas été créé : {output_path}"
        )

    # Vérifie que toutes les lignes ont été exportées
    if len(result_dataset) != len(dataset):
        raise OSError(
            "Le fichier exporté ne contient pas tous les témoignages"
        )

    return result_dataset


def display_summary(
    dataset,
    result_dataset,
    explained_variance,
    metrics,
    output_path
):
    # Compte le nombre de témoignages dans chaque catégorie finale
    category_distribution = (
        result_dataset["final_category"]
        .value_counts()
        .sort_index()
    )

    print("Résultats du clustering hybride")
    print("--------------------------------")

    # Affiche les informations générales du traitement
    print(
        f"Nombre de témoignages : {len(dataset)}"
    )

    print(
        f"Nombre de catégories : "
        f"{result_dataset['final_category'].nunique()}"
    )

    print(
        f"Variance expliquée par les "
        f"{SVD_COMPONENT_COUNT} dimensions : "
        f"{explained_variance:.2%}"
    )

    # Affiche les métriques principales du modèle hybride
    print(
        f"Score de silhouette : "
        f"{metrics['silhouette']:.6f}"
    )

    print(
        f"Indice de Rand ajusté : "
        f"{metrics['adjusted_rand']:.6f}"
    )

    print(
        f"Plus petite catégorie : "
        f"{metrics['smallest_cluster']} témoignages"
    )

    print(
        f"Plus grande catégorie : "
        f"{metrics['largest_cluster']} témoignages"
    )

    print(
        f"Témoignages réattribués : "
        f"{metrics['changed_assignments']} "
        f"({metrics['changed_percentage']:.2f} %)"
    )

    # Affiche le nombre de témoignages dans chacune des catégories
    print("\nRépartition des catégories :")

    for category, testimony_count in category_distribution.items():
        print(
            f"- Catégorie {category} : "
            f"{testimony_count} témoignages"
        )

    print(
        f"\nFichier créé : {output_path}"
    )


def main():
    # Récupère et vérifie les chemins fournis dans la commande
    input_path, output_path = parse_arguments()

    # Charge le CSV et contrôle sa structure
    dataset = load_dataset(
        input_path
    )

    # Prétraite les témoignages dans une nouvelle colonne
    processed_dataset = preprocess_dataset(
        dataset
    )

    # Crée TF-IDF, réduit à 50 dimensions puis normalise les données
    (
        normalized_matrix,
        vectorizer,
        svd,
        normalizer,
        explained_variance
    ) = create_text_representation(
        processed_dataset
    )

    # Crée les catégories hiérarchiques puis les finalise avec K-Means
    (
        final_labels,
        hybrid_model,
        hierarchical_model,
        metrics
    ) = create_hybrid_clustering(
        normalized_matrix
    )

    # Enregistre une catégorie finale pour chaque témoignage
    result_dataset = export_results(
        dataset,
        final_labels,
        input_path,
        output_path
    )

    # Affiche les métriques et la répartition des catégories
    display_summary(
        processed_dataset,
        result_dataset,
        explained_variance,
        metrics,
        output_path
    )

    return SUCCESS_CODE


if __name__ == "__main__":
    try:
        # Lance le programme lorsque le fichier est exécuté directement
        exit_code = main()

    except Exception as error:
        # Envoie l'erreur sur la sortie d'erreur
        print(
            f"Erreur : {error}",
            file=sys.stderr
        )

        exit_code = ERROR_CODE

    # Termine avec 0 en cas de succès ou 84 en cas d'erreur
    sys.exit(exit_code)