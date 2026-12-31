const mysql = require('mysql2');
const dotenv = require('dotenv')
const path = require("path");
dotenv.config({ path: path.resolve("../.env")});

console.log("ENV LOADED:",{
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_ROOT_PASSWORD,
  database: process.env.MYSQL_DATABASE
});

const db = mysql.createPool({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_ROOT_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: 3306,
    waitForConnections: true,
    connectionLimit:10,
    queueLimit: 1
});


db.getConnection((err, connection) => {
  if(err){
    console.error("Error connection with DB : ", err.stack)
    return;
  }
  console.log("Connection successful with DB !");
  connection.release();
});

module.exports = db;
