
const express = require('express');
const router = express.Router();

const change_role_users = require('../../script/role/select_role_query');
const get_role_user = require('../../script/role/get_role_query');



router.post("/down",async (req,res) => {
    const id = req?.body?.id;
    res.json(await role_up_down(id ,"-"));
})

router.post("/up",async (req,res) => {
    const id = req?.body?.id;    
    res.json(await role_up_down(id ,"+"));
    
})

async function role_up_down (id , up_down ) {
  
    

    try {
       
        
        const role_now = (await get_role_user(id));
        
        
        let roleg =undefined;
        if (role_now?.role){
          
            

            if (role_now.role == "banned" && up_down == "+" ) {
            roleg = "user";  
            }
    
            if (role_now.role == "user" && up_down == "+" ) {  
                roleg = "admin";
            }
    
            if (role_now.role ==  "admin" && up_down == "-" ) {
                roleg = "user"; 

            }
            if (role_now.role ==  "user" && up_down == "-" ) {
               roleg = "banned";
            } 
        }else{
            
            return role_now;
        }
         
         
         
          
        
        if(!id || !roleg) {
            return {error :`No possible to change the user ${id} to ${role_now.role}`};

        }else{
            
            return await change_role_users(roleg , id);
        }

    }   catch(err) {
       
        
        return {error : err}
    }
}

module.exports = router;