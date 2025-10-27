import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import jwt from "jsonwebtoken";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import User from "./models/User.js";
import Message from "./models/Message.js";

import authRoutes from "./routes/auth.js";
import followRoutes, { setSocketInstance } from "./routes/follow.js";
import chatRoutes from "./routes/chat.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

// CORS middleware configuration
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "http:", "https:", "ws:", "wss:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "http:", "https:", "ws:", "wss:"]
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 1 * 60 * 1000, // 1 minute
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 500, // limit each IP to 500 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));

// MongoDB Connection (use env var in production)
const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/chatbox";

mongoose
  .connect(mongoUri)
  .then(async () => {
    console.log("MongoDB connected successfully");
    console.log("Environment:", process.env.NODE_ENV);
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    console.error("Connection string used:", mongoUri);
    process.exit(1);
  });

// Socket.io configuration
const io = new Server(httpServer, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
});

// Track online users
const onlineUsers = new Map();

io.on('connection', (socket) => {
  // Handle user connection
  socket.on('userConnected', async (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('userOnlineStatus', { userId, status: 'online' });
  });

  // Handle user disconnection
  socket.on('disconnect', () => {
    let disconnectedUserId;
    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUserId = userId;
        break;
      }
    }
    if (disconnectedUserId) {
      onlineUsers.delete(disconnectedUserId);
      io.emit('userOnlineStatus', { userId: disconnectedUserId, status: 'offline' });
    }
  });

  // Handle message status updates
  socket.on('messageStatus', async ({ messageId, status, receiverId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { status });
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('messageStatusUpdate', { messageId, status });
      }
    } catch (error) {
      console.error('Error updating message status:', error);
    }
  });
});

// Pass socket instance to follow routes
setSocketInstance(io);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/follow", followRoutes);
app.use("/api/chat", chatRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { error: err.message })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Socket.io Authentication Middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "your-secret-key");
    const user = await User.findById(decoded.userId);

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    next(new Error("Invalid token"));
  }
});

// Socket.io Connection Handler
const userSockets = new Map(); // userId -> socketId

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.userId}`);
  userSockets.set(socket.userId, socket.id);

  // Send online users list
  io.emit("onlineUsers", Array.from(userSockets.keys()));

  // Join user's personal room
  socket.join(`user:${socket.userId}`);

  // Send message
  socket.on("sendMessage", async (data) => {
    try {
      const { receiverId, content } = data;

      // Validate message content
      if (!content || content.trim().length === 0) {
        return socket.emit("error", { message: "Message content cannot be empty" });
      }

      if (content.length > 1000) {
        return socket.emit("error", { message: "Message too long" });
      }

      const message = new Message({
        sender: socket.userId,
        receiver: receiverId,
        content: content.trim(),
      });

      await message.save();

      const savedMessage = await Message.findById(message._id)
        .populate("sender", "username profilePicture")
        .populate("receiver", "username profilePicture");

      // Send to sender
      socket.emit("receiveMessage", savedMessage);

      // Send to receiver if online
      const receiverSocketId = userSockets.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receiveMessage", savedMessage);
      }

      // Emit to both users' personal rooms for real-time updates
      io.to(`user:${socket.userId}`).emit("messageSent", savedMessage);
      io.to(`user:${receiverId}`).emit("messageReceived", savedMessage);
    } catch (error) {
      console.error("Error sending message:", error);
      socket.emit("error", { message: "Failed to send message" });
    }
  });

  // Handle follow request events
  socket.on("followRequestSent", (data) => {
    const { receiverId } = data;
    const receiverSocketId = userSockets.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newFollowRequest", {
        from: socket.user.username,
        userId: socket.userId,
      });
    }
    // Update sender's UI
    socket.emit("userFollowed", { message: "Request sent successfully" });
  });

  // Handle unfollow events
  socket.on("userUnfollowed", (data) => {
    // Emit to all users to refresh their following list
    io.emit("userUnfollowed", { userId: socket.userId });
  });

  socket.on("followRequestAccepted", (data) => {
    const { requesterId } = data;
    const requesterSocketId = userSockets.get(requesterId);
    if (requesterSocketId) {
      io.to(requesterSocketId).emit("followRequestAccepted", {
        message: `${socket.user.username} accepted your follow request`,
        userId: socket.userId,
      });
    }
  });

  socket.on("followRequestRejected", (data) => {
    const { requesterId } = data;
    const requesterSocketId = userSockets.get(requesterId);
    if (requesterSocketId) {
      io.to(requesterSocketId).emit("followRequestRejected", {
        message: `${socket.user.username} rejected your follow request`,
        userId: socket.userId,
      });
    }
  });

  // Handle typing indicator
  socket.on("typing", (data) => {
    const { receiverId } = data;
    const receiverSocketId = userSockets.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("userTyping", {
        userId: socket.userId,
        username: socket.user.username,
      });
    }
  });

  socket.on("stopTyping", (data) => {
    const { receiverId } = data;
    const receiverSocketId = userSockets.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("userStopTyping", {
        userId: socket.userId,
      });
    }
  });

  // Disconnect handler
  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.userId}`);
    userSockets.delete(socket.userId);
    io.emit("onlineUsers", Array.from(userSockets.keys()));
    io.emit("userOffline", socket.userId);
  });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Socket.io server is running`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    console.log('Process terminated');
    mongoose.connection.close();
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  httpServer.close(() => {
    console.log('Process terminated');
    mongoose.connection.close();
  });
});

// Export both app and io for potential use in other modules
export { io };
export default app;
