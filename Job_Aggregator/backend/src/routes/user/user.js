
const express = require('express')
const router = express.Router();
const jwt = require('jsonwebtoken');





const getUserById = require('../../script/user/user_get');
const modifyUserById = require('../../script/user/user_modify');

router.get("/get_profiler",async (req,res) => {
    const token = req.headers['authorization']?.split(' ')[1];  
    const decoded = jwt.verify(token,process.env.JWT_SECRET);
    const user = await getUserById(decoded.id);
    
    try {

        if(!user) {
            return res.status(404).json({error: 'User not found'});
        }
        res.json(user);
    }   catch(err) {
        res.status(500).json({error: err.message});
    }
});

router.post("/modif_profiler",async (req,res) => {
    const token = req.headers['authorization']?.split(' ')[1];  
    const decoded = jwt.verify(token,process.env.JWT_SECRET);
    const user = await modifyUserById(decoded.id , req.body);
    
    try {

        if(!user) {
            return res.status(404).json({error: 'User not found'});
        }
        res.json(user);
    }   catch(err) {
        res.status(500).json({error: err.message});
    }
});

module.exports = router