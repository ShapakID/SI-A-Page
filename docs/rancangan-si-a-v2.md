# Rancangan SI-A v2 (ringkas)

Disusun mengikuti alur shapak-si-skills: wawancara kebutuhan dulu, rangkuman
dikonfirmasi Shapak pada 2026-12-27, baru design dan build. Isi dokumen ini hanya
kebutuhan hasil wawancara, bukan asumsi baru.

## 1. Ringkasan konteks & aktor

- **Konteks**: info kelas di WhatsApp tercampur chat lain sehingga info lama
  sering tidak terbaca. Website SI-A (Sistem Informasi A, Fakultas Teknik,
  Universitas Tadulako, angkatan 2025) menjadi pusat info harian dan profil
  kelas. Rombak total, tetap di deployment Vercel yang sama. Semester yang
  ditampilkan dipilih admin (koreksi Shapak 2026-12-27: jangan menyimpulkan
  semester dari tanggal); default awal semester 4.
- **Aktor**: publik/anggota kelas (membaca tanpa login), admin/pengurus kelas
  (mengelola data, login Google whitelist `ADMIN_EMAILS`), Google OAuth dan
  Turso/LibSQL sebagai layanan eksternal.

## 2. Kebutuhan sistem (FURPS+ ringkas)

**Fungsional wajib v1**

1. Publik melihat profil kelas: nama kelas, angkatan, program studi, dan logo
   kelas SI-A25 (perisai navy-teal-cyan, motif sirkuit).
2. Publik melihat mata kuliah semester aktif pilihan admin (awal: 7 mata kuliah
   semester 4, 24 SKS, 4 berpraktikum) dan slot
   jadwalnya begitu admin mengisi hari/jam/ruang/dosen. Praktikum punya slot
   terpisah. Perubahan per tanggal (online, pindah ruang, ganti jam, batal,
   catatan) tampil sebagai perubahan terdekat. Hari/jam/ruang/dosen yang belum
   ada tampil "menyusul", tidak dikarang.
3. Publik membaca pengumuman di halaman terpisah `/pengumuman` (judul, isi, tanggal, link, pin/penting);
   pengumuman lama masuk arsip yang tetap bisa dilihat semua orang.
4. Publik melihat tugas di halaman terpisah `/tugas` (mata kuliah, deadline tanggal+jam WITA urut terdekat,
   keterangan, link pengumpulan bila ada); tugas lewat deadline masuk arsip publik.
5. Publik melihat galeri foto public (caption + tanggal). Admin upload foto
   langsung dan mengatur tiap foto public/private.
6. Admin memilih semester aktif (1–14) yang ditampilkan ke publik,
   menambah/menghapus mata kuliah, slot jadwal, perubahan jadwal,
   pengumuman, tugas, dan foto galeri; mengisi dosen mata kuliah.

**Di luar v1**: anggota dan struktur kelas dibatalkan total (nama/NIM anggota
tidak ditampilkan dan tidak disimpan), materi/link menyusul, foto anggota dan
Instagram menyusul.

**Nonfungsional**

- *Functionality*: tema colorful beranimasi selaras logo kelas SI-A25
  (palet navy/teal/cyan/biru es, motif sirkuit halus), mode terang dan gelap,
  Bahasa Indonesia. Merah hanya untuk hapus/error/deadline.
- *Usability*: responsif di HP, label form terlihat, fokus keyboard, target
  sentuh minimal 44px pada kontrol utama.
- *Reliability*: data lama tidak dihapus; inisialisasi schema idempoten;
  hanya semester aktif pilihan admin yang tampil, semester lain jadi arsip.
- *Performance*: animasi CSS/IntersectionObserver ringan, hormati
  `prefers-reduced-motion`; foto galeri dikompres di browser admin
  (sisi terpanjang maksimal 1600px) dan dibatasi 2 MB setelah kompresi.
- *Supportability*: nama env Vercel lama dipertahankan; semester aktif setting
  admin di `site_meta` (default migrasi 4), bukan konstanta.
- *Batasan*: hari/jam/ruang/dosen semester aktif belum tersedia. Logo kelas
  SI-A25 disimpan sebagai data URI teks di `lib/logo.ts`, disajikan route `/api/logo` (snapshot push GitHub
  hanya UTF-8, binary tidak ikut).

## 3. Alur & pemodelan

As-is: info dibagikan di WhatsApp, tercampur, info lama sulit ditemukan lagi.
To-be: publik membuka halaman, sistem membaca data semester aktif pilihan
admin dan konten kelas dari Turso. Halaman utama menampilkan profil, jadwal,
dan galeri; pengumuman di `/pengumuman` dan tugas di `/tugas`. Header publik
menampilkan Login bila belum login, atau "Halo Admin!" untuk admin whitelist
yang sudah login (tanpa nama/email).
Admin login Google, whitelist diperiksa, form dikirim ke server action, session
diverifikasi ulang di server, input divalidasi, data disimpan, halaman publik
diperbarui. Foto galeri disajikan route `/api/gallery/[id]`; foto private hanya
untuk session admin terverifikasi, selain itu 404.

## 4. Rancangan data & pemetaan MVC

```mermaid
erDiagram
  COURSES ||--o{ SCHEDULES : "punya slot teori/praktikum"
  SCHEDULES ||--o{ SCHEDULE_OVERRIDES : "diubah pada tanggal"
  COURSES {
    int id PK
    string code UK
    string name
    int credits
    boolean has_practicum
    int semester
    string lecturer "nullable, menyusul"
  }
  SCHEDULES {
    int id PK
    string course_code FK "nullable untuk arsip lama"
    int day_of_week
    time start_time
    time end_time
    string room
    string kind "teori/praktikum"
    int semester
  }
  SCHEDULE_OVERRIDES {
    int id PK
    date date
    string status "online/room_changed/time_changed/cancelled"
    string note
  }
  ANNOUNCEMENTS { int id PK string title string body boolean pinned }
  TASKS { int id PK string title string subject datetime deadline }
  GALLERY_ITEMS {
    int id PK
    string title
    string caption
    date event_date
    string visibility "public/private"
    string image_data "base64 foto upload"
  }
```

Mata kuliah dipisah dari slot jadwal (normalisasi): satu mata kuliah dapat punya
slot teori dan praktikum di hari berbeda tanpa mengulang nama/SKS. Tujuh mata
kuliah resmi semester 4 (24 SKS) di-seed sekali dengan penanda `site_meta`.
Setting semester aktif juga disimpan di `site_meta` (key `active_semester`).
Tabel lama `materials` dipertahankan tetapi tidak ditampilkan di v1; tidak ada
tabel anggota. Pemetaan MVC: ERD menjadi tabel Turso, use case admin menjadi
server action (controller), halaman menjadi view.

## 5. Keamanan & tata kelola

- *Confidentiality*: secret hanya di env; whitelist admin hanya dari
  `ADMIN_EMAILS`; nama/NIM anggota tidak disimpan; foto private tidak masuk
  payload publik dan route gambarnya menolak non-admin dengan 404.
- *Integrity*: setiap mutasi memeriksa session Google di server, memvalidasi
  input (termasuk format/ukuran foto dari magic bytes), memakai parameterized
  query, dan hanya menerima URL http/https.
- *Availability*: schema baru `IF NOT EXISTS`, tanpa DROP; data lama tetap terbaca.
- Tata kelola enterprise (COBIT) tidak dipakai: skala website kelas tidak membutuhkannya.

## 6. Rekomendasi pengujian

- Unit/integrasi (`npm test`): whitelist admin, schema lama + baru tanpa tabel
  anggota, data materials lama tidak terhapus, seed semester 4 (7 mata kuliah,
  24 SKS, 4 praktikum), default semester aktif 4, setting semester aktif
  tersimpan dan nilai invalid ditolak, filter mengikuti setting, mutasi v1, foto private
  tidak bocor ke data publik/route gambar, penolakan input tidak valid,
  arsip tugas/pengumuman, tanggal WITA, label status perubahan.
- Black-box: build production, jalankan lokal dengan DB kosong, cek halaman
  publik dan redirect `/admin` ke login, tidak ada section anggota/materi,
  mode gelap, preview desktop/mobile, dan tidak ada overflow.

## Materi yang dilewati

BPMN, DFD rinci, TOGAF/Zachman, COBIT, algoritma/statistik, dan AI dilewati:
website kelas simpel ini tidak membutuhkan pemodelan proses bisnis formal,
tata kelola enterprise, atau fitur AI. Yang dipakai: wawancara kebutuhan,
FURPS+, ERD/normalisasi, keamanan web dasar (CIA), MVC, dan pengujian.
