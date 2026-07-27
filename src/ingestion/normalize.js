/**
 * Pembersihan data (tahap Data Preparation di CRISP-DM).
 *
 * Data kuesioner mentah tidak konsisten:
 *  - sebagian berlabel huruf: "A. Biaya kuliah terjangkau"
 *  - sebagian teks bebas   : "karena gagal snbt", "kaka", "cyber scurity"
 *
 * Modul ini menyeragamkan tiap nilai ke satu kategori baku sehingga
 * agregasi (counting, HHI) tidak pecah karena variasi penulisan.
 */

// Buang prefix "A. " / "B. " dan rapikan spasi.
export function stripPrefix(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim().replace(/^[A-Za-z]\.\s*/, '').trim();
}

const norm = (s) => stripPrefix(s).toLowerCase();

// Peta sinonim -> kategori baku, per field.
const MAPS = {
  pengaruh: [
    [/diri sendiri|sendiri|pribadi/, 'Diri sendiri'],
    [/orang ?tua|ortu|ayah|ibu|keluarga|bapak|mamah|mama|papa/, 'Orang tua/Keluarga'],
    [/teman|sahabat|kaka|kakak|saudara|tetangga|kenalan/, 'Teman/Kerabat'],
    [/guru|dosen|ustadz|kepala sekolah|wali kelas/, 'Guru/Dosen'],
  ],
  media_kenal: [
    [/instagram|ig\b|tiktok/, 'Instagram/TikTok'],
    [/whatsapp|wa\b|line/, 'WhatsApp/Line'],
    [/teman|keluarga|saudara|tetangga|kaka|kakak/, 'Teman/Keluarga'],
    [/brosur|banner|website|web|iklan|google|youtube/, 'Brosur/Website/Iklan'],
    [/sosialisasi|guru|kepala sekolah|sekolah|kemitraan|pamarjito/, 'Sosialisasi Sekolah'],
  ],
  faktor_utama: [
    [/biaya|terjangkau|murah|kip|beasiswa|ringan/, 'Biaya/Beasiswa'],
    [/lokasi|dekat|strategis/, 'Lokasi strategis'],
    [/minat|sesuai/, 'Sesuai minat'],
    [/reputasi|akreditasi/, 'Reputasi kampus'],
    [/saran|orang ?tua|keluarga|rekomendasi/, 'Saran keluarga'],
    [/ikut teman|ikut-ikutan/, 'Ikut teman'],
    [/tolak|gagal|snbt|snbp|ptn|pilihan terakhir|ga ada|tidak ada opsi/, 'Alternatif terakhir'],
  ],
  latar_belakang: [
    [/smk.*it|it\)|lulusan smk \(it/, 'SMK IT'],
    [/smk|tkj|otomotif|otkp|perkantoran|perbankan|teknik/, 'SMK non-IT'],
    [/ipa/, 'SMA IPA'],
    [/ips/, 'SMA IPS'],
    [/\bma\b|aliyah|pondok|pesantren/, 'MA/Pesantren'],
    [/sudah bekerja|bekerja|kerja/, 'Sudah bekerja'],
    [/paket|kesetaraan|pkbm|merdeka|do\b|kuliah di/, 'Lainnya'],
  ],
  minat_tek: [
    [/pemrograman|coding|program|software|game ?dev|gamedev|problem solver/, 'Pemrograman'],
    [/desain|ui|ux/, 'Desain/UI-UX'],
    [/jaringan|komputer|hardware|network|cyber|keamanan|scurity|security/, 'Jaringan/Keamanan'],
    [/multimedia|animasi|desain grafis/, 'Multimedia/Animasi'],
    [/analis|data|excel|akuntansi/, 'Analisis Data'],
    [/ai|kecerdasan|chip/, 'AI'],
    [/belum|tidak|semua|mempelajari|menguasai|teknologi|usaha digital/, 'Belum spesifik'],
  ],
  pekerjaan_ortu: [
    [/pns|tni|polri|pppk/, 'PNS/TNI/Polri'],
    [/swasta|bumn|pegawai|perhotelan/, 'Pegawai Swasta/BUMN'],
    [/wiraswasta|pengusaha|wirausaha|dagang|niaga|umkm|berdagang|berniaga/, 'Wiraswasta/Pedagang'],
    [/petani|nelayan|tani/, 'Petani/Nelayan'],
    [/buruh|serabutan|harian lepas|penjait|penjahit/, 'Buruh/Serabutan'],
    [/guru|honor/, 'Guru/Honorer'],
    [/tidak bekerja|tidak|wafat|meninggal|pensiun|teu damel|-|rumah tangga/, 'Tidak bekerja/Lainnya'],
  ],
};

// Field yang cukup pakai stripPrefix (kategorinya sudah rapi dari kuesioner).
const PASSTHROUGH = ['asal_daerah', 'beasiswa', 'promosi_efektif', 'kelas', 'asal_sekolah'];

function classify(field, value) {
  const rules = MAPS[field];
  if (!rules) return stripPrefix(value) || null;
  const n = norm(value);
  if (!n) return null;
  for (const [re, label] of rules) {
    if (re.test(n)) return label;
  }
  return 'Lainnya';
}

// Angkatan dari 2 digit pertama NIM (kalau field angkatan kosong).
export function angkatanFromNim(nim) {
  const p = String(nim ?? '').trim().slice(0, 2);
  if (p === '23') return 2023;
  if (p === '24') return 2024;
  if (p === '25') return 2025;
  return null;
}

/** Ubah satu baris mentah -> baris bersih & terkategori. */
export function normalizeRecord(raw) {
  const out = {
    angkatan: Number(raw.angkatan) || angkatanFromNim(raw.nim),
  };
  for (const f of PASSTHROUGH) out[f] = stripPrefix(raw[f]) || null;
  for (const f of Object.keys(MAPS)) out[f] = classify(f, raw[f]);
  return out;
}
