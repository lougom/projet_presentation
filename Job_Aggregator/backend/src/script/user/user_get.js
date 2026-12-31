// je viens chercher dans ma db si existe


const db = require('../../config/db.js');


async function getUserById(id) {
    
    const [rows] = await db.promise().query('SELECT email , name , firstname , phone_number , localisation , tag , description , followed_post_id , role  FROM user WHERE id = ?',[id]);
    
    return rows[0];
}

module.exports = getUserById;