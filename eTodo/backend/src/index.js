const express = require('express');
const dotenv = require("dotenv");
dotenv.config();

const app = express();
app.use(express.json()); // permet de lire les donnees JSON envoyer par le client


// middleware home for CORS
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);  // Réponse immédiate au preflight
  }

  next();
});





// import my routes : 
const authRoutes = require('./routes/auth/auth');
const userRoutes = require('./routes/user/user');
const todosRoutes = require('./routes/todos/todos');


// import my middleware : 

const authMiddleware = require('./middleware/auth');
const notFound = require('./middleware/notFound');

// routes 
app.use('/auth',authRoutes); // for my routes (login et register)
app.use('/user',authMiddleware, userRoutes); // routes protect user
app.use('/todos',authMiddleware, todosRoutes); // routes protect todos 

// Test : 
app.get('/', (req, res) => {
  res.send("Welcome to my etodo API")
});

// if error with my routes : 
app.use(notFound);

// Launch server : 
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`server launched on the port ${port}`)
  });




// http://localhost:3000

// GET → pour lire des infos

// POST → pour envoyer des infos

// PUT → pour modifier des infos

// DELETE → pour supprimer des infos


