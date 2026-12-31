const db = require ('../../config/db');

// take all todos 

async function getAllTodos(user_id) {
    
    const [result] = await db.promise().query(
        'SELECT * FROM todo WHERE user_id = ?', 
        [user_id] 
    );
    return result; 
}


async function suppression_todos_id_User(user_id) {
    const [result] = await db.promise().query(
        'DELETE FROM todo WHERE user_id = ?',
        [user_id]
    );
    return result
     
}


async function createTodo(title,description,due_time,status,user_id , created_at) {
    
    const [result] = await db.promise().query(
        'INSERT INTO todo (title,description,due_time,status,user_id,created_at) VALUES (?,?,?,?,?,?)',
        [title,description,due_time,status, user_id,created_at]
    );
    return result;
}

module.exports = {getAllTodos, createTodo , suppression_todos_id_User};