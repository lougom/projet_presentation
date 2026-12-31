import json

class Budget :
    def __init__(self,filename = None ):
        
        self.filename = filename
        
        
        if filename != None :
         
        
            with open(filename, "r") as fichier:
                contenu = json.load(fichier)

                
                if "transactions" not in contenu:
                    raise ValueError()
                
                elif type(contenu["transactions"]) is not list:
                    raise ValueError()
                
                self.data_json=contenu


            
          
            
    def print_transactions(self):
        list = self.data_json["transactions"]
        
        
        for i in range (len(list)):

            if list[i] <0 :
                print("You spent",f"{list[i]* -1 :.2f}","euros")

            elif  list[i] == 0 :
                pass  

            else :
                print("You received",f"{list[i]:.2f}","euros")
                