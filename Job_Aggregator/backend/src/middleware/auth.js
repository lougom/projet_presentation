// ce fichier a pour but de verifier le token
require('dotenv').config(); 
const jwt = require('jsonwebtoken');
const db = require('../config/db');

function authMiddleware(req,res,next) { 

    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) {
        
        return res.status(401).json({error : "No token provided"}); 
    }

    try {
        const decoded = jwt.verify(token,process.env.JWT_SECRET);

        db.query('SELECT role FROM user WHERE id = ?', [decoded.id], async (err, [results]) => {
            if (err) {
                return res.status(401).json({ error: 'Invalid email or password' });       
            }else{

                if(['admin' , 'user'].includes(results?.role)){
                    
                    
                    const decoded = jwt.verify(token,process.env.JWT_SECRET);
                    next();
                    return req.user = decoded;
                    
                }else{
                   
                    
                    return res.status(403).json({ error: 'your ar ban' }); 
                    
                }
                
            }
            
            
        });
        

        
    }   catch(err){
        return res.status(401).json({error : "Invalid token"});

    }
}

module.exports =authMiddleware; 