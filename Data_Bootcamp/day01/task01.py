def print_transactions(list:list[float]):
    for i in range (len(list)):

        if list[i] <0 :
            print("You spent",f"{list[i]* -1 :.2f}","euros")

        elif  list[i] == 0 :
            pass  

        else :
            print("You received",f"{list[i]:.2f}","euros")
    return 
