import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { apiRouter } from './server/routes/api';
import { sweepExpiredState } from './server/services/transactionService';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.use('/api', apiRouter);

  // Background hold & cooldown expiry sweeper (every 1s for responsive 60s demo timers)
  setInterval(() => {
    sweepExpiredState().catch((err) => {
      console.error('Expiry sweep error:', err);
    });
  }, 1000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuietHold server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start QuietHold server:', err);
  process.exit(1);
});
