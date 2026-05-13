import express, { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import pinoHttp from 'pino-http';

import { env } from './config/env';
import { logger } from './logger';
import { healthCheck } from './db';
import { notFound, serverError } from './helpers/response';
import { extractUser } from './middleware/auth';
import { authRouter } from './routes/auth';
import { carRouter } from './routes/car';
import { repairRouter } from './routes/repair';
import { repairsRouter } from './routes/repairs';
import { employersRouter } from './routes/employers';
import { cashboxRouter } from './routes/cashbox';

export const app = express();

// ── Middleware ────────────────────────────────────
app.use(pinoHttp({ logger }));
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(extractUser); // sets req.user if a valid JWT is present (permissive)

// ── Health route ──────────────────────────────────
app.get('/', (_req, res) => {
  res.status(200).json({ data: { status: 'ok', service: 'car-services-backend' } });
});

// ── Routes ────────────────────────────────────────
app.use('/auth',      authRouter);
app.use('/car',       carRouter);
app.use('/repair',    repairRouter);
app.use('/repairs',   repairsRouter);
app.use('/employers', employersRouter);
app.use('/cashbox',   cashboxRouter);
// app.use('/repair', repairRouter);
// app.use('/repairs', repairsRouter);
// app.use('/employers', employersRouter);
// app.use('/cashbox', cashboxRouter);

// ── 404 handler ───────────────────────────────────
app.use((_req: Request, res: Response) => {
  notFound(res, 'Route not found');
});

// ── Global error handler ──────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err }, 'Unhandled error');
  serverError(res, err.message || 'Internal server error');
});

// ── Startup ───────────────────────────────────────
if (require.main === module) {
  (async () => {
    try {
      await healthCheck();
      logger.info('Database connection OK');
    } catch (err) {
      logger.fatal({ err }, 'Database health check failed');
      process.exit(1);
    }

    app.listen(env.PORT, () => {
      logger.info(`Server listening on port ${env.PORT}`);
    });
  })();
}
