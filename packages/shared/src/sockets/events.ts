import type { Role } from '../constants/roles';

/** Payload of a generic notification pushed from the server. */
export interface NotificationPayload {
  id: string;
  level: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  createdAt: string;
}

export interface PingPayload {
  sentAt: number;
}

export interface PongPayload {
  sentAt: number;
  receivedAt: number;
}

export interface ChatMessagePayload {
  id: string;
  text: string;
  author: { id: string; name: string; roles: Role[] };
  createdAt: string;
}

/** Acknowledgement callback result for client → server events. */
export type SocketAck = { ok: true } | { ok: false; error: string };

/** Events the SERVER emits and the CLIENT listens to. */
export interface ServerToClientEvents {
  'notification:new': (payload: NotificationPayload) => void;
  'chat:message': (payload: ChatMessagePayload) => void;
  'presence:count': (payload: { online: number }) => void;
  /** Sent right before the server disconnects a socket whose access token expired. */
  'auth:expired': () => void;
}

/** Events the CLIENT emits and the SERVER listens to. */
export interface ClientToServerEvents {
  ping: (payload: PingPayload, ack: (pong: PongPayload) => void) => void;
  'chat:send': (payload: { text: string }, ack: (result: SocketAck) => void) => void;
  /** ADMIN only: broadcast a notification to every connected user. */
  'notification:broadcast': (
    payload: Pick<NotificationPayload, 'level' | 'title' | 'message'>,
    ack: (result: SocketAck) => void,
  ) => void;
}

/** Server-to-server events (unused without a multi-node adapter). */
export type InterServerEvents = Record<string, never>;

/** Data the server attaches to each authenticated socket. */
export interface SocketData {
  userId: string;
  roles: Role[];
  name: string;
}

/** Error messages used in `connect_error` so clients can react predictably. */
export const SOCKET_ERRORS = {
  UNAUTHORIZED: 'unauthorized',
  TOKEN_EXPIRED: 'token_expired',
} as const;
