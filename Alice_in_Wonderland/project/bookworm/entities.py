# j'importe la bibliotheque qui va me permettre d'analyser le texte 
import spacy
import subprocess
import sys 

def Start_model():
    try:
        spacy.load("en_core_web_sm")
        return
    except OSError :

        subprocess.run([sys.executable, "-m", "spacy", "download", "en_core_web_sm"],check=False)
        Start_model()

def extract_entities(text : str):
    Start_model()
    nlp = spacy.load("en_core_web_sm")
    nlp.max_length = len(text)
    doc = nlp(text)
    entities = []

    characters = set()
    locations = set()

    for ent in doc.ents:
        if ent.label_ == "PERSON":
            characters.add(ent.text)
        elif ent.label_ in ["GPE","LOC"]:
            locations.add(ent.text)            
            entities.append(ent.text) # on ajoute le nom de l'entitie dans la liste 

    
    entities = list(set(entities)) # j'enleves les doublons sur les entities
    

    return {
        "characters": sorted(characters),
        "locations": sorted(locations)
    }