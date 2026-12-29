"""Tests du filtre allergènes (src/filters.py).

Le catalogue et les déclarations sont fabriqués à la main ici : les vrais CSV ne sont pas lus.
"""
import pandas as pd
import pytest

import src.filters as module_filtres


@pytest.fixture(autouse=True)
def donnees_fixes(monkeypatch):
    # Pas de relecture des CSV : on remplace le catalogue et les déclarations par de petites tables
    monkeypatch.setattr(module_filtres, "update_data", lambda: None)
    monkeypatch.setattr(module_filtres, "allergenes_par_produit", pd.Series(
        ["milk|eggs", "nuts", None], index=["FS-1", "FS-2", "FS-3"], name="allergens"))
    monkeypatch.setattr(module_filtres, "preferences", pd.DataFrame({
        "user_id": ["V-1", "V-2"],
        "declared_allergens": ["milk", ""],
        "declared_diets": ["", ""],
        "favorite_categories": ["", ""],
    }))


def table(*ids):
    return pd.DataFrame({"product_id": list(ids)})


def ids_gardes(resultat):
    return list(resultat["product_id"])


def test_produit_avec_allergene_declare_est_retire():
    # V-1 a déclaré le lait : FS-1 (lait, œufs) part, FS-2 (noix) reste
    resultat = module_filtres.filters(table("FS-1", "FS-2"), "V-1")
    assert ids_gardes(resultat) == ["FS-2"]


def test_allergenes_inconnus_retires_des_qu_une_declaration_existe():
    # Allergènes inconnus (case vide) : jamais considérés comme sûrs quand V-1 a déclaré le lait
    resultat = module_filtres.filters(table("FS-3", "FS-2"), "V-1")
    assert ids_gardes(resultat) == ["FS-2"]


def test_produit_absent_du_catalogue_est_retire():
    resultat = module_filtres.filters(table("FS-2", "FS-99"), "V-1")
    assert ids_gardes(resultat) == ["FS-2"]


def test_rien_de_declare_rien_n_est_retire():
    # V-2 n'a rien déclaré : c'est la règle du contrat (« si rien n'est déclaré, rien n'est retiré »)
    resultat = module_filtres.filters(table("FS-1", "FS-2", "FS-3"), "V-2")
    assert ids_gardes(resultat) == ["FS-1", "FS-2", "FS-3"]


def test_allergene_de_la_requete_s_ajoute_a_la_declaration():
    # V-2 n'a rien déclaré, mais la requête passe les noix : FS-2 part
    resultat = module_filtres.filters(table("FS-1", "FS-2"), "V-2", ["nuts"])
    assert ids_gardes(resultat) == ["FS-1"]
