const express = require('express');
const router = express.Router();

const { getUserById, updateUser } = require('./user.query');

// GET user by ID
router.get('/:id', async (req, res) => {
    try {
        const user = await getUserById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE user
router.put('/:id', async (req, res) => {
    try {
        const updated = await updateUser(req.params.id, req.body);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
