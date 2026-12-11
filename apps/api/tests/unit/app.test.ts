import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createTestContainer } from '../helpers/test-container';

function setup() {
  const ctx = createTestContainer();
  return { ...ctx, app: createApp(ctx.container) };
}

describe('HTTP API', () => {
  it('returns a request id and the standard envelope', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
  });

  it('returns 404 with the error envelope for unknown routes', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
    expect(res.body.error.requestId).toBeTruthy();
  });

  it('returns 400 for malformed JSON', async () => {
    const { app } = setup();
    const res = await request(app)
      .post('/api/v1/examples')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });

  it('validates query strings (400 instead of 500)', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/examples?pageSize=5000');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('serves paginated, filterable examples', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/examples?category=beta&pageSize=5');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.data.every((i: { category: string }) => i.category === 'beta')).toBe(true);
  });

  it('serves the OpenAPI document', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining(['/examples', '/health', '/ready']),
    );
  });
});
