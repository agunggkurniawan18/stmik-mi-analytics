import { redis } from '../config/redis.js';

const TTL_SECONDS = Number(process.env.CACHE_TTL) || 3600; // 1 jam

/**
 * Cache-aside: coba ambil dari Redis dulu, kalau miss jalankan producer()
 * lalu simpan hasilnya. Kalau Redis error, langsung jalankan producer
 * supaya request tetap terlayani (cache tidak boleh jadi titik gagal).
 */
export async function remember(key, producer) {
  try {
    const cached = await redis.get(key);
    if (cached) return { data: JSON.parse(cached), cached: true };
  } catch (_) { /* abaikan, lanjut ke DB */ }

  const data = await producer();

  try {
    await redis.set(key, JSON.stringify(data), 'EX', TTL_SECONDS);
  } catch (_) { /* abaikan kegagalan tulis cache */ }

  return { data, cached: false };
}

/** Hapus semua cache agregasi — dipanggil setelah data berubah (mis. upload). */
export async function invalidateAll() {
  try {
    const keys = await redis.keys('agg:*');
    if (keys.length) await redis.del(keys);
  } catch (_) { /* Redis mungkin mati; abaikan */ }
}
