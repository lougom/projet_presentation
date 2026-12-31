def print_sorted_transactions(list:list[float]):
    # Fonction Python native trier une liste de façon croissant 
    liste_triee = sorted(list)
#------------------------------------------
    for i in range (len(liste_triee)):

        if liste_triee[i] <0 :
            print("You spent",f"{(liste_triee[i]*-1):.2f}","euros")

        elif  liste_triee[i] == 0 :
            pass  

        else :
            print("You received",f"{liste_triee[i]:.2f}","euros")
    return 

