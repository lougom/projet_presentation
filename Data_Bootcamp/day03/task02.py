
import requests
import json
def groups_count(token: str)-> int :

    url = "https://graph.microsoft.com/v1.0/me/transitiveMemberOf/microsoft.graph.group?$count=true"

    headers = {
    "Authorization": f"Bearer {token}"
    }

    Réponse  = requests.get(url , headers=headers )
    data =  Réponse.json()

    return (len(data['value']))