import requests
from bs4 import BeautifulSoup

class task00 :
  @staticmethod
  ## Bonne pratique \/
  def build_headers( user_agent: str | None = None) -> dict:
    if user_agent is None:
        user_agent = "EpitechDataBootcamp/1.0 (+https://epitech.eu)"

    return { "User-Agent": user_agent }
  
  @staticmethod
  def normalize_url(url: str) -> str:
    url = url.strip()

    if not url.startswith(("http://", "https://")):
        url = "http://" + url

    return url
   ## Bonne pratique /\




def get_html( url: str, *, timeout: float = 5.0, retries: int = 2,):

    for i in range(retries):
        
        try :
            url = task00.normalize_url(url)
            headers = task00.build_headers()
            
            response = requests.get(    
                url,
                headers=headers,
                timeout=timeout
            )
            response.raise_for_status()
            soup = BeautifulSoup(response.text, "html.parser")
            
            return soup 
        
        except Exception  as la :
           last_exception =la
        raise last_exception   
    

