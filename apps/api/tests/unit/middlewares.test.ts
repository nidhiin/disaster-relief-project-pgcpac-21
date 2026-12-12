import express, { type Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { pino } from 'pino';
import { ROLES } from '@repo/shared';
import {
  authenticate,
  authorize,
  csrfProtection,
  errorHandler,
  requestId,
} from '../../src/middlewares';
import { createTokenService } from '../../src/modules/auth/token.service';
import { createTestConfig } from '../helpers/config';

const config = createTestConfig();
const tokens = createTokenService(config.jwt);
const adminToken = tokens.signAccessToken({ sub: 'admin-1', roles: [ROLES.ADMIN] });
const userToken = tokens.signAccessToken({ sub: 'user-1', roles: [ROLES.CITIZEN] });

function buildApp(): Express {
  const app = express();
  app.use(requestId);
  app.get('/me', authenticate(tokens), (req, res) => {
    res.json(req.auth);
  });
  app.get('/admin', authenticate(tokens), authorize(ROLES.ADMIN), (_req, res) => {
    res.json({ ok: true });
  });
  app.post('/cookie-action', csrfProtection(config.corsOrigins), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler(pino({ level: 'silent' })));
  return app;
}

describe('authenticate middleware', () => {
  const app = buildApp();

  it('rejects requests without a bearer token', async () => {
    const res = await request(app).get('/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a tampered token', async () => {
    const res = await request(app).get('/me').set('Authorization', `Bearer ${userToken}x`);
    expect(res.status).toBe(401);
  });

  it('attaches the user id and role for a valid token', async () => {
    const res = await request(app).get('/me').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: 'user-1', roles: ['CITIZEN'] });
  });
});

describe('authorize middleware', () => {
  const app = buildApp();

  it('forbids users without the required role', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows users with the required role', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});

describe('csrfProtection middleware', () => {
  const app = buildApp();

  it('requires the custom header', async () => {
    const res = await request(app).post('/cookie-action');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_FAILED');
  });

  it('rejects foreign origins', async () => {
    const res = await request(app)
      .post('/cookie-action')
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
  });

  it('accepts allowed origins with the header', async () => {
    const res = await request(app)
      .post('/cookie-action')
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(200);
  });
});
