
import requests

def groups_dict(token: str)-> dict:

    url = "https://graph.microsoft.com/v1.0/me/transitiveMemberOf/microsoft.graph.group?$count=true"

    headers = {
    "Authorization": f"Bearer {token}",
    "ConsistencyLevel": "eventual"
    }

    group_dict = {}
    next_url = url  

    while next_url:
        response = requests.get(next_url, headers=headers)
        
        data = response.json()
        
       
        for item in data.get('value', []):
            group_id = item['id']
            
            group_type = item.get('groupTypes')[0] 
            if item.get('groupTypes'):
                 group_dict[group_id] = group_type

        
        next_url = data.get('@odata.nextLink')

    return group_dict
