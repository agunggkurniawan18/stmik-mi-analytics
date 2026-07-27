# Folder `public/`

`index.html` di sini adalah dashboard yang **sudah tersambung ke API**.
Data tidak lagi ditanam di file; diambil saat load dari `GET /api/records`,
dan tombol upload mengirim file ke `POST /api/upload` lalu memuat ulang.

Buka lewat `http://localhost:3000` (server menyajikan folder ini otomatis),
bukan dengan klik-dua-kali file — supaya `fetch('/api/...')` mengarah ke backend.

Kalau backend berada di server berbeda, ubah satu baris di `index.html`:
`const API_BASE = 'https://url-backend-kamu';`
