// je viens chercher dans ma db si existe


const db = require('../../config/db.js');


async function getUserAll() {
    
    const [rows] = await db.promise().query('SELECT * FROM user ');
    
    return rows;    
}

module.exports = getUserAll;