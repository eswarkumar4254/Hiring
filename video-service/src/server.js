require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const sessionRoutes = require('./routes/sessionRoutes');
const setupSignaling = require('./socket/signaling');

const app = express();
const server = http.createServer(app);

// Basic configuration
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve the testing client

// Routes
app.use('/sessions', sessionRoutes);

// Socket.IO Setup
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for the API service
    methods: ['GET', 'POST']
  }
});

// Initialize signaling logic
setupSignaling(io);

// Start Server
server.listen(PORT, () => {
  console.log(`Video Service API running on port ${PORT}`);
});
