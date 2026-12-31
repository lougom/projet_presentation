const express = require('express');
const router = express.Router();


const { getAllTodos, createTodo , suppression_todos_id_User} = require('./todos.query');

router.get('/', async (req , res) => {
    
    try {
        const user_id = req.user.id;

        const todos = await getAllTodos(user_id);
        
        res.json(todos);
        

    } catch (err) {
        console.error('Erreur dans GET / todos :', err);
        res.status(500).json({ error: err.message });
    }
});





router.delete('/', async (req , res) => {
    try {
        const user_id = req.user.id;

        const todos = await suppression_todos_id_User(user_id);
        
        res.json(todos);
        

    } catch (err) {
        console.error('Erreur dans DELETE / todos :', err);
        res.status(500).json({ error: err.message });
    }
});



router.post('/', express.json(), async (req,res) => {
    try {
        const {title, description, due_time, status, user_id  ,created_at} = req.body;
        

        const result = await createTodo(title, description, due_time,status, user_id, created_at);
        
        res.status(201).json({ message: 'Todo created', id:result.insertId});
    }   catch(err) {
        res.status(500).json({error: err.message});
    }

});

module.exports = router;