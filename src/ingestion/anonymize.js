import crypto from 'crypto';
import 'dotenv/config';

// Salt rahasia supaya hash tidak bisa dibalik dengan brute-force NIM (00-99 juta).
// WAJIB diisi di .env dan JANGAN di-commit. Beda salt = beda id, jadi konsisten satu proyek.
const SALT = process.env.ANONYMIZE_SALT || 'ganti-salt-ini-di-env';

/**
 * NIM asli -> respondent_id semu (12 char hex).
 * NIM yang sama selalu menghasilkan id yang sama (stabil antar-import),
 * tapi id tidak bisa dikembalikan ke NIM asli tanpa salt.
 */
export function pseudonymize(nim) {
  const clean = String(nim ?? '').trim();
  return crypto
    .createHash('sha256')
    .update(SALT + '|' + clean)
    .digest('hex')
    .slice(0, 12);
}
