from collections import Counter # outil qui permet de compter combien de fois un mot apparait


def lexical_diversity(words):

    if not words:
        return {
            "tok": 0,
            "typ": 0,
            "hap": 0,
            "ttr": 0.0,
            "mwl": 0.0,
            "mwf": 0.0
        }
    
    tok = len(words) # je compte combien de nombre total de mots 

    counts = Counter(words) # combien de fois chaque mot revient exemple si ya tarek tarek en dict ca donne "Tarek" : 2

    typ = len(counts) # combien de mots uniques

    hap = sum(1 for t in counts.values() if t == 1) # nombre de mots qui apparaissent une fois seulement
    ttr = f"{(typ / tok):.3f}" # c la mesure de richesse lexical

    mwl = f"{(sum(len(l) for l in words) / tok):.3f}" # longueur moyenne de mots en caracteres

    mwf = f"{(tok / typ if typ != 0 else 0.0):.3f}"  # combien de fois en moyenne un mot unique apparait 

    return {
            "tok": tok, # les tokens (le texte)
            "typ": typ, # les types
            "hap": hap, # les mots uniques
            "ttr": ttr, # richesse lexicale mots differents / mots totaux
            "mwl": mwl, # longueur moyenne des mots (en lettres)
            "mwf": mwf  # moyenne d'apparition de mots uniques  
           }