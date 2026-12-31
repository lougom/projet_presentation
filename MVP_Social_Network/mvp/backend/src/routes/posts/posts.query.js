const db = require('../../config/db');

async function getAllPosts() {
    const [rows] = await db.promise().query('SELECT * FROM posts ORDER BY created_at DESC');
    return rows;
}

async function createPost(userId, data) {
    const { type, title, description, image, price, location } = data;
    await db.promise().query(
        'INSERT INTO posts (user_id, type, title, description, image, price, location) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [userId, type, title, description, image, price, location]
    );
    return { success: true };
}

module.exports = { getAllPosts, createPost };
