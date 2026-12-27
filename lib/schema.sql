-- Schema SI-A v2. Tabel lama dipertahankan apa adanya agar data Turso lama tetap terbaca.
-- Tabel baru: courses, announcements, gallery_items, site_meta. Semua IF NOT EXISTS, tanpa DROP.
-- Anggota/struktur batal total: tidak ada tabel members.
-- materials adalah tabel lama di luar v1: dipertahankan, tidak ditampilkan, data tidak dihapus.
CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT, day_of_week INTEGER NOT NULL,
  subject TEXT NOT NULL, lecturer TEXT NOT NULL, start_time TEXT NOT NULL,
  end_time TEXT NOT NULL, room TEXT NOT NULL, semester INTEGER NOT NULL DEFAULT 3,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS schedule_overrides (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, schedule_id INTEGER NOT NULL,
  subject TEXT NOT NULL, lecturer TEXT NOT NULL, start_time TEXT NOT NULL,
  end_time TEXT NOT NULL, room TEXT NOT NULL, status TEXT NOT NULL, note TEXT,
  updated_by TEXT NOT NULL, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
  UNIQUE(date, schedule_id)
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, subject TEXT NOT NULL,
  category TEXT NOT NULL, deadline TEXT NOT NULL, description TEXT,
  submission_url TEXT, status TEXT NOT NULL DEFAULT 'active',
  created_by TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, subject TEXT NOT NULL,
  semester INTEGER NOT NULL, lecturer TEXT, drive_url TEXT NOT NULL,
  material_type TEXT NOT NULL, created_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL,
  link_url TEXT, pinned INTEGER NOT NULL DEFAULT 0, created_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS gallery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, caption TEXT,
  image_url TEXT NOT NULL DEFAULT '', event_date TEXT,
  visibility TEXT NOT NULL DEFAULT 'public',
  image_data TEXT, image_mime TEXT, image_size INTEGER,
  created_by TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  credits INTEGER NOT NULL, has_practicum INTEGER NOT NULL DEFAULT 0,
  semester INTEGER NOT NULL, lecturer TEXT, created_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS site_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- Kolom tambahan yang ditambah initDb bila belum ada:
--   schedules.course_code TEXT   -- NULL untuk arsip semester lama
--   schedules.kind TEXT DEFAULT 'teori'  -- 'teori' | 'praktikum'
--   gallery_items.visibility / image_data / image_mime / image_size
--     -- untuk tabel galeri draft lama; image_data base64 foto upload admin
