-- Skema database untuk analisis pendaftaran mahasiswa STMIK-MI
-- Satu tabel fakta: setiap baris = satu responden kuesioner (sudah dianonimkan)

CREATE DATABASE IF NOT EXISTS stmik_mi_analytics
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE stmik_mi_analytics;

CREATE TABLE IF NOT EXISTS responden (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  respondent_id    CHAR(12)     NOT NULL UNIQUE,   -- hash NIM (pengganti identitas asli)
  angkatan         SMALLINT     NOT NULL,          -- 2023 / 2024 / 2025
  kelas            VARCHAR(32)  NULL,

  -- Aspek keputusan (nilai sudah dinormalkan ke kategori baku)
  faktor_utama     VARCHAR(64)  NULL,
  pengaruh         VARCHAR(64)  NULL,
  media_kenal      VARCHAR(64)  NULL,
  promosi_efektif  VARCHAR(64)  NULL,
  latar_belakang   VARCHAR(64)  NULL,
  minat_tek        VARCHAR(64)  NULL,
  pekerjaan_ortu   VARCHAR(64)  NULL,
  asal_daerah      VARCHAR(64)  NULL,
  beasiswa         VARCHAR(32)  NULL,
  asal_sekolah     VARCHAR(128) NULL,

  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_angkatan (angkatan),
  INDEX idx_faktor   (faktor_utama),
  INDEX idx_pengaruh (pengaruh),
  INDEX idx_media    (media_kenal)
) ENGINE=InnoDB;
