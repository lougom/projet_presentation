import nltk # bibliotheque qui sert a manipuler du texte
from nltk.tokenize import word_tokenize, sent_tokenize # couper les textes en mots (listes)
import requests 

nltk.download("punkt" , quiet=True) # pour decouper les phrases et compprends les phrases points
nltk.download("punkt_tab" , quiet=True)


def download_book(url):
    response = requests.get(url)
    response.raise_for_status() # avec ca je verifie si tout s'est bien passer
    return response.text # je renvoi le texte

def clean_text(text):
    text = text.lower() # tout en miniscule 
    text = text.replace("—", " ") # j'enleve les tirets long la
    text = text.replace("–", " ")  # le tiret moyen
    text = text.replace("‑", " ")  # un autre tiret bizarre 
    text = text.replace("-", " ")  # un tiret normal 

    text = text.replace("“", " ") # je supprime l'apostrophe 


    start = text.find("*** start")
    end = text.find("*** end")

    if start != -1 and end != -1: # si g bien trouver le debut et la fin
        text = text[start:end]

    return text
    


def tokenize_words(text): # fonction qui decoupe les text et renvoi en liste de mots
    return word_tokenize(text)

def tokenize_sentences(text): # fonction qui decoupe les phrases et renvoi en liste de phrases
    return sent_tokenize(text)
 
