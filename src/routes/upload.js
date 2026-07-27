import { Router } from 'express';
import multer from 'multer';
import { parseBuffer, importRecords } from '../ingestion/importer.js';
import { invalidateAll } from '../cache/cache.js';

export const uploadRouter = Router();

// Simpan di memori (file kuesioner kecil); batasi 5 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// POST /api/upload  (form-data, field "file")  -> ingest data baru
uploadRouter.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'file tidak ditemukan (field "file")' });

    const raw = parseBuffer(req.file.buffer);
    const replace = req.query.replace === 'true';
    const count = await importRecords(raw, { truncate: replace });

    await invalidateAll(); // hasil agregasi lama sudah usang
    res.json({ imported: count, replaced: replace });
  } catch (e) { next(e); }
});
