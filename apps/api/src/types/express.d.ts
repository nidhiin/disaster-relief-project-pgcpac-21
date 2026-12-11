declare global {
  namespace Express {
    interface Request {
      /** Correlation id (from X-Request-Id or generated). */
      requestId: string;
    }
  }
}

export {};
