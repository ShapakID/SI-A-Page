# Desain SI-A v2

Identitas: papan pengumuman kelas yang colorful dan hidup, bukan template SaaS.

- **Palet logo kelas SI-A25**: perisai navy `#041e42`, navy-teal `#064e6e`,
  teal `#0b7f8c`/`#0f766e`, cyan `#22c7dd`/`#0891b2`, biru es `#dff6fb`,
  putih. Aksen kartu memakai gradasi keluarga navy-teal-cyan itu, tetap
  colorful dan beranimasi. Merah/rose hanya untuk hapus, error, dan deadline.
- **Mode gelap**: toggle matahari/bulan di header publik, admin, dan login.
  Pilihan disimpan di `localStorage`, awalnya mengikuti sistem. Warna
  tinta/kertas/kartu memakai CSS variable (`--ink`, `--paper`, `--card`) supaya
  border, bayangan, dan teks ikut berubah; aksen pastel memakai varian gelap.
  Terang: latar putih kebiruan/es, teks navy, kartu putih. Gelap: latar navy
  sangat gelap seperti perisai, kartu navy lebih terang, aksen cyan menyala.
  Pasangan latar+teks badge/chip selalu eksplisit di kedua mode.
- **Bentuk**: border tinta 2px, bayangan offset keras (`shadow-pop`), kartu sedikit
  miring saat hover, stiker label per section. Logo kelas SI-A25 (perisai
  navy-teal-cyan, motif sirkuit) tampil di header publik, profil/hero, login
  admin, panel admin, footer, dan favicon. Latar putih logo diolah transparan;
  datanya disimpan sebagai data URI teks di `lib/logo.ts` dan disajikan lewat route `/api/logo` karena snapshot push
  GitHub hanya menerima file UTF-8. Motif sirkuit jadi dekorasi latar halus
  (titik node + garis tipis).
- **Tipografi**: serif display untuk judul, sans sistem untuk isi, angka tabular
  untuk jam.
- **Animasi ringan**: elemen melayang, marquee kata, reveal saat scroll
  (IntersectionObserver), hover terangkat. Semua dimatikan pada
  `prefers-reduced-motion`.
- **Aksesibilitas**: kontras teks utama tinggi di kedua mode, target sentuh
  minimal 44px pada kontrol utama, label form terlihat, fokus keyboard jelas,
  navigasi anchor dengan `scroll-mt`, tombol tema berlabel aria.
- Header publik: tombol **Login** sebelum login, **Halo Admin!** setelah admin
  login. Tugas dan pengumuman halaman terpisah (`/tugas`, `/pengumuman`).
