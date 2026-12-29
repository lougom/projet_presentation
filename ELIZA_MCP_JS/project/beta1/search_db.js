function search_db(START, TO) {

    
    let id  = 0
    get_search = null ;
    for (const a of vols){  
        if (a.from == String(START).trim() && a.to == String(TO).trim() || a.from == String(TO).trim() && a.to == String(START).trim() ){
                    

            if (id == 0){
                get_search = {}
            }
            
            get_search [id] = a
            id++;
            
        }
    }
    if (get_search){
        
        
    return `Voici les informations pour Le vol demandé ${JSON.stringify(get_search)} Répondre en fonction de la conversation S'il y a un lien url L'écrire en markdown Ne surtout pas générer de tableaux markdown`
    }else{
      
        const data = (START +" a " + TO)
        
        
        return ` Tu dois répondre à l'utilisateur  (Il n'y a pas la destination : ${data} dans la base de données ) `
    }

  
}

