
import requests
import json
def my_teams(token: str)-> list:

    url = "https://graph.microsoft.com/v1.0/me/joinedTeams"

    headers = {
    "Authorization": f"Bearer {token}"
    }

    Réponse  = requests.get(url , headers=headers )
    data =  Réponse.json()
    id_time =[]
#    for x in data['value'] :
#          ID_Group = x['id']:x['groupTypes']
    for x in data['value']:
        id_time.append(x['id'])
 
             
        
    return id_time

