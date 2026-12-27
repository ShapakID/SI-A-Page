# Desain SI-A v2

Identitas: papan pengumuman kelas yang colorful dan hidup, bukan template SaaS.

- **Palet solid**: kertas krem `#fff8ec`, tinta `#1d1b2e`, ungu `#6d28d9`, merah
  `#e11d48`, kuning `#facc15`, biru `#0284c7`, orange `#ea580c`, pink `#db2777`,
  teal `#0f766e`. Tanpa gradient ungu-biru dan tanpa glassmorphism.
- **Mode gelap**: toggle matahari/bulan di header publik, admin, dan login.
  Pilihan disimpan di `localStorage`, awalnya mengikuti sistem. Warna
  tinta/kertas/kartu memakai CSS variable (`--ink`, `--paper`, `--card`) supaya
  border, bayangan, dan teks ikut berubah; aksen pastel memakai varian gelap.
- **Bentuk**: border tinta 2px, bayangan offset keras (`shadow-pop`), kartu sedikit
  miring saat hover, stiker label per section. Logo kelas belum dibuat, jadi
  profil memakai placeholder kotak SI-A dengan label "Logo kelas menyusul".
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
