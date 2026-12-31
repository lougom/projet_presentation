
const express = require('express');
const router = express.Router();
const get_all_user = require('../../script/user/user_get_all');

router.get("/get_All_user",async (req,res) => {
    
    return res.status(200).json({message : await get_all_user()});
            
});

module.exports = router;