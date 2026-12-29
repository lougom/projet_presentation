from fastmcp import FastMCP
import asyncio
# Create an MCP server with a name and description
import requests
from datetime import datetime

mcp = FastMCP(
    name="My Server",

)


jwt = "api-key-8sHDX8WrNS"
base_url = "https://valise-demo.fabricube.icube-sa.ch"
@mcp.tool()
def date_Today():
 return datetime.today().strftime("%Y-%m-%d-%h")
    

@mcp.tool()
def taskCreate(title_Task: str , date_start:str , date_end:str , tags : list[str]) -> str:
    """ Demande confirmation avant de lancer cet outil"""
    # URL
    url = f"{base_url}/api/v1/task/create"
    # Heder
    # Body 
    body = {
        "title": str(title_Task),
        "tags": tags,
        "start" : date_start,
        "end": date_end
        
        }

    headers = ({"Content-Type" : "application/json","jwt" : jwt})   
    
    response = requests.post(url,
                            headers = headers,
                            json=body,
                                )

    if response.status_code != 200:

        return f"Problème lors de la création de la Task code {response.status_code}"
    
    return f"Création faite de la Task code {response.status_code}"


@mcp.tool()
def get_task(date_start:str , date_end:str , title = False , tags = False) -> str:

    """
    Paramètres:  
        date_start : Date de début
        date_end : Date de fin
        tags : Arguments pour faire une meilleure recherche facultatif
    
    format de sortie du LLM:  
        Tu dois renvoyer les informations sous forme de tableau."""
    if title:
        title = f"&title={title}"
    if tags:
        tags = f"&tags={tags}"

    # URL
    url = f"{base_url}/api/v1/fabricube/mes/tasks?until={date_end}&from={date_start}{title}{tags}&jwt=api-key-ClgO1cMA8k&limit=5"
    # Heder
    # Body 
    # body = {
    #     "title": str(title_Task),
    #     "tags": ["louis"],
    #     "start" : date_start,
    #     "end": date_end
    #     }

    headers = ({"Content-Type" : "application/json","jwt" : jwt})   
    
    response = requests.get(url,
                            headers = headers
                            )

    if response.status_code != 200:

        return f"Problème code {response.status_code}"
    
    return f"{response.json()}"





async def main():
    # Use run_async() in async contexts
    await mcp.run_async(transport="http", port=5080)
if __name__ == "__main__":
    asyncio.run(main())
    