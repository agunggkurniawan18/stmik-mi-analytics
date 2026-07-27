import Redis from 'ioredis';
import 'dotenv/config';

export const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  lazyConnect: true,        // baru connect saat dipakai
  maxRetriesPerRequest: 2,
});

redis.on('error', (err) => {
  // Cache bersifat opsional: kalau Redis mati, aplikasi tetap jalan (fallback ke DB).
  console.warn('[redis] tidak tersedia, melanjutkan tanpa cache:', err.message);
});
