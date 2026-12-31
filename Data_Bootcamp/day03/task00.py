
import requests
def test_connection(token: str)-> int :
    url = "https://graph.microsoft.com/v1.0/me"
    headers = {
    "Authorization": f"Bearer {token}"
    }
    Réponse  = requests.get(url , headers = headers)
    return Réponse.status_code