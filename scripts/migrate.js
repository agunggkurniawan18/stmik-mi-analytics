import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import 'dotenv/config';

// Jalankan schema.sql (buat database + tabel). Pakai multipleStatements.
const sql = fs.readFileSync(path.join(process.cwd(), 'sql', 'schema.sql'), 'utf8');

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
});

await conn.query(sql);
console.log('Migrasi selesai: database & tabel siap.');
await conn.end();
