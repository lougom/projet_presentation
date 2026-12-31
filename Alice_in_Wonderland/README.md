#  Bookworm Analyse automatique d’Alice in Wonderland

Ce projet a pour objectif d’analyser automatiquement le texte du livre Alice’s Adventures in Wonderland (Project de Gutenberg) et de produire une Book Card contenant :

- des informations générales sur le livre
- un résumé automatique
- les entités (personnages, lieux)
- la richesse lexicale
- les sujets principaux
- les livres similaires

Le projet est organisé en divers modules autonomes, élaborés de manière collaborative.

# 1. Architecture du projet : 

project/ 
	│── bookworm/ │ 
	├── preprocess.py │ 
	├── lexdiv.py │ 
	├── entities.py │ 
	├── summary.py │ 
	├── similarity.py │ 
	├── topics.py │ 
	├── info.py │ 
	├── card.py
	│── download.py 
	│── test.py 
	│── README.md 
	│── requirements.txt
  
# 2. Répartition du travail : 

##  Travail de Tarek  
### **1. preprocess.py**

- Téléchargement du texte depuis Gutenberg

- Nettoyage du texte (suppression header/footer)

- Tokenisation en mots et phrases/texte (NLTK)

### **2. lexdiv.py**

Calcul de la richesse lexicale :

- `tok` : nombre total de mots

- `typ` : mots uniques

- `hap` : hapax (mots apparaissant une seule fois)

- `ttr` : type-token ratio je fqis une division

- `mwl` : longueur moyenne des mots

- `mwf` : fréquence moyenne des mots

Et je retourne sous forme de dictionnaire conforme au sujet.

### **3. entities.py**

Extraction des entités avec spaCy :

- PERSON → `characters`

- GPE / LOC → `locations`

Retour sous forme de dictionnaire :

```json

{

  "characters": [...],

  "locations": [...]

}
```

### **4. summary.py**

Résumé automatique basé sur les phrases les plus longues.


## Travail de ton collègue

### **1. download.py**

- Gestion du téléchargement des fichiers
    
- Vérification des chemins et erreurs
    

### **2. similarity.py**

- Utilisation de TF‑IDF (scikit‑learn)
    
- Calcul de similarité cosinus entre livres
    
- Construction d’un tableau pandas pour afficher les résultats
    

### **3. topics.py**

- Extraction de sujets (topic modeling)
    
- Vectorisation TF‑IDF
    
- Analyse des mots les plus importants
    

### **4. info.py**

- Extraction d’informations générales sur le livre :
    
    - titre
        
    - auteur
        
    - date
        
    - nombre de chapitres
        

### **5. card.py**

- Assemble toutes les données :
    
    - résumé
        
    - entités
        
    - diversité lexicale
        
    - sujets
        
    - similarité
        
    - informations générales
        
- Génère la **Book Card** finale sous forme de dictionnaire JSON.
    

# 3. Technologies & librairies utilisées : 

### **Python**

Langage principal du projet.

### **NLTK**

- Tokenisation des mots et phrases

### **spaCy**

- Extraction d’entités nommées (NER), bibliotheque qui va me permettre d'analyser le texte

### **BeautifulSoup**

- Mieux lire le HTML (si nécessaire pour certains téléchargements)

### **Requests**

- Téléchargement du texte depuis Gutenberg ( faire une requete GET par exemple)

### **scikit‑learn**

- TF‑IDF ( le detecteur de mots-cles) sert a savoir quel mots sont vraiment important dans le texte.

- Similarité cosinus ( Calcule a quel point deux textes se ressemblent ).

- Topic modeling (le trieur automatique) sert a decortiquer deux exemples.


### **pandas**

- Manipulation de tableaux pour la similarité

# 4. Exécution du projet

1. Installer les dépendances :

Code

```
pip install -r requirements.txt
```

2. Lancer un test simple :

Code

```
python3 test.py
```

3. Générer la Book Card complète :
    

Code

```
python3 card.py
```

# 5. test.py : 

Le fichier `test.py` permet de vérifier individuellement :

- l’extraction d’entités

- le nettoyage du texte

- la diversité lexicale


# 6. Conclusion

Ce projet nous a permis de :

- manipuler des outils NLP modernes (spaCy, NLTK)

- structurer un projet Python modulaire

- collaborer efficacement sur un code partagé et du travail partagé

- produire une analyse complète d’un texte.


La Book Card finale regroupe toutes les informations nécessaires pour comprendre et analyser automatiquement Alice in Wonderland.