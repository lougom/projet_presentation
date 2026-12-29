
const sorti = document.querySelector("chat");
let data_h = []
   
if (data_h.length ==0){
    data_h.push(système_prompt)

    data_h.push({
                role:  "user",
                content : " Vas y présente toi de manière courte "
            })
    GPT_()

}

const a = document.querySelector("body")

a.addEventListener('keydown', function(event) {
   
    // Vérifie si la touche pressée est "Enter"
    if (event.key === 'Enter') {
        
        const text_data_user  = String(document.querySelector("#input").value);
            
        if (text_data_user.length >0){
            Text_implementation(text_data_user)
        }

    }
})
        
document.querySelector("#Go").addEventListener("click", async () => {
    

    /* J'ai créé une variable qui va stocker le texte du input */
    const text_data_user  = String(document.querySelector("#input").value);
    if (text_data_user.length >0){
        Text_implementation(text_data_user)
    }
});





async function Text_implementation (text_data_user){


 




    data_h.push({
                role:  "user",
                content : text_data_user
            })
           

    /* J'enlève le contenu d'une input */
    document.querySelector("#input").value = null; 


    /* Ce bloc permet de créer une div span qui va contenir le message utilisateur */
    const text = document.createElement("span");
    text.tabIndex = 0;
    text.id = "user_message";
    const mesag = document.createElement("p");
    mesag.id = "text_user_message";
    mesag.textContent = (text_data_user);
    sorti.appendChild(text);
    text.appendChild(mesag);
    /*-------------------------------------------------------------------------------*/
    
    GPT_()
}

    

async function GPT_ (){
    
    /* Ce bloc permet de construire une div qui va contenir le message du chatbot */
        const text_gpt= document.createElement("span");
        text_gpt.id = "agent_message";
        text_gpt.tabIndex = 0;
        sorti.appendChild(text_gpt);
    
    /*-----------------------------------------------------------------------------*/


    const converter = new showdown.Converter();
    text_gpt.innerHTML = ""
    let agent_text = ""
    let tools_ok_no = false;
    run_GPT ()
    async function run_GPT (){
        for await (const chunk of GPT(data_h)){
            
            
            
          
            
            if (!chunk.tools){
            
            agent_text += (chunk);
                
            text_gpt.innerHTML = converter.makeHtml(agent_text)
            

            }else{
                // {"0":{"from":"Paris",
                //     "to":"Tokyo",
                //     "price":"400",
                //     "company":"Air France",
                //     "duration":"14h","when":"7 Juin 2026",
                //     "url":"https://www.airfrance.com"}
                // }

                    
                search_db(chunk.tools)
                tools_ok_no = true
                
                 
                data_h.push({
                    role:  "user",
                    content: String(chunk.tools)

                })
                
                run_GPT ()
                
            } 
                
            

        }
        if(!tools_ok_no){
            data_h.push({

                role:  "assistant",
                content : agent_text
            })
                    
        }else{
            
        }
    }
}
