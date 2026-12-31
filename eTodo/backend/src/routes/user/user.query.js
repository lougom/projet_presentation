// je viens chercher m
const db = require ('../../config/db.js');

async function getUserById(id) {
    const [rows] = await db.promise().query('SELECT * FROM user WHERE id = ?',[id]);
    return rows[0];
}
    
module.exports = {getUserById};
