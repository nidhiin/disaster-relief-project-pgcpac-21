import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { API_PREFIX, CSRF_HEADER, REQUEST_ID_HEADER } from '@repo/shared';
import type { Container } from './container';
import { createOpenApiDocument } from './docs/openapi';
import { errorHandler, notFound, requestId, requestLogger } from './middlewares';
import { createApiRouter } from './routes';

/**
 * Builds the Express application. Pure: it does not listen on a port, so
 * tests can use it with Supertest.
 */
export function createApp(container: Container): Express {
  const { config, logger } = container;
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(requestId);
  app.use(requestLogger(logger));
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true, // allow the refresh-token cookie
      allowedHeaders: ['Content-Type', 'Authorization', CSRF_HEADER, REQUEST_ID_HEADER],
      exposedHeaders: [REQUEST_ID_HEADER, 'RateLimit', 'RateLimit-Policy', 'Retry-After'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  if (config.apiDocsEnabled) {
    const document = createOpenApiDocument(`http://${config.host}:${config.port}`);
    app.get('/api/docs.json', (_req, res) => {
      res.json(document);
    });
    // Swagger UI needs inline styles/scripts, so relax the CSP for this route only.
    app.use(
      '/api/docs',
      helmet({ contentSecurityPolicy: false }),
      swaggerUi.serve,
      swaggerUi.setup(document, { customSiteTitle: 'API docs' }),
    );
  }

  app.use(API_PREFIX, createApiRouter(container));

  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
