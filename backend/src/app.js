import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { connectToSocket } from "./controllers/socketManager.js";
import userRoutes from "./routes/users.routes.js";

dotenv.config();

const app = express();
const server = createServer(app);
const io = connectToSocket(server);

// Security & Middleware
app.use(helmet({
  contentSecurityPolicy: false, // allow WebRTC media & inline scripts
}));

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);
app.use(express.json({ limit: "50kb" }));
app.use(express.urlencoded({ limit: "50kb", extended: true }));

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Synergia WebRTC Signaling & API Engine",
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.use("/api/v1/users", userRoutes);

const PORT = process.env.PORT || 8000;
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://ankita100:8aNziMQ3nOUl6fnu@cluster0.dohuqsg.mongodb.net/synergia";

const start = async () => {
  try {
    const connectionDb = await mongoose.connect(MONGO_URI);
    console.log(`[Synergia Backend] MongoDB Connected Host: ${connectionDb.connection.host}`);
  } catch (err) {
    console.warn(`[Synergia Backend] MongoDB connection warning: ${err.message}. Running in signaling-only mode.`);
  }

  server.listen(PORT, () => {
    console.log(`[Synergia Backend] Server listening on port ${PORT}`);
  });
};

start();

export { app, server, io };