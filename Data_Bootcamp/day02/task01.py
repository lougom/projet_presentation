class Athlete:
    def __init__(self,_name,_country,_birthdate):
      self.name =_name
      self.country =_country
      self.birthdate =_birthdate
      self._championship_name = []
      self._rank = []
      self.o = 0
     
      
      

      

    def add_record(self,_championship_name ,_rank):
        
        if  _championship_name not in  self._championship_name:
            
            self._championship_name.append(_championship_name)
            self._rank.append(_rank)
            
        else :
        
            self._championship_name = [_championship_name] 
            self._rank = [_rank]

        if len(_championship_name) <1 or _rank <=0:
            raise ValueError()
       
           

      
    def print(self):
        print(f"My name is {self.name}, from {self.country}.\nMy birth date is {self.birthdate}.")
       
        if self._rank != []:
            if self.o == 0:
                self.o = 1
                print(f"My records are:")
        
            for x in range(len(self._rank)) :
                print(f"Rank {self._rank[x]} at the {self._championship_name[x]}")
          
        
    