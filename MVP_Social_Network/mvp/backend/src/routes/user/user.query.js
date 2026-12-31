const db = require('../../config/db.js');

// GET user by ID
async function getUserById(id) {
    const [rows] = await db.promise().query(
        'SELECT id, name, email, photo, FROM html WHERE id = ?',
        [id]    
    );
    return rows[0];
}

// UPDATE user
async function updateUser(id, data) {
    const { name, photo } = data;

    await db.promise().query(
        'UPDATE user SET name = ?, photo = ? WHERE id = ?',
        [name, photo, id]
    );

    return getUserById(id);
}

module.exports = { getUserById, updateUser };
