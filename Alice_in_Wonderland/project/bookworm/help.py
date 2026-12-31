import sys 

# Récupération de la commande dans le terminal 
cmd = sys.argv[1:]

# Bloc permettant d'avoir des informations sur scripts  .py
if "-help" in cmd:
     print("Tu peux utiliser la commande ( --download )Pour effectuer l'installation de tous les fichiers txt")
     print("Tu peux utiliser la commande ( --similar ) Pour effectuer la factorisation")
     print("Tu peux utiliser la commande ( --topics ) Pour récolter le top 10 des mot Alors chapitre en fonction de l'iD du livre.  ")
  