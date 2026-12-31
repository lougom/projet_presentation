const { json } = require('express');
const db = require('../../config/db');


function role_get_SQL() {
    return `SELECT role FROM user WHERE id = ?`;
}


async function get_role_user(id) {
    
   
    const sql = role_get_SQL();

    return new Promise((resolve, reject) => {

        db.query(sql,[id], async (err, [results]) => {
            
            if (err) {
                console.error(err);
                return resolve ({error : err}) ; 
            }else{           
                     
                if (results) {
                    return resolve({role :results.role });

                }else{
                    
                    return resolve( {error :"this user does not exist"});
                }
            } 
        });
    });
}

module.exports = get_role_user;