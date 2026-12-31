import heapq # j'importe la bibliotheque qui sert a trouver les plus grand elements dans une liste

from. import preprocess 


def summarize(text, t=1):
    phrase = preprocess.tokenize_sentences(text) # je transforme le texte en liste

    long = set(heapq.nlargest(t, phrase, key=len)) 

    summary = []

    for t in phrase:
        if t in long:
            summary.append(t)

    return " ".join(summary) # je "recolle" les phrases et je les ajoute a summary