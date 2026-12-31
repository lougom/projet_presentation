const mysql = require('mysql2');
require('dotenv').config(); 


const dbConfig = {

    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS ,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Affichage pour debug (SANS afficher le mot de passe en entier pour la sécurité)


const db = mysql.createPool(dbConfig);

// Vérification de la connexion
db.getConnection((err, connection) => {
    if (err) {
        console.error("Erreur de connexion à la DB :", err.message);
    } else {
        console.log("Connexion réussie à la base de données !");
        connection.release();
    }
});

module.exports = db;