/* Cette variable sorti qui va accueillir de nouvelles div */
/*const model ="llama2:latest"*/




//  const model ="gpt-oss:120b-cloud"
// const model ="gpt-oss:20b"
//  const model ="gemma4:31b-cloud"
const model ="gemma4:e2b"

async function* GPT ( message_history ) {
  
  


  
  fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: {  
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      "model": model
      
       
      })
    })
  

  /* Je prépare une variable (response) qui va accueillir la réponse de ollama en streaming  */
  const ctrl = new AbortController();

  
  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: {  
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: model,
      messages: message_history,
      tools: tools,
      
      think : "high",
      stream: true
      
    }),
    signal: ctrl.signal
  });
  
  
  
  /* Je récupère la réponse puis je la décortique | Je reçois cette dernière en décimal */
  const la = response.body.getReader();

  /* Je prépare un décodeur qui va décoder ses valeurs décimales en str */
  const decodeur = new TextDecoder();

  /* Je fais une boucle while toujours relanc pour lire la réponse du modèle */ 

  while(true){

    /* J'ai fait une variable qui va contenir la fin ou non du streaming */
    const {done , value} = await la.read();
    
    /* Si la réponse rentre dans le down on arrête la boucle faisant paraître la fin de la réponse*/
    if (done) break;

    let no_parse_json_g = decodeur.decode(value , {stream :false});
    

    no_parse_json_g = no_parse_json_g.split('}\n');
   
    no_parse_json_g.splice(-1);
     
   
   
    
    for (const dic of no_parse_json_g){
      
      
      const a = dic+"}"
      
        
        const parse_json  = JSON.parse(a.trim());
      
       
       
       
        

        if ((parse_json).message.content){
          const text_Chunk = parse_json.message.content
          yield  text_Chunk;
        }


        if(parse_json.message.tool_calls){
          let get_tools;
          let departure_city;
          let arrival_city;
          get_tools = (parse_json).message.tool_calls[0]
          get_tools  = get_tools.function
          get_tools  =get_tools.arguments 


          for (const [key, value] of Object.entries(get_tools)) {
            if (key == "departure_city"){
              departure_city = value
            }
            if (key == "arrival_city"){
              arrival_city = value
              

            }
          }

    
          if (departure_city && arrival_city){
            if  (departure_city.length >= 3 && arrival_city.length >= 3 && departure_city !== "unknown"){
            
              yield({tools : search_db(departure_city , arrival_city)})

            }
          }
          
        }
      }
    }
  }

