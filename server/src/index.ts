import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { db } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { handleRazorpayWebhook, paymentsRouter } from './routes/payments.js';
import { publicRouter } from './routes/public.js';
import { receptionRouter } from './routes/reception.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    }),
  );

  // Razorpay webhooks must be verified against the raw request body, so this
  // route is registered with a raw parser before the JSON body parser.
  app.post('/api/public/payments/webhook', express.raw({ type: '*/*' }), (req, res) => {
    void handleRazorpayWebhook(req, res);
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: db.driver });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/public/payments', paymentsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/reception', receptionRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    void _next;
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

export async function startServer() {
  await db.init();
  await seedDatabase();
  const app = createApp();
  const port = Number(process.env.PORT ?? 4000);
  const server = app.listen(port, () => {
    console.log(`CareNest API running on http://localhost:${port} (db: ${db.driver})`);
  });
  return server;
}

// Start automatically when executed directly
const isDirectRun =
  process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start CareNest API:', err);
    process.exit(1);
  });
}

