# SI-A — Website Kelas Sistem Informasi A

Website kelas **Sistem Informasi A, Fakultas Teknik, Universitas Tadulako, angkatan 2025**.
Versi rombak total: pusat info harian dan profil kelas, colorful beranimasi,
dengan mode gelap. UI/UX diselaraskan dengan logo kelas SI-A25 (perisai
navy-teal-cyan, motif sirkuit): palet navy/teal/cyan/biru es di mode terang
dan gelap, logo asli di header, profil, login, panel admin, dan favicon. Halaman utama berisi profil, jadwal, dan galeri; pengumuman
ada di `/pengumuman` dan tugas di `/tugas`.

Stack: Next.js 15 (App Router), Tailwind CSS, Turso/LibSQL, NextAuth Google OAuth.

## Fitur v1

- **Publik** (tanpa login): profil kelas (nama kelas, angkatan, program studi,
  logo kelas SI-A25), mata kuliah dan jadwal
  semester aktif (semester yang ditampilkan dipilih admin, bukan ditebak dari
  tanggal; awalnya semester 4 dengan 7 mata kuliah, 24 SKS) begitu admin mengisi
  hari/jam/ruang/dosen (praktikum punya slot terpisah; perubahan online/pindah
  ruang/ganti jam/batal tampil sebagai perubahan terdekat), dan galeri foto
  public. Pengumuman (pin + terbaru, sisanya arsip publik) ada di halaman
  terpisah `/pengumuman`; tugas urut deadline terdekat (yang lewat deadline
  masuk arsip publik) ada di `/tugas`. Header publik menampilkan tombol Login
  bila belum login, atau "Halo Admin!" bila admin whitelist sudah login. Jadwal semester lain
  tidak tampil sebagai jadwal aktif.
- **Admin** (`/admin`): login Google, hanya email di `ADMIN_EMAILS` yang boleh masuk.
  Admin memilih semester aktif yang ditampilkan ke publik (1–14, tersimpan di
  database), menambah/menghapus mata kuliah, slot jadwal, perubahan jadwal, pengumuman,
  dan tugas; mengisi dosen; serta upload foto galeri langsung (dikompres di browser,
  maksimal 2 MB setelah kompresi) dan mengatur tiap foto menjadi public/private.
  Foto private hanya bisa dilihat admin yang login. Session diverifikasi di server
  pada setiap mutasi.
- **Di luar v1**: anggota dan struktur kelas dibatalkan total (tidak ada nama/NIM
  anggota di website), materi/link menyusul. Section yang belum diisi menampilkan
  empty state; tidak ada data contoh.

## Data lama

Tabel lama `schedules`, `schedule_overrides`, `tasks`, dan `materials` dipertahankan
apa adanya, jadi data yang sudah ada di Turso tetap terbaca setelah rombak.
`materials` di luar v1: datanya tidak dihapus, hanya tidak ditampilkan.
Tabel baru `courses`, `announcements`, `gallery_items`, dan `site_meta` dibuat
otomatis dengan `IF NOT EXISTS`; kolom tambahan ditambah bila belum ada.
Tujuh mata kuliah resmi semester 4 di-seed sekali (hari/jam/ruang/dosen menyusul,
diisi admin). Tidak ada migrasi yang menghapus data.

Rancangan ringkasnya ada di `docs/rancangan-si-a-v2.md`. Semester aktif adalah
setting admin yang tersimpan di `site_meta` (key `active_semester`, default
migrasi 4) dan diubah dari panel admin, bukan konstanta di kode.

## Environment variables

Nama env sama seperti deployment Vercel sebelumnya:

| Variable | Keterangan |
|---|---|
| `TURSO_DATABASE_URL` | URL database LibSQL/Turso |
| `TURSO_AUTH_TOKEN` | Token Turso |
| `NEXTAUTH_URL` | URL dasar aplikasi |
| `NEXTAUTH_SECRET` | Secret sesi NextAuth |
| `GOOGLE_CLIENT_ID` | OAuth Client ID Google |
| `GOOGLE_CLIENT_SECRET` | OAuth Client Secret Google |
| `ADMIN_EMAILS` | Email admin, pisahkan dengan koma |
| `ALLOW_DEV_LOGIN` | Nama env lama; dipertahankan, v2 tidak memakai login dev |
| `NEXT_PUBLIC_ANGKATAN` | Tahun angkatan, mis. `2025` |

Lihat `.env.example`. Jangan commit nilai asli.

## Menjalankan lokal

```bash
cp .env.example .env.local   # lalu isi; untuk coba UI saja, kosongkan TURSO_* agar memakai file:local.db
npm install
npm test
npm run build
npm run dev
```

Buka `http://localhost:3000`. Panel admin ada di `/admin` dan membutuhkan Google OAuth
dengan redirect URI `http://localhost:3000/api/auth/callback/google`.

## Deploy

Deployment Vercel yang sudah ada dapat memakai environment variables yang sama.
Tambahkan redirect URI production `https://<domain>/api/auth/callback/google` di Google
Cloud Console. Cek `GET /api/health` untuk memastikan env lengkap dan database terhubung
(endpoint ini hanya melaporkan nama env yang kosong, bukan nilainya).
