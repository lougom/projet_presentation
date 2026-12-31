const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2');
const dotenv = require('dotenv');
dotenv.config();

router.post('/register', async (req, res) => {
    const { email, password, name, firstname } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 8);
        

        db.query(
            'INSERT INTO users (email, password, name, firstname) VALUES (?, ?, ?, ?)',
            [email, hashedPassword, name, firstname],
            (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        return res.status(409).json({ error: 'Email already exists' });
                    }
                    return res.status(500).json({ error: err.message });
                }
                
                // Pour une connexion sans passer par Login Après register. \/
                const token = jwt.sign(
                { userId: result.insertId },
                process.env.JWT_SECRET,
                { expiresIn: '1h' })
                //     /\           

                res.status(201).json({ message: 'User created', userId: result.insertId , jwt: token });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// PHOTO \/

router.post('/register_photo',express.json({ limit: "10mb" }), async (req, res) => {
    const { photo1 , city_User , Perimeter_km , id } = req.body;
    
    try {

        db.query(
            'UPDATE `users` SET `photo` = (?) , `City-User` = (?) , `Perimeter_km` = (?) WHERE `id`= (?)',
            [photo1 , city_User , Perimeter_km , id],
            (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        return res.status(409).json({ error: 'Email already exists' });
                    }
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({ message: 'photo created', userId: result.insertId });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});


router.post('/login', (req, res) => {

    const { email, password } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err || results.length === 0) {
            return res.status(401).json({ error: 'User not found' });
        }

        const user = results[0];
        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({ error: 'Wrong password' });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.json({ message: 'Login successful', token });
    });
});

router.post('/jwt', (req , res) =>{

 
  try {
    const decoded = jwt.verify(req.body.jwt, process.env.JWT_SECRET);
    
    return res.json({ valid: true, decoded });

  } catch (err) {

    return res.status(401).json({ valid: false, error: err.message });
  }
})


module.exports = router