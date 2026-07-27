import fs from 'fs';
import path from 'path';
import { importRecords } from '../src/ingestion/importer.js';
import { pool } from '../src/config/db.js';

// data/responden.sample.json berisi data yang SUDAH dianonimkan (NIM = placeholder).
// Pipeline tetap menormalkan kategori-kategorinya.
const file = path.join(process.cwd(), 'data', 'responden.sample.json');
const records = JSON.parse(fs.readFileSync(file, 'utf8'));

const n = await importRecords(records, { truncate: true });
console.log(`Seed selesai: ${n} responden dimasukkan.`);
await pool.end();
