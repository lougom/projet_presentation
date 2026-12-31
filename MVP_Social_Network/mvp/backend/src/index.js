const express = require('express');
const dotenv = require("dotenv");
dotenv.config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
// CORS middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});

// Import routes
const authRoutes = require('./routes/auth/auth');
const userRoutes = require('./routes/user/user');
const postsRoutes = require('./routes/posts/posts'); // NOUVEAU
const messagesRoutes = require('./routes/messages/messages'); // NOUVEAU

// Import middleware
const authMiddleware = require('./middleware/auth');
const notFound = require('./middleware/notFound');

// Routes
app.use('/auth', authRoutes);
app.use('/user', authMiddleware, userRoutes);
app.use('/posts', authMiddleware, postsRoutes);
app.use('/messages', authMiddleware, messagesRoutes);

// Test route
app.get('/', (req, res) => {
  res.send("Welcome to my HelpHub API");
});

// if error
app.use(notFound);

// Launch server
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`server launched on port ${3000}`);
});
