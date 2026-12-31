const db = require('../../config/db');


function role_modification_SQL() {
    
    
    return `UPDATE user SET role = ? WHERE id = ?`;
}


async function get_role_users(role,id) {
    
   
    
    const sql = role_modification_SQL()
    return new Promise((resolve, reject) => {

        db.query(sql,[role,id], async (err, results) => {
            
            if (err) {
                return resolve({error : err});

            }else{                
                if (results?.affectedRows !== 0 ) {
                    return resolve({message : "Successfully to change the role for this user "+id+" to "+role}); 
                }else{
                    return resolve(false);
                }
            } 
        });
    });
}

module.exports = get_role_users;