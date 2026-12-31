const db = require('../../config/db');
const maDate = new Date();
const dotenv = require('dotenv')
const path = require("path");
dotenv.config({ path: path.join(__dirname,"../../.env")});

async function auto_db_implementation_job () {
  id = 0; 

  
  for (let index = 1; index <= 15; index++) {
    
    const url = `https://epi-api.welovedevs.com/v1?page=${index}&size=100`;

    const reponse = await fetch(url, {
    method: "GET",
    headers: {
        "Content-Type": "application/json",
        'X-API-Key': process.env.X_API_KEY
    }});




    if (!reponse.ok) {
      throw new Error(`Statut de réponse : ${reponse.status}`);
    }
    

    let resultat = await reponse.json();
    if (resultat?.values){
      
      
      for (let data of Object.entries(resultat?.values)){
        
        data = data[1]        
        
        let push_in_db= [];
        /* id */
        push_in_db.push(id);
        /*title */
        // console.log(data.title)
        if (data?.title){
          push_in_db.push(String(data.title));
        }else{
          push_in_db.push("");
        }
        
        /*companyName */
        // console.log(data.smallCompany.companyName)
        if(data?.smallCompany?.companyName){
          push_in_db.push(String(data?.smallCompany?.companyName));
  
        }else{
          push_in_db.push("");
        }
        /*descriptionPreview */
        // console.log(data.descriptionPreview)
        if(data?.descriptionPreview){
          push_in_db.push(String(data?.descriptionPreview));
  
        }else{
          push_in_db.push("");
        }
        /*formattedPlaces */
        // console.log(data.formattedPlaces)
        if(data?.formattedPlaces){
          push_in_db.push(String(data?.formattedPlaces));
  
        }else{
          push_in_db.push("");
        }
        /*profession_fr */
        // console.log(data.profession.langContent.fr.name)
        
        if(data?.profession?.langContent?.fr?.name) {
          push_in_db.push(String(data?.profession?.langContent?.fr?.name));
  
        }else{
          push_in_db.push("");
        }
        /*skillsList */
        if(data?.skillsList){
  
          let skillsList_fin = [];
          for (const all_ of Object(data?.skillsList)){
            skillsList_fin.push(String(all_?.name));
          }
          /*skillsList_fin */
          // console.log(skillsList_fin)
          push_in_db.push(String(skillsList_fin));
        }else{
          push_in_db.push("");
        }
        /*requiredExperience */
        // console.log(data.details.requiredExperience);
        if(data?.details?.requiredExperience){
          push_in_db.push(String(data.details.requiredExperience));
  
        }else{
          push_in_db.push("");
        }
        /*contractTypes */
        // console.log(data.contractTypes);
        if(data?.contractTypes){
          push_in_db.push(String(data?.contractTypes));
  
        }else{
          push_in_db.push("");
        }
        /*fallbackGalleryUrl */
        // console.log(data.smallCompany.fallbackGalleryUrl);
        
        if(data?.smallCompany?.fallbackGalleryUrl){
          push_in_db.push(String(data?.smallCompany?.fallbackGalleryUrl));
        }else{
          push_in_db.push("");
        }
  
        push_in_db.push(maDate.toLocaleDateString("en"))
  
        id++ ;         
  
        db.query('REPLACE INTO business (id, title, companyName, descriptionPreview, formattedPlaces, profession, skillsList, requiredExperience, contractTypes, fallbackGalleryUrl, date)  VALUES (?,?,?,?,?,?,?,?,?,?,?)',
           push_in_db,
          
          (err, result) => {
            if (err) {
              console.error("error to INSERT ",  err);                                 
            }
          }
        );
      };

    }else{
      console.error("on values", resultat);     
    } 
   
    await new Promise(_ => setTimeout(_, 1000));  
 };
  
  return délite(id); 
}

async function délite (id){
  let sql = `DELETE FROM business 
  WHERE id >  ${id}`;
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
    }
  }); 
  return ({message :"fini"});
  
}

module.exports = auto_db_implementation_job;