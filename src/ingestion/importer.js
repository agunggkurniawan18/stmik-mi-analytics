import xlsx from 'xlsx';
import { pool } from '../config/db.js';
import { pseudonymize } from './anonymize.js';
import { normalizeRecord } from './normalize.js';

// Pemetaan header fleksibel: nama kolom di file bisa beragam.
const HEADER_HINTS = {
  nim: ['nim'],
  angkatan: ['angkatan'],
  kelas: ['kelas'],
  asal_daerah: ['asal daerah', 'daerah'],
  media_kenal: ['media', 'mengenal'],
  faktor_utama: ['faktor utama', 'faktor'],
  pengaruh: ['berpengaruh', 'pengaruh'],
  latar_belakang: ['latar belakang', 'latar'],
  asal_sekolah: ['asal sekolah', 'sekolah'],
  minat_tek: ['minat', 'bidang teknologi'],
  pekerjaan_ortu: ['pekerjaan orang tua', 'pekerjaan'],
  beasiswa: ['beasiswa'],
  promosi_efektif: ['promosi'],
};

function mapHeaders(headers) {
  const lower = headers.map((h) => String(h || '').toLowerCase());
  const idx = {};
  for (const [field, hints] of Object.entries(HEADER_HINTS)) {
    idx[field] = lower.findIndex((h) => hints.some((hint) => h.includes(hint)));
  }
  return idx;
}

/** Buffer file (xlsx/csv) -> array objek mentah dengan key standar. */
export function parseBuffer(buffer) {
  const wb = xlsx.read(buffer, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
  if (!rows.length) throw new Error('File kosong');

  const idx = mapHeaders(rows[0]);
  const records = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((c) => String(c).trim() === '')) continue;
    const rec = {};
    for (const [field, colIdx] of Object.entries(idx)) {
      rec[field] = colIdx >= 0 ? row[colIdx] : '';
    }
    records.push(rec);
  }
  return records;
}

/** Pipeline penuh: mentah -> anonim + bersih -> UPSERT ke DB. Return jumlah baris. */
export async function importRecords(rawRecords, { truncate = false } = {}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (truncate) await conn.query('DELETE FROM responden');

    const sql = `
      INSERT INTO responden
        (respondent_id, angkatan, kelas, faktor_utama, pengaruh, media_kenal,
         promosi_efektif, latar_belakang, minat_tek, pekerjaan_ortu,
         asal_daerah, beasiswa, asal_sekolah)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE
        angkatan=VALUES(angkatan), kelas=VALUES(kelas),
        faktor_utama=VALUES(faktor_utama), pengaruh=VALUES(pengaruh),
        media_kenal=VALUES(media_kenal), promosi_efektif=VALUES(promosi_efektif),
        latar_belakang=VALUES(latar_belakang), minat_tek=VALUES(minat_tek),
        pekerjaan_ortu=VALUES(pekerjaan_ortu), asal_daerah=VALUES(asal_daerah),
        beasiswa=VALUES(beasiswa), asal_sekolah=VALUES(asal_sekolah)`;

    let n = 0;
    for (const raw of rawRecords) {
      const id = pseudonymize(raw.nim);       // NIM asli dibuang di sini
      const c = normalizeRecord(raw);
      await conn.execute(sql, [
        id, c.angkatan, c.kelas, c.faktor_utama, c.pengaruh, c.media_kenal,
        c.promosi_efektif, c.latar_belakang, c.minat_tek, c.pekerjaan_ortu,
        c.asal_daerah, c.beasiswa, c.asal_sekolah,
      ]);
      n++;
    }
    await conn.commit();
    return n;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
