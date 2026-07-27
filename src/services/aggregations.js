import { pool } from '../config/db.js';

// Aspek yang dianggap "faktor pendorong keputusan" untuk ranking dominansi.
const DECISION_ASPECTS = [
  { key: 'faktor_utama',    label: 'Faktor Utama Pemilihan' },
  { key: 'pengaruh',        label: 'Pihak Paling Berpengaruh' },
  { key: 'media_kenal',     label: 'Media Pengenalan Pertama' },
  { key: 'promosi_efektif', label: 'Promosi Paling Efektif' },
];

const ALL_FIELDS = [
  'faktor_utama', 'pengaruh', 'media_kenal', 'promosi_efektif',
  'latar_belakang', 'minat_tek', 'pekerjaan_ortu', 'asal_daerah', 'beasiswa',
];

function whereCohort(cohort) {
  if (cohort && cohort !== 'ALL') return { clause: 'WHERE angkatan = ?', params: [Number(cohort)] };
  return { clause: '', params: [] };
}

/** Distribusi (count per kategori) satu field, sudah diurut desc. */
export async function distribution(field, cohort) {
  if (!ALL_FIELDS.includes(field)) throw new Error(`Field tidak valid: ${field}`);
  const { clause, params } = whereCohort(cohort);
  const [rows] = await pool.query(
    `SELECT ${field} AS label, COUNT(*) AS value
     FROM responden ${clause} ${clause ? 'AND' : 'WHERE'} ${field} IS NOT NULL
     GROUP BY ${field} ORDER BY value DESC`,
    params
  );
  const total = rows.reduce((a, r) => a + Number(r.value), 0);
  return {
    field,
    total,
    items: rows.map((r) => ({
      label: r.label,
      value: Number(r.value),
      pct: total ? +((r.value / total) * 100).toFixed(1) : 0,
    })),
  };
}

/**
 * Skor Konsentrasi = indeks Herfindahl-Hirschman (HHI).
 * HHI = Σ (pangsa_i)^2, dinormalkan ke skala 0..100.
 * Semakin tinggi = jawaban makin seragam (konsensus kuat pada aspek itu).
 */
function hhi(items, total) {
  if (!total) return 0;
  const s = items.reduce((a, it) => a + Math.pow(it.value / total, 2), 0);
  return +(s * 100).toFixed(1);
}

/** Ranking aspek keputusan berdasarkan skor konsentrasi + kategori dominannya. */
export async function factorRanking(cohort) {
  const result = [];
  for (const aspect of DECISION_ASPECTS) {
    const dist = await distribution(aspect.key, cohort);
    const top = dist.items[0] || null;
    result.push({
      key: aspect.key,
      label: aspect.label,
      concentration: hhi(dist.items, dist.total),
      dominant: top ? { label: top.label, pct: top.pct } : null,
      total: dist.total,
    });
  }
  return result.sort((a, b) => b.concentration - a.concentration);
}

/** KPI ringkasan untuk header dashboard. */
export async function summary(cohort) {
  const { clause, params } = whereCohort(cohort);
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM responden ${clause}`, params
  );
  const [[{ cohorts }]] = await pool.query(
    `SELECT COUNT(DISTINCT angkatan) AS cohorts FROM responden`
  );
  const faktor = await distribution('faktor_utama', cohort);
  const media = await distribution('media_kenal', cohort);
  return {
    total,
    cohorts,
    aspects: ALL_FIELDS.length,
    topFaktor: faktor.items[0] || null,
    topMedia: media.items[0] || null,
  };
}

/**
 * Semua baris responden (sudah anonim & ternormalisasi) untuk konsumsi dashboard.
 * angkatan dikembalikan sebagai string agar cocok dengan filter cohort di front-end.
 */
export async function allRecords() {
  const [rows] = await pool.query(
    `SELECT angkatan, kelas, faktor_utama, pengaruh, media_kenal, promosi_efektif,
            latar_belakang, minat_tek, pekerjaan_ortu, asal_daerah, beasiswa, asal_sekolah
     FROM responden ORDER BY angkatan, id`
  );
  return rows.map((r) => ({ ...r, angkatan: String(r.angkatan) }));
}

/** Tiga tahap perjalanan keputusan: kenal -> dorong -> pengaruh akhir. */
export async function journey(cohort) {
  const [kenal, dorong, pengaruh] = await Promise.all([
    distribution('media_kenal', cohort),
    distribution('faktor_utama', cohort),
    distribution('pengaruh', cohort),
  ]);
  return [
    { stage: 'Mengenal', field: 'media_kenal', top: kenal.items.slice(0, 3) },
    { stage: 'Terdorong', field: 'faktor_utama', top: dorong.items.slice(0, 3) },
    { stage: 'Pengaruh akhir', field: 'pengaruh', top: pengaruh.items.slice(0, 3) },
  ];
}
