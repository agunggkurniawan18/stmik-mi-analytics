import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { ping } from './config/db.js';
import { analyticsRouter } from './routes/analytics.js';
import { uploadRouter } from './routes/upload.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // sajikan dashboard front-end

app.get('/health', async (_req, res) => {
  try {
    await ping();
    res.json({ status: 'ok', db: 'connected' });
  } catch (e) {
    res.status(503).json({ status: 'degraded', db: e.message });
  }
});

app.use('/api', analyticsRouter);
app.use('/api', uploadRouter);

// Error handler terpusat.
app.use((err, _req, res, _next) => {
  console.error('[error]', err.message);
  res.status(500).json({ error: err.message });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`API jalan di http://localhost:${PORT}`));
