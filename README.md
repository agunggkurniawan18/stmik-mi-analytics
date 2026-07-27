
# STMIK-MI Enrollment Analytics — Data Mining Strategi Marketing Kampus

Backend API dan pipeline data untuk menganalisis **pola & faktor keputusan
pendaftaran** calon mahasiswa STMIK-MI, berdasarkan kuesioner 505 responden
lintas tiga angkatan (2023–2025). Tujuannya: mengubah data survei mentah menjadi
insight yang bisa dipakai untuk **menentukan strategi marketing kampus**.

> Proyek ini adalah pengembangan dari tugas dashboard menjadi sistem **full-stack
> dengan backend nyata**: ingestion, penyimpanan, agregasi, dan penyajian data
> lewat REST API — bukan lagi perhitungan di sisi browser.

## Peran saya (Backend Developer)

- Merancang **skema database** untuk data fakta responden.
- Membangun **pipeline ETL**: parsing file kuesioner (xlsx/csv) → anonimisasi →
  normalisasi teks bebas → penyimpanan.
- Memindahkan logika **data mining** (skor konsentrasi Herfindahl, ranking faktor,
  analisis journey) dari front-end ke **service layer** di backend.
- Menyediakan **REST API** dengan **caching Redis** (cache-aside) untuk agregasi
  yang berat.

## Arsitektur

```
File kuesioner (.xlsx/.csv)
        │  POST /api/upload
        ▼
┌──────────────────────┐    ┌──────────────┐
│  Ingestion pipeline   │    │   Front-end   │
│  parse → anonymize →   │    │  (dashboard)  │
│  normalize            │    └──────┬───────┘
└──────────┬───────────┘           │ fetch /api/*
           ▼                        ▼
      ┌─────────┐   query    ┌──────────────┐   cache   ┌────────┐
      │  MySQL   │◄──────────│  Express API  │◄─────────►│ Redis  │
      └─────────┘            └──────────────┘            └────────┘
```

**Stack:** Node.js · Express · MySQL (mysql2) · Redis (ioredis) · SheetJS (xlsx)

## Metodologi (CRISP-DM)

1. **Business Understanding** — kanal & faktor mana yang mendorong pendaftaran,
   agar anggaran marketing diarahkan ke yang paling berdampak.
2. **Data Understanding** — 505 respons kuesioner, 9 aspek keputusan.
3. **Data Preparation** — anonimisasi NIM + normalisasi jawaban tak konsisten
   (lihat `src/ingestion/normalize.js`).
4. **Modeling** — skor konsentrasi (HHI) untuk mengukur seberapa kuat konsensus
   tiap aspek, plus ranking faktor & analisis journey.
5. **Evaluation & Deployment** — hasil disajikan lewat REST API untuk dashboard.

### Skor Konsentrasi (HHI)

Indeks Herfindahl-Hirschman: `HHI = Σ (pangsa_kategori)²`, diskalakan 0–100.
Skor tinggi berarti jawaban responden sangat seragam — sinyal pola yang kuat.

## Temuan Utama (data sampel)

| Aspek                 | Konsentrasi | Kategori dominan            |
|-----------------------|:-----------:|-----------------------------|
| Media pengenalan      |    62.6     | Teman/Keluarga — **78%**    |
| Pihak berpengaruh     |    48.8     | Diri sendiri — 62%          |
| Faktor utama          |    23.9     | Saran keluarga — 36%        |

**Implikasi marketing:** kanal *word-of-mouth* (teman/keluarga) jauh mengungguli
iklan berbayar (Instagram/TikTok hanya ~9%). Program **referral** dan
**sosialisasi langsung ke SMA/SMK** berpotensi jauh lebih efektif daripada
belanja iklan digital.

## Menjalankan

**Prasyarat:** Node.js ≥ 18, MySQL, Redis (opsional — API tetap jalan tanpanya).

```bash
npm install
cp .env.example .env      # isi kredensial & ANONYMIZE_SALT
npm run migrate           # buat database & tabel
npm run seed              # muat data sampel (sudah dianonimkan)
npm run dev               # jalankan API di http://localhost:3000
```

Cek: `curl http://localhost:3000/api/factors/ranking?cohort=2024`

## API

| Method | Endpoint                              | Keterangan                         |
|--------|---------------------------------------|------------------------------------|
| GET    | `/health`                             | Status service & koneksi DB        |
| GET    | `/api/summary?cohort=`                | KPI ringkasan                      |
| GET    | `/api/journey?cohort=`                | Tiga tahap perjalanan keputusan    |
| GET    | `/api/factors/ranking?cohort=`        | Ranking aspek by skor konsentrasi  |
| GET    | `/api/distribution?field=&cohort=`    | Distribusi satu aspek              |
| POST   | `/api/upload`                         | Ingest file (form-data `file`)     |

`cohort` = `ALL` \| `2023` \| `2024` \| `2025`.

## Privasi

NIM asli **tidak pernah disimpan**. Saat ingestion, NIM di-hash (SHA-256 + salt)
menjadi `respondent_id` semu yang tak bisa dikembalikan. Data sampel di repo ini
sudah dianonimkan. File data asli diblokir lewat `.gitignore`.

## Struktur

```
src/
  config/       koneksi MySQL & Redis
  ingestion/    anonymize · normalize · importer (ETL)
  services/     aggregations (HHI, ranking, journey)
  cache/        wrapper cache-aside Redis
  routes/       analytics · upload
scripts/        migrate · seed
sql/            schema.sql
data/           responden.sample.json (anonim)
public/         dashboard front-end
```

## Lisensi

MIT

# stmik-mi-analytics

