
const express = require('express');
const router = express.Router();
const db_restore = require('../../script/db/auto_reset_db');
const db_modifier = require('../../script/db/modify_role_db');
const db_delite  = require('../../script/db/db_delite_role');
const db_get  = require('../../script/db/get_role_db');


router.get("/db_restore",async (req,res) => {
    const restore_db = await db_restore();
    
    res.json(restore_db);
    
});

router.patch("/db_modifier",async (req,res) => {
    const modif_db = await db_modifier(req.body);
    
    res.json(modif_db);
    
});

router.delete ("/db_delete",async (req,res) => {
    const deletef_db = await db_delite(req.body);
    
    res.json(deletef_db);
    
});

router.get ("/db_get",async (req,res) => {

    
    const db_delite = await db_get(req.body);
    
    res.json(db_delite);
    
});


module.exports = router;