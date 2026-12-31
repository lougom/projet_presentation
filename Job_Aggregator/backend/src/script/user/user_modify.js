// je viens chercher dans ma db si existe


const db = require('../../config/db.js');


async function modifyUserById(id , body ) {
   
    
    
    const sql = `
    UPDATE user
    SET 
        email = ?, 
        name = ?, 
        firstname = ?, 
        phone_number = ?, 
        localisation = ?, 
        tag = ?, 
        description = ?, 
        followed_post_id = ?
    WHERE id = ?
    `;
        const values = [
        String(body?.email), 
        String(body?.name), 
        String(body?.firstname), 
        String(body?.phone_number), 
        String(body?.localisation), 
    String(body?.tag), 
        String(body?.description), 
        String(body?.followed_post_id), 
        String(id)
    ];
    if (values.includes("") || !(body?.email).includes("@")) return ({error : "error no values in yor email"});
    if (!((body?.phone_number).length == 10)) return ({error : "error no values in yor phone number"});

    const [rows] = await db.promise().query(sql, values);
    
    return rows;
}

module.exports = modifyUserById;