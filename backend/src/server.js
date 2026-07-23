const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config(); // Load local .env variables

const initBotManager = require('./bot_manager');

// Configuration
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const TELEGRAM_BOT_TOKEN = process.env.BOT_TOKEN;
const TELEGRAM_ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;

const app = express();
const server = http.createServer(app);

// 1. Configure Express CORS
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Configure Socket.IO CORS & Transports
const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Ensure polling fallback is enabled for web host stability (Render)
  transports: ['websocket', 'polling'],
});

// Initialize Telegram Bot Module
const bot = initBotManager(io, TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID);

// Socket.IO Lifecycle Handlers
io.on('connection', (socket) => {
  console.log(` Client connected: ${socket.id}`);

  // Generate unique app session ID
  const appId = `APP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  socket.emit('session-ready', { appId });

  socket.on('join-room', (roomAppId) => {
    socket.join(roomAppId);
    console.log(` Socket ${socket.id} joined room: ${roomAppId}`);
  });

  socket.on('request-otp1', (data) => {
    socket.emit('otp1-requested-success');
  });

  socket.on('disconnect', () => {
    console.log(` Client disconnected: ${socket.id}`);
  });
});

// Health check endpoint (Useful for Render deployment checks)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

server.listen(PORT, () => {
  console.log(`🚀 Server listening on port ${PORT}`);
  console.log(`🔒 Active CORS Allowed Origin: ${FRONTEND_URL}`);
});