const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config({ path: path.join(__dirname,'.env')}); // je dit a dotenv d'aller chercher le .env un dossier au dessus



const app = express();

app.use(cors());
app.use(express.json()); // ca permet de lire les donnees JSON qui sont envoyer par les clients 



// les middlewares pour CORS

app.use((req,res,next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});



// import my routes : 
const db = require('./config/db');
const authRoutes = require('./routes/auth/auth');
const userRoutes = require('./routes/user/user');
const jobRoutes = require('./routes/jobs/jobs');
const aiRoutes = require('./routes/ai/summari/ai');
const adminRoutes_user = require('./routes/admin/change_role');
const adminRoutes_db = require('./routes/admin/db_up_or_alter');
const adminRoutes_get = require('./routes/admin/get');

// import my middleware : 

const authMiddleware = require('./middleware/auth');
const adminMiddleware = require('./middleware/auth_admin');
const notFound = require('./middleware/notFound');


// routes 
app.use('/auth',authRoutes); // for my routes (login et register)
app.use('/user',authMiddleware, userRoutes); // routes protect user
app.use('/jobs', authMiddleware ,jobRoutes); // ma route pour les jobs qui sont sur l'API
app.use('/ai' ,aiRoutes); // ma route pour les jobs qui sont sur l'API
app.use('/admin',adminMiddleware, adminRoutes_get);// ma route pour les administrateurs pour la db
app.use('/admin', adminMiddleware ,adminRoutes_user); // ma route pour les administrateurs 
app.use('/admin',adminMiddleware, adminRoutes_db);// ma route pour les administrateurs pour la db



// un test 

app.get('/',(req,res) => {
    res.send("Bienvenue sur mon test API")
});



// si erreurs de mes routes : 
app.use(notFound);
  
// pour lancer le serveur
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Serveur lancer sur le port ${port}`)
  });
