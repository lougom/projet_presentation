from bs4 import BeautifulSoup
import sys 
from collections import Counter
import nltk
from nltk.corpus import stopwords


nltk.download("stopwords", quiet=True)

def topics(text, l=10):

    words = nltk.word_tokenize(text) # Tokenisation

    stops = set(stopwords.words("english")) # les mots inutiles

    words = [w for w in words if w.isalpha()] # je garde seulment les mots avec des lettres

    words = [w for w in words if w not in stops] # j'enleve les mots qui servent a rien

    # Compter les mots
    freq = Counter(words) # je compte les mots avec counter

    return freq.most_common(l) # retourner les mots + frequents