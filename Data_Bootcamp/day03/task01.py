
import requests
import json
def my_mail(token: str)-> str :

    url = "https://graph.microsoft.com/v1.0/me"

    headers = {
    "Authorization": f"Bearer {token}"
    }

    Réponse  = requests.get(url , headers=headers )
    data =  Réponse.json()
    if data["mail"] is not None:
        return (data["mail"])
    else:
        return (data["userPrincipalName"])
      