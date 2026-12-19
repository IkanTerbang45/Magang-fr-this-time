# SYARAT MAGANG
Syarat magang SMKN 2 SBY

## Menjalankan backend

Gunakan Node.js 24 untuk lingkungan pengembangan yang sudah diuji. Instal
dependensi dengan `npm.cmd ci` di PowerShell atau `npm ci` di shell lain.

Setel `JWTOKENSECRET` di berkas `.env` pada direktori proyek, lalu jalankan
`npm.cmd start` di PowerShell atau `npm start` di shell lain. Buka
`http://localhost:3000`.

Akun disimpan di `BackendTgs.db`. Instalasi dependensi tidak membuat akun admin.

## Penyimpanan permanen di Railway

Tambahkan Volume pada service aplikasi di Railway dan atur mount path ke
`/data`. Railway mengatur variabel `RAILWAY_VOLUME_MOUNT_PATH` secara otomatis.
Server menggunakan volume tersebut untuk database (`/data/BackendTgs.db`)
dan gambar dalam isi berita (`/data/uploads/posts`). URL gambar tetap
`/uploads/posts/...`.

Deploy ulang setelah volume terpasang. Pada deployment pertama dengan volume
kosong, database baru akan dibuat secara otomatis. Jika sudah memiliki data di
container lama, cadangkan dan pindahkan database beserta gambar yang diunggah
sebelum mengganti deployment. Data lokal tetap menggunakan `BackendTgs.db` dan
`public/uploads/posts` pada direktori proyek.

Untuk mengatur channel YouTube di halaman Kabar, isi `YOUTUBE_CHANNEL_IDS`
di `.env` dengan ID channel yang dipisahkan koma. Tanpa pengaturan itu,
halaman memakai channel yang sudah terhubung. `YOUTUBE_API_KEY` dapat digunakan
untuk mengganti kunci API yang dipakai server.
