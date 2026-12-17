# SYARAT MAGANG
Syarat magang SMKN 2 SBY

## Menjalankan backend

Gunakan Node.js 24 untuk lingkungan pengembangan yang sudah diuji. Instal
dependensi dengan `npm.cmd ci` di PowerShell atau `npm ci` di shell lain.

Setel `JWTOKENSECRET` di berkas `.env` pada direktori proyek, lalu jalankan
`npm.cmd start` di PowerShell atau `npm start` di shell lain. Buka
`http://localhost:3000`.

Akun disimpan di `BackendTgs.db`. Instalasi dependensi tidak membuat akun admin.

Untuk mengatur channel YouTube di halaman Kabar, isi `YOUTUBE_CHANNEL_IDS`
di `.env` dengan ID channel yang dipisahkan koma. Tanpa pengaturan itu,
halaman memakai channel yang sudah terhubung. `YOUTUBE_API_KEY` dapat digunakan
untuk mengganti kunci API yang dipakai server.
