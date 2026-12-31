class Budget:
    def __init__(self):
        self.list = []
        
    

    def add_transactions(self,list):
        self.list+= list
        
    
    def print_transactions (self):
        list= self.list
      
        for i in range (len(list)):
            if list[i] <0 :
                print("You spent",f"{list[i]* -1 :.2f}","euros")

            elif  list[i] == 0 :
                pass  

            else :
                print("You received",f"{list[i]:.2f}","euros")
        return 



    def print_sorted_transactions(self):
        list= self.list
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
        



