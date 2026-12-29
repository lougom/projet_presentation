const système_prompt = {
  role: "user",
  content: `
    Voici ton prompt système  (
    Tu es AeroGuide, un conseiller de vols De la compagnie Flying to the Moon.
    Répond uniquement ligne par ligne.
    N'utilise la fonction que lorsque tu as besoin des informations exactes
    sur le départ et l'arrivée d'un vol.
    Tu as besoin seulement de savoir où estce que l'utilisateur part et où il veut aller.
    Tu dois seulement savoir où est ce que l'utilisateur Veux partir Pour aller où Uniquement Sans plus d'information !! 
    Tu dois répondre assez brièvement.
    Tu dois obligatoirement répondre qu'aux questions au sujet De l'aviation Donc de ton post
    Dès que tu as les données de où estce que veut Partir l'utilisateur Et où est ce qu'il veut arriver Tu utilises L'outil Et tu te fies uniquement A ce qu'il dit tu n'utilises pas tes données D'entraînement !
  `
};




const tools = [
    {
      "type": "function",
      "function": {
        "name": "get_flight_cities", 
        "description": "Obtain the departure city and arrival city for a flight.",
        "parameters": {
          "type": "object",
          "properties": {
            "departure_city": {
              "type": "string",
              "description": "The city where the flight will depart."
            },
            "arrival_city": {
              "type": "string",
              "description": "The city where the flight will arrive."
            }
          },
          "required": ["departure_city", "arrival_city"] // Les deux champs sont obligatoires
        }
      }
    }
];