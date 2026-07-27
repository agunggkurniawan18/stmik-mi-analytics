import { Router } from 'express';
import { remember } from '../cache/cache.js';
import * as agg from '../services/aggregations.js';

export const analyticsRouter = Router();

const cohortKey = (req) => req.query.cohort || 'ALL';

// Bungkus tiap endpoint dengan cache-aside. Key diawali "agg:" agar
// mudah di-invalidate saat data berubah.
analyticsRouter.get('/summary', async (req, res, next) => {
  try {
    const { data, cached } = await remember(
      `agg:summary:${cohortKey(req)}`,
      () => agg.summary(cohortKey(req))
    );
    res.json({ cached, data });
  } catch (e) { next(e); }
});

analyticsRouter.get('/factors/ranking', async (req, res, next) => {
  try {
    const { data, cached } = await remember(
      `agg:ranking:${cohortKey(req)}`,
      () => agg.factorRanking(cohortKey(req))
    );
    res.json({ cached, data });
  } catch (e) { next(e); }
});

analyticsRouter.get('/distribution', async (req, res, next) => {
  try {
    const field = req.query.field;
    if (!field) return res.status(400).json({ error: 'parameter ?field wajib diisi' });
    const { data, cached } = await remember(
      `agg:dist:${field}:${cohortKey(req)}`,
      () => agg.distribution(field, cohortKey(req))
    );
    res.json({ cached, data });
  } catch (e) { next(e); }
});

// Data mentah (anonim) untuk dashboard yang menghitung sendiri di sisi klien.
analyticsRouter.get('/records', async (_req, res, next) => {
  try {
    const { data, cached } = await remember('agg:records:ALL', () => agg.allRecords());
    res.json({ cached, data });
  } catch (e) { next(e); }
});

analyticsRouter.get('/journey', async (req, res, next) => {
  try {
    const { data, cached } = await remember(
      `agg:journey:${cohortKey(req)}`,
      () => agg.journey(cohortKey(req))
    );
    res.json({ cached, data });
  } catch (e) { next(e); }
});
