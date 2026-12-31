# J'ai un porte panda pour lire des CSV. 
import pandas as pd

import os




def info (id : int):
    # Je charge le CSV Contenant Les titres ID des livres...
    try:
        data_Book = pd.read_csv(os.path.join(os.path.dirname(__file__), "data_author/pg_catalog.csv"))
    except:
        print("Fichier non trouvé")

   
    try:
        Book_id = data_Book.iloc[(id)-1] 

        return ({
            "id" : id,
            "title": Book_id["Title"],
            "authors" : Book_id["Authors"],
            "bookshelves" : Book_id["Bookshelves"]
                })
    except:
        return ("Ce livre est non supporté")
