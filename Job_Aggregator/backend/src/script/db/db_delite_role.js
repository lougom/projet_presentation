const db = require('../../config/db');

async function delete_db (data){

    const sql = `DELETE FROM business WHERE id = ?;`;

    const values = [
        String(data?.id)
    ];
    return new Promise((resolve, reject) => {
        db.query(sql, values,
            (err, result) => {
                if (err) {
                    console.error("error to DELETE ",  err);                                 
                    resolve ({error:  err});
                }else{
                     
                    if(result.affectedRows == 0) resolve ({erro : `This rule ${data?.id || undefined} doesn't exist`});
                    
                    resolve ({message : `Successful to delete the role ${data?.id}`});
                }
            }
        );
    });
}

module.exports = delete_db;

