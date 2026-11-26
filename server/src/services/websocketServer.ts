import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

// ============================================================
// CryptoPilot WebSocket Server (Socket.IO)
// Real-time price feeds, alerts, bot updates, chat streaming
// ============================================================

let io: Server | null = null;
const connectedUsers = new Map<string, Set<string>>(); // userId -> socketIds

/**
 * Initialize WebSocket server and attach to HTTP server
 */
export function initializeWebSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    pingInterval: 25000,
    pingTimeout: 10000,
    transports: ['websocket', 'polling'],
  });

  // JWT Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token as string, process.env.JWT_SECRET || 'super_secret_cryptopilot_jwt_token_key_12345') as any;
      (socket as any).userId = decoded.userId || decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as any).userId;
    console.log(`🔌 WebSocket connected: ${userId} (${socket.id})`);

    // Track connected user
    if (!connectedUsers.has(userId)) connectedUsers.set(userId, new Set());
    connectedUsers.get(userId)!.add(socket.id);

    // Auto-join rooms
    socket.join('market'); // Everyone gets market updates
    socket.join(`portfolio:${userId}`);
    socket.join(`alerts:${userId}`);
    socket.join(`bots:${userId}`);
    socket.join(`chat:${userId}`);

    // Handle room subscription requests
    socket.on('join', (room: string) => { socket.join(room); });
    socket.on('leave', (room: string) => { socket.leave(room); });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`🔌 WebSocket disconnected: ${userId} (${socket.id})`);
      const userSockets = connectedUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) connectedUsers.delete(userId);
      }
    });
  });

  console.log('✅ WebSocket server initialized');
  return io;
}

/** Broadcast live market price updates to all connected clients */
export function broadcastMarketUpdate(data: any): void {
  io?.to('market').emit('marketUpdate', data);
}

/** Send portfolio value update to a specific user */
export function sendPortfolioUpdate(userId: string, data: any): void {
  io?.to(`portfolio:${userId}`).emit('portfolioUpdate', data);
}

/** Send alert trigger notification to a specific user */
export function sendAlertNotification(userId: string, alert: any): void {
  io?.to(`alerts:${userId}`).emit('alertTriggered', alert);
}

/** Send bot execution update to a specific user */
export function sendBotUpdate(userId: string, botId: string, data: any): void {
  io?.to(`bots:${userId}`).emit('botUpdate', { botId, ...data });
}

/** Stream AI chat tokens to a specific user */
export function sendChatToken(userId: string, token: string): void {
  io?.to(`chat:${userId}`).emit('chatToken', token);
}

/** Get count of connected users */
export function getConnectedCount(): number { return connectedUsers.size; }

/** Get the Socket.IO server instance */
export function getIO(): Server | null { return io; }
