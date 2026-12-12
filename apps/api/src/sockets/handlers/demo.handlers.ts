import { randomUUID } from 'node:crypto';
import { ROLES, type NotificationPayload } from '@repo/shared';
import { z } from 'zod';
import type { Logger } from '../../config/logger';
import type { AppSocket, AppSocketServer } from '../types';

const chatSchema = z.object({ text: z.string().trim().min(1).max(500) });
const broadcastSchema = z.object({
  level: z.enum(['info', 'success', 'warning', 'error']),
  title: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(500),
});

/**
 * DEMO real-time handlers: ping/pong, chat and an ADMIN-only broadcast.
 * Copy this file as a starting point for your own feature handlers.
 */
export function registerDemoHandlers(io: AppSocketServer, socket: AppSocket, logger: Logger): void {
  const notify = (payload: Omit<NotificationPayload, 'id' | 'createdAt'>): NotificationPayload => ({
    ...payload,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  });

  socket.on('ping', (payload, ack) => {
    if (typeof ack !== 'function') return;
    ack({ sentAt: Number(payload?.sentAt) || 0, receivedAt: Date.now() });
  });

  socket.on('chat:send', (payload, ack) => {
    if (typeof ack !== 'function') return;
    const parsed = chatSchema.safeParse(payload);
    if (!parsed.success) {
      ack({ ok: false, error: 'Message must be 1–500 characters' });
      return;
    }
    io.emit('chat:message', {
      id: randomUUID(),
      text: parsed.data.text,
      author: { id: socket.data.userId, name: socket.data.name, roles: socket.data.roles },
      createdAt: new Date().toISOString(),
    });
    ack({ ok: true });
  });

  // Protected event: authorization is enforced on the SERVER, not just hidden in the UI.
  socket.on('notification:broadcast', (payload, ack) => {
    if (typeof ack !== 'function') return;
    if (!socket.data.roles.includes(ROLES.ADMIN)) {
      ack({ ok: false, error: 'Forbidden: administrators only' });
      return;
    }
    const parsed = broadcastSchema.safeParse(payload);
    if (!parsed.success) {
      ack({ ok: false, error: 'Invalid notification' });
      return;
    }
    logger.info({ userId: socket.data.userId }, 'Admin broadcast notification');
    io.emit('notification:new', notify(parsed.data));
    ack({ ok: true });
  });
}
