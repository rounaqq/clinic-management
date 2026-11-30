import type { IncomingMessage, ServerResponse } from 'node:http';
import { db } from '../server/src/db/database.js';
import { seedDatabase } from '../server/src/db/seed.js';
import { createApp } from '../server/src/index.js';

const app = createApp();
let initPromise: Promise<void> | null = null;

function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.init();
      await seedDatabase();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureInitialized();
  app(req, res);
}

