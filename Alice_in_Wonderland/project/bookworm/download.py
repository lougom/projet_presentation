import requests
import os

# Je récupère dans le terminal la commande de l'utilisateur de l'i D du livre.
base = os.path.dirname(__file__)
     
def download():
    Book = [11,12,16,55,113,120,236,108,834,863,1661,61262,69087,70114,35,36,84,159,164,345,68283]
    os.makedirs(os.path.join((os.path.dirname(__file__)),"books"), exist_ok=True)
    for a in os.listdir(os.path.join((os.path.dirname(__file__)),"books")):
        id, text = a.split(".")
        while int(id) in Book:
          Book.remove(int(id))

    for id in Book:
        
        url = f"https://www.gutenberg.org/files/{id}/{id}-0.txt"
        response = requests.get(url)
        
        with open(os.path.join(base,"books", f"{id}.txt"), "w", encoding="utf-8") as t:
            t.write(response.text)
