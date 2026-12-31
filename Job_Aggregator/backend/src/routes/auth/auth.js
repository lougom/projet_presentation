
const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const loginLimiter = require('../../middleware/AuthLimit');


router.post('/register', async(req, res) => {
        

    const {email, password, name, firstname, phone_number, localisation, tag} = req.body 

    try {
    const hashedPassword = await bcrypt.hash(password, 8);

   
   
    db.query('INSERT INTO user(email, password, name, firstname,phone_number,localisation,tag) VALUES (?,?,?,?,?,?,?)',
        [String(email),String(hashedPassword),String(name),String(firstname),String(phone_number),String(localisation),String(tag)],
        (err, result) => {
            if (err) {
               if (err.code === 'ER_DUP_ENTRY') { 
                    return res.status(409).json({ error: 'Email already exists'});  
               }
                return res.status(500).json({ error: err.message });
                
            }
            db.query('SELECT * FROM user WHERE email = ?', [String(email)], async (err, results) => {
                if (err || results.length === 0) {
                    return res.status(401).json({ error: 'Invalid email or password' });
                    
                }
                const user = results[0];
                const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h'});
                res.status(201).json({ message: 'User created', userId: result.insertId , token : token });
            });
           }
    );
   } catch (error) {
    res.status(500).json({error: 'Error server'}); 
   }
});

async function name(params) {


}

router.post('/login', loginLimiter, (req, res) => {

    const {email, password} = req.body;

   db.query('SELECT * FROM user WHERE email = ?', [String(email)], async (err, results) => {
    if (err || results.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

        const user = results[0];
        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({ error: 'Invalid email or password'});
        }

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h'});
        res.json({ message: 'Login sucessful', token : token});
    });
});



module.exports = router