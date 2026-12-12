import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';
import { io as createClient, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ClientToServerEvents, NotificationPayload, ServerToClientEvents } from '@repo/shared';
import { createSocketServer } from '../../src/sockets';
import type { AppSocketServer } from '../../src/sockets/types';
import { createTestContainer } from '../helpers/test-container';

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

describe('Socket.IO authentication and authorization', () => {
  const { container, tokens } = createTestContainer();
  let httpServer: HttpServer;
  let io: AppSocketServer;
  let url: string;
  const clients: ClientSocket[] = [];

  beforeAll(async () => {
    httpServer = createServer();
    io = createSocketServer(httpServer, container);
    await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    clients.forEach((c) => c.disconnect());
    await io.close();
  });

  function connect(token?: string): ClientSocket {
    const client: ClientSocket = createClient(url, {
      auth: token ? { token, name: 'Tester' } : {},
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    });
    clients.push(client);
    return client;
  }

  const connectError = (client: ClientSocket) =>
    new Promise<string>((resolve) => client.once('connect_error', (err) => resolve(err.message)));
  const connected = (client: ClientSocket) =>
    new Promise<void>((resolve, reject) => {
      client.once('connect', () => resolve());
      client.once('connect_error', reject);
    });

  it('rejects connections without a token', async () => {
    expect(await connectError(connect())).toBe('unauthorized');
  });

  it('rejects invalid tokens', async () => {
    expect(await connectError(connect('garbage'))).toBe('unauthorized');
  });

  it('reports expired tokens distinctly so clients can refresh', async () => {
    const expired = jwt.sign({ roles: ['CITIZEN'] }, container.config.jwt.accessSecret, {
      subject: 'u1',
      issuer: container.config.jwt.issuer,
      audience: container.config.jwt.audience,
      expiresIn: -1,
    });
    expect(await connectError(connect(expired))).toBe('token_expired');
  });

  it('accepts valid tokens and answers ping with an ack', async () => {
    const client = connect(tokens.signAccessToken({ sub: 'u1', roles: ['CITIZEN'] }));
    await connected(client);
    const pong = await client.timeout(2000).emitWithAck('ping', { sentAt: 123 });
    expect(pong.sentAt).toBe(123);
    expect(pong.receivedAt).toBeGreaterThan(0);
  });

  it('forbids non-admins from broadcasting', async () => {
    const client = connect(tokens.signAccessToken({ sub: 'u2', roles: ['CITIZEN'] }));
    await connected(client);
    const result = await client
      .timeout(2000)
      .emitWithAck('notification:broadcast', { level: 'info', title: 'Hi', message: 'All' });
    expect(result).toEqual({ ok: false, error: 'Forbidden: administrators only' });
  });

  it('lets admins broadcast to everyone', async () => {
    const listener = connect(tokens.signAccessToken({ sub: 'u3', roles: ['CITIZEN'] }));
    await connected(listener);
    const received = new Promise<NotificationPayload>((resolve) => {
      listener.on('notification:new', (n) => {
        if (n.title === 'Maintenance') resolve(n);
      });
    });

    const admin = connect(tokens.signAccessToken({ sub: 'a1', roles: ['ADMIN'] }));
    await connected(admin);
    const result = await admin.timeout(2000).emitWithAck('notification:broadcast', {
      level: 'warning',
      title: 'Maintenance',
      message: 'Soon',
    });
    expect(result).toEqual({ ok: true });
    expect((await received).message).toBe('Soon');
  });

  it('disconnects sockets when their access token expires', async () => {
    const shortLived = jwt.sign({ roles: ['CITIZEN'] }, container.config.jwt.accessSecret, {
      subject: 'u4',
      issuer: container.config.jwt.issuer,
      audience: container.config.jwt.audience,
      expiresIn: 1,
    });
    const client = connect(shortLived);
    const expired = new Promise<void>((resolve) => client.once('auth:expired', resolve));
    const disconnected = new Promise<void>((resolve) => client.once('disconnect', () => resolve()));
    await connected(client);
    await Promise.all([expired, disconnected]);
    expect(client.connected).toBe(false);
  }, 5000);
});
