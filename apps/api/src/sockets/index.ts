import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { Container } from '../container';
import { socketAuth } from './auth';
import { registerDemoHandlers } from './handlers/demo.handlers';
import { rooms, type AppSocketServer } from './types';

/**
 * Attaches a Socket.IO server to the HTTP server.
 *
 * To add a feature: create `handlers/<feature>.handlers.ts`, add its event
 * types to `@repo/shared` (sockets/events.ts) and register it below.
 */
export function createSocketServer(httpServer: HttpServer, container: Container): AppSocketServer {
  const { config, logger, tokens } = container;

  const io: AppSocketServer = new Server(httpServer, {
    cors: { origin: config.corsOrigins, credentials: true },
    // Lets clients recover from brief disconnections without losing events.
    connectionStateRecovery: { maxDisconnectionDuration: 2 * 60_000 },
  });

  io.use(socketAuth(tokens));

  const broadcastPresence = () => io.emit('presence:count', { online: io.engine.clientsCount });

  io.on('connection', (socket) => {
    const { userId, roles } = socket.data;
    logger.debug({ userId, socketId: socket.id }, 'Socket connected');

    // Rooms make targeted messages easy: io.to(rooms.user(id)).emit(...)
    void socket.join([rooms.user(userId), ...roles.map((role) => rooms.role(role))]);

    registerDemoHandlers(io, socket, logger);
    broadcastPresence();

    socket.on('disconnect', (reason) => {
      logger.debug({ userId, socketId: socket.id, reason }, 'Socket disconnected');
      broadcastPresence();
    });
  });

  return io;
}
