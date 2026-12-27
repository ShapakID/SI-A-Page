import { createClient, type Client } from '@libsql/client';
import type {
  Announcement, Course, GalleryItem, Schedule, ScheduleOverride, Task,
} from './types.ts';

let globalClient: Client | null = null;

export function getDbClient(overrideUrl?: string): Client {
  if (overrideUrl) return createClient({ url: overrideUrl });
  if (globalClient) return globalClient;
  globalClient = createClient({
    url: process.env.TURSO_DATABASE_URL || 'file:local.db',
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  return globalClient;
}

/**
 * Schema v2. Tabel lama (schedules, schedule_overrides, tasks, materials)
 * dipertahankan persis supaya data nyata di Turso/Vercel tetap terbaca;
 * materials di luar v1 jadi hanya tidak ditampilkan, datanya tidak dihapus.
 * Anggota/struktur batal total: tidak ada tabel members yang dibuat/dibaca.
 * Tabel baru hanya ditambah dengan IF NOT EXISTS. Tidak ada DROP di sini.
 */
const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day_of_week INTEGER NOT NULL, subject TEXT NOT NULL, lecturer TEXT NOT NULL,
    start_time TEXT NOT NULL, end_time TEXT NOT NULL, room TEXT NOT NULL,
    semester INTEGER NOT NULL DEFAULT 3, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS schedule_overrides (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL, schedule_id INTEGER NOT NULL, subject TEXT NOT NULL,
    lecturer TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
    room TEXT NOT NULL, status TEXT NOT NULL, note TEXT, updated_by TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
    UNIQUE(date, schedule_id)
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL, subject TEXT NOT NULL, category TEXT NOT NULL,
    deadline TEXT NOT NULL, description TEXT, submission_url TEXT,
    status TEXT NOT NULL DEFAULT 'active', created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL, subject TEXT NOT NULL, semester INTEGER NOT NULL,
    lecturer TEXT, drive_url TEXT NOT NULL, material_type TEXT NOT NULL,
    created_by TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL, body TEXT NOT NULL, link_url TEXT,
    pinned INTEGER NOT NULL DEFAULT 0, created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, credits INTEGER NOT NULL,
    has_practicum INTEGER NOT NULL DEFAULT 0, semester INTEGER NOT NULL,
    lecturer TEXT, created_by TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS site_meta (
    key TEXT PRIMARY KEY, value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS gallery_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL, caption TEXT, image_url TEXT NOT NULL DEFAULT '', event_date TEXT,
    visibility TEXT NOT NULL DEFAULT 'public',
    image_data TEXT, image_mime TEXT, image_size INTEGER,
    created_by TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
];

/**
 * Semester aktif adalah setting admin yang tersimpan di site_meta
 * (key 'active_semester'), bukan konstanta. Default migrasi 4 supaya
 * tampilan production tidak berubah sebelum admin menggantinya.
 */
export const DEFAULT_ACTIVE_SEMESTER = 4;
export const MIN_SEMESTER = 1;
export const MAX_SEMESTER = 14;
export const ACTIVE_SEMESTER_KEY = 'active_semester';

/** Mata kuliah resmi semester 4 dari Shapak. Hari/jam/ruang/dosen belum ada, tidak dikarang. */
export const SEMESTER_4_COURSES = [
  { code: 'U00241007', name: 'Kajian Lingkungan Hidup', credits: 2, has_practicum: 0 },
  { code: 'U00241006', name: 'Kewirausahaan', credits: 2, has_practicum: 0 },
  { code: 'F14252015', name: 'Pemrograman Web', credits: 4, has_practicum: 1 },
  { code: 'F14252016', name: 'Big Data', credits: 4, has_practicum: 1 },
  { code: 'F14252017', name: 'Sistem Pendukung Cerdas', credits: 4, has_practicum: 1 },
  { code: 'F14252018', name: 'Data Sains', credits: 4, has_practicum: 1 },
  { code: 'F14252019', name: 'Manajemen Proyek Sistem Informasi', credits: 4, has_practicum: 0 },
] as const;

async function addColumnIfMissing(db: Client, table: string, column: string, definition: string) {
  const info = await db.execute(`PRAGMA table_info(${table})`);
  const exists = info.rows.some((row) => String(row.name) === column);
  if (!exists) await db.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

export async function initDb(client?: Client): Promise<void> {
  const db = client || getDbClient();
  for (const sql of STATEMENTS) await db.execute(sql);
  // Slot jadwal menunjuk mata kuliah; baris lama course_code-nya NULL (arsip).
  await addColumnIfMissing(db, 'schedules', 'course_code', 'TEXT');
  await addColumnIfMissing(db, 'schedules', 'kind', "TEXT DEFAULT 'teori'");
  await addColumnIfMissing(db, 'gallery_items', 'visibility', "TEXT DEFAULT 'public'");
  await addColumnIfMissing(db, 'gallery_items', 'image_data', 'TEXT');
  await addColumnIfMissing(db, 'gallery_items', 'image_mime', 'TEXT');
  await addColumnIfMissing(db, 'gallery_items', 'image_size', 'INTEGER');

  // Default semester aktif; INSERT OR IGNORE supaya pilihan admin tidak tertimpa.
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_meta (key, value) VALUES (?, ?)',
    args: [ACTIVE_SEMESTER_KEY, String(DEFAULT_ACTIVE_SEMESTER)],
  });

  const seeded = await db.execute({
    sql: "SELECT value FROM site_meta WHERE key = 'seeded_semester_4_courses'",
    args: [],
  });
  if (seeded.rows.length === 0) {
    for (const course of SEMESTER_4_COURSES) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO courses (code, name, credits, has_practicum, semester, created_by)
              VALUES (?, ?, ?, ?, 4, 'seed-semester-4')`,
        args: [course.code, course.name, course.credits, course.has_practicum],
      });
    }
    await db.execute({
      sql: "INSERT OR IGNORE INTO site_meta (key, value) VALUES ('seeded_semester_4_courses', '1')",
      args: [],
    });
  }
}

/** Baca setting semester aktif; nilai rusak/di luar rentang jatuh ke default. */
async function readActiveSemester(db: Client): Promise<number> {
  const result = await db.execute({
    sql: 'SELECT value FROM site_meta WHERE key = ?',
    args: [ACTIVE_SEMESTER_KEY],
  });
  const value = Number(result.rows[0]?.value);
  return Number.isInteger(value) && value >= MIN_SEMESTER && value <= MAX_SEMESTER
    ? value
    : DEFAULT_ACTIVE_SEMESTER;
}

export async function getActiveSemester(db: Client): Promise<number> {
  await initDb(db);
  return readActiveSemester(db);
}

async function rows<T>(db: Client, sql: string, args: (string | number)[] = []): Promise<T[]> {
  const result = await db.execute({ sql, args });
  return result.rows as unknown as T[];
}

export interface ClassData {
  activeSemester: number;
  courses: Course[];
  schedules: Schedule[];
  overrides: ScheduleOverride[];
  announcements: Announcement[];
  tasks: Task[];
  gallery: GalleryItem[];
}

// Kolom galeri yang aman dikirim ke halaman: bytes foto (image_data) tidak pernah ikut.
const GALLERY_COLS = `id, title, caption, image_url, event_date,
  COALESCE(visibility, 'public') AS visibility,
  CASE WHEN image_data IS NOT NULL THEN 1 ELSE 0 END AS has_image,
  created_by, created_at`;

export async function getClassData(
  db: Client,
  options: { semester?: number; today: string },
): Promise<ClassData> {
  await initDb(db);
  // Tanpa override eksplisit, publik mengikuti setting semester aktif admin.
  const semester = options.semester ?? (await readActiveSemester(db));
  const [courses, schedules, overrides, announcements, tasks, gallery] =
    await Promise.all([
      rows<Course>(db, 'SELECT * FROM courses WHERE semester = ? ORDER BY code', [semester]),
      rows<Schedule>(db, 'SELECT * FROM schedules WHERE semester = ? ORDER BY day_of_week, start_time', [semester]),
      // Perubahan hari ini dan mendatang; yang sudah lewat tidak ditampilkan lagi.
      rows<ScheduleOverride>(db, 'SELECT * FROM schedule_overrides WHERE date >= ? ORDER BY date, start_time', [options.today]),
      rows<Announcement>(db, 'SELECT * FROM announcements ORDER BY pinned DESC, id DESC'),
      rows<Task>(db, 'SELECT * FROM tasks ORDER BY deadline ASC, id DESC'),
      // Publik hanya foto public; private tidak masuk payload sama sekali.
      rows<GalleryItem>(db, `SELECT ${GALLERY_COLS} FROM gallery_items
        WHERE COALESCE(visibility, 'public') = 'public'
        ORDER BY COALESCE(event_date, created_at) DESC, id DESC`),
    ]);
  return { activeSemester: semester, courses, schedules, overrides, announcements, tasks, gallery };
}

export async function getAdminData(db: Client): Promise<ClassData> {
  await initDb(db);
  const activeSemester = await readActiveSemester(db);
  const [courses, schedules, overrides, announcements, tasks, gallery] =
    await Promise.all([
      rows<Course>(db, 'SELECT * FROM courses ORDER BY semester DESC, code'),
      rows<Schedule>(db, 'SELECT * FROM schedules ORDER BY semester DESC, day_of_week, start_time'),
      rows<ScheduleOverride>(db, 'SELECT * FROM schedule_overrides ORDER BY date DESC, id DESC'),
      rows<Announcement>(db, 'SELECT * FROM announcements ORDER BY pinned DESC, id DESC'),
      rows<Task>(db, 'SELECT * FROM tasks ORDER BY deadline ASC, id DESC'),
      rows<GalleryItem>(db, `SELECT ${GALLERY_COLS} FROM gallery_items ORDER BY id DESC`),
    ]);
  return { activeSemester, courses, schedules, overrides, announcements, tasks, gallery };
}

export async function getPublicTasks(db: Client): Promise<Task[]> {
  await initDb(db);
  return rows<Task>(db, 'SELECT * FROM tasks ORDER BY deadline ASC, id DESC');
}

export async function getPublicAnnouncements(db: Client): Promise<Announcement[]> {
  await initDb(db);
  return rows<Announcement>(db, 'SELECT * FROM announcements ORDER BY pinned DESC, id DESC');
}

/**
 * Bytes foto galeri untuk route gambar. Foto private hanya dikembalikan bila
 * pemanggil sudah terverifikasi admin; selain itu null (route menjawab 404,
 * supaya keberadaan foto private tidak bocor).
 */
export async function getGalleryImage(
  db: Client,
  id: number,
  isAdmin: boolean,
): Promise<{ bytes: Buffer; mime: string; visibility: string } | null> {
  await initDb(db);
  const result = await db.execute({
    sql: `SELECT COALESCE(visibility, 'public') AS visibility, image_data, image_mime
          FROM gallery_items WHERE id = ?`,
    args: [id],
  });
  const row = result.rows[0] as Record<string, unknown> | undefined;
  if (!row || !row.image_data) return null;
  const visibility = String(row.visibility);
  if (visibility !== 'public' && !isAdmin) return null;
  return {
    bytes: Buffer.from(String(row.image_data), 'base64'),
    mime: String(row.image_mime || 'image/jpeg'),
    visibility,
  };
}
