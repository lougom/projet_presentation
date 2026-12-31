const express = require('express');
const router = express.Router();
const db = require('../../config/db') 


router.get('/', (req,res) => {
    
    // je vais chercher les infos sur la db et je creer un tableau vides 
    let sql = "SELECT * FROM business WHERE 1=1";
    let valeurs = [];

    if (req.query.city) {
        
        // si l'utilisateur cherche une ville
        sql += " AND formattedPlaces LIKE ?";
        valeurs.push(`%${req.query.city}%`); 
    }   

    if (req.query.search) {
        
        sql += " AND skillsList LIKE ?";
        valeurs.push(`%${req.query.search}%`); 
    }   

    sql += " LIMIT 20";

    // je lance la recherche
    db.query(sql, valeurs, (error, results) => {
        if (error) {
            return res.status(500).json({ error: error.message }); 
            
        }
        
        return res.json(results);
    });
});


// routes pour les stats du Dashboard

router.get('/stats/cities', (req,res) => {

    // je compte combien de fois chaque ville apparait
     
const sql_2 = "SELECT formattedPlaces as city, COUNT(*) as count FROM business GROUP BY formattedPlaces ORDER BY count DESC LIMIT 5";

    db.query(sql_2, (err, results) => {
        if (err) {
            return res.status(500).json({ error: "Erreur DB"});
        }
        return res.json(results);
    });
});

router.get('/:id', (req,res) => {

    const jobId = req.params.id // on recupere l'ID passe selon l'URL exemple /jobs/12

    db.query('SELECT * FROM business WHERE id = ?', [jobId], (err,results) => {
        if (err) {
            return res.status(500).json({ error: err.message});
        }

        if (results.length === 0) {
            return res.status(404).json({ error: "Job non trouver"});
        }

        return res.json(results[0]); //je renvoi seulemet le premier resultat
    });
});

module.exports = router;