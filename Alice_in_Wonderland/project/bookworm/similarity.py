from. import download

import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity



base = os.path.dirname(__file__)



def similar (id,Book_User):
    
    # Je récupère l'id du livre que l'utilisateur M'a donné.
    Book_id_User = int(id)
    
    # On stocke dans une variable à tous les livres. Que la consigne demande de faire le cosinus.
    Book = [11,12,16,55,113,120,236,108,834,863,1661,61262,69087,70114,35,36,84,159,164,345,68283]
    
    Title = ["Alice's Adventures in Wonderland","Through the Looking-Glass","Peter Pan","The Wonderful Wizard of Oz","The Secret Garden","Treasure Island","The Jungle Book","The Return of Sherlock Holmes","The Memoirs of Sherlock Holmes","The Mysterious Affair at Styles","The Adventures of Sherlock Holmes","Poirot Investigates","The murder of Roger Ackroyd","The Big Four","The Time Machine","The War of the Worlds,Frankenstein; Or","The Modern Prometheus","The island of Doctor Moreau","Twenty Thousand Leagues under the Sea","Dracula","The call of Cthulhu"]

    # Ce bloc permet de enlever Un nombre si il correspond à l'iD du livre que l'utilisateur essaie de chercher.
    if Book_id_User in Book: 
        for i in range(len(Book)-1) :
            
            if Book[i] == Book_id_User:
                del Book[i]

    
    # Je prépare la variable result qui va contenir titre. et scores.
    results = []
    
    download.download()
    
    # Cette boucle va parcourir Tous les livres de Book.
    for id in range(len(Book)-1):                
        
        try :
            data_text = open(
                os.path.join(base, "books", f"{Book[id]}.txt"),
                encoding="utf-8"
            ).read()        
        except:
            return ("Fichier non trouvé",Book[id])
 
        # Je récupère le contenu en texte.
        page_to_scrape = data_text
        # Je vous remercie ce texte en vecteur.
        X = TfidfVectorizer(stop_words="english").fit_transform([Book_User, page_to_scrape])

        # Je compare la similarité avec cosinus.
        sim = cosine_similarity(X)[0][1]

        # Je rajoute à la variable résultat le titre et le score de similarité.
        results.append([Title[id] , sim])

    # J'inverse la liste d'ordres décroissants en fonction du score.
    results.sort(key=lambda x: x[1], reverse=True)

    # Qui va accueillir les titres uniquement
    title_Book_Top5 = []

    # Cette boucle va séparer Titre et score.
    for title, score in results[:5]:

        # J'ajoute les titres.
        title_Book_Top5.append(title)

    # Je les affiche.
    return (title_Book_Top5)