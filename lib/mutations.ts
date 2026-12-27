import type { Client } from '@libsql/client';
import { ACTIVE_SEMESTER_KEY, MAX_SEMESTER, MIN_SEMESTER } from './db.ts';
import {
  dateValue, deadlineValue, enumValue, intInRange, optionalText, optionalUrl,
  requiredText, timeValue,
} from './validation.ts';

/**
 * Inti mutasi admin. Fungsi di sini hanya dipanggil dari server action
 * setelah session Google diverifikasi di server (lihat app/actions).
 */
export type Entity =
  | 'courses' | 'schedules' | 'schedule_overrides' | 'announcements' | 'tasks'
  | 'gallery_items';

const TABLES: Record<Entity, string> = {
  courses: 'courses',
  schedules: 'schedules',
  schedule_overrides: 'schedule_overrides',
  announcements: 'announcements',
  tasks: 'tasks',
  gallery_items: 'gallery_items',
};

export async function deleteRow(db: Client, entity: string, id: unknown): Promise<void> {
  const table = TABLES[entity as Entity];
  if (!table) throw new Error('Jenis data tidak dikenal.');
  const rowId = intInRange(id, 'ID', 1, Number.MAX_SAFE_INTEGER);
  if (entity === 'schedules') {
    await db.execute({ sql: 'DELETE FROM schedule_overrides WHERE schedule_id = ?', args: [rowId] });
  }
  if (entity === 'courses') {
    const found = await db.execute({ sql: 'SELECT code FROM courses WHERE id = ?', args: [rowId] });
    const code = found.rows[0]?.code;
    if (code) {
      await db.execute({
        sql: 'DELETE FROM schedule_overrides WHERE schedule_id IN (SELECT id FROM schedules WHERE course_code = ?)',
        args: [String(code)],
      });
      await db.execute({ sql: 'DELETE FROM schedules WHERE course_code = ?', args: [String(code)] });
    }
  }
  await db.execute({ sql: `DELETE FROM ${table} WHERE id = ?`, args: [rowId] });
}

/**
 * Setting semester aktif: menentukan mata kuliah + jadwal yang tampil di
 * publik. Data semester lain tidak dihapus, hanya tidak ditampilkan.
 */
export async function setActiveSemester(db: Client, input: Record<string, unknown>): Promise<number> {
  const semester = intInRange(input.semester, 'Semester aktif', MIN_SEMESTER, MAX_SEMESTER);
  await db.execute({
    sql: `INSERT INTO site_meta (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [ACTIVE_SEMESTER_KEY, String(semester)],
  });
  return semester;
}

export async function createCourse(db: Client, email: string, input: Record<string, unknown>) {
  const code = requiredText(input.code, 'Kode mata kuliah', 20).toUpperCase();
  if (!/^[A-Z0-9]+$/.test(code)) throw new Error('Kode mata kuliah hanya boleh huruf dan angka.');
  await db.execute({
    sql: `INSERT INTO courses (code, name, credits, has_practicum, semester, lecturer, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      code,
      requiredText(input.name, 'Nama mata kuliah', 160),
      intInRange(input.credits, 'SKS', 1, 10),
      input.has_practicum === 'on' || input.has_practicum === true || input.has_practicum === '1' ? 1 : 0,
      intInRange(input.semester, 'Semester', 1, 14),
      optionalText(input.lecturer, 'Dosen', 160),
      email,
    ],
  });
}

export async function updateCourseLecturer(db: Client, input: Record<string, unknown>) {
  const code = requiredText(input.course_code, 'Mata kuliah', 20).toUpperCase();
  const result = await db.execute({
    sql: 'UPDATE courses SET lecturer = ? WHERE code = ?',
    args: [optionalText(input.lecturer, 'Dosen', 160), code],
  });
  if (result.rowsAffected === 0) throw new Error('Mata kuliah tidak ditemukan.');
}

/**
 * Slot jadwal. Bila course_code diisi, nama/semester diambil dari mata kuliahnya
 * dan dosen boleh kosong (belum diumumkan). Tanpa course_code = input manual lama.
 */
export async function createSchedule(db: Client, input: Record<string, unknown>) {
  const start = timeValue(input.start_time, 'Jam mulai');
  const end = timeValue(input.end_time, 'Jam selesai');
  if (end <= start) throw new Error('Jam selesai harus setelah jam mulai.');

  let subject: string;
  let semester: number;
  let courseCode: string | null = null;
  const rawCode = typeof input.course_code === 'string' ? input.course_code.trim().toUpperCase() : '';
  if (rawCode) {
    const found = await db.execute({ sql: 'SELECT * FROM courses WHERE code = ?', args: [rawCode] });
    const course = found.rows[0] as Record<string, unknown> | undefined;
    if (!course) throw new Error('Mata kuliah tidak ditemukan.');
    subject = String(course.name);
    semester = Number(course.semester);
    courseCode = rawCode;
  } else {
    subject = requiredText(input.subject, 'Mata kuliah', 160);
    semester = intInRange(input.semester, 'Semester', 1, 14);
  }

  await db.execute({
    sql: `INSERT INTO schedules
            (day_of_week, subject, lecturer, start_time, end_time, room, semester, course_code, kind)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      intInRange(input.day_of_week, 'Hari', 1, 7),
      subject,
      optionalText(input.lecturer, 'Dosen', 160) ?? '',
      start, end,
      requiredText(input.room, 'Ruang', 80),
      semester,
      courseCode,
      enumValue(input.kind || 'teori', ['teori', 'praktikum'] as const, 'Jenis sesi'),
    ],
  });
}

export async function createScheduleOverride(db: Client, email: string, input: Record<string, unknown>) {
  const scheduleId = intInRange(input.schedule_id, 'Mata kuliah', 1, Number.MAX_SAFE_INTEGER);
  const found = await db.execute({ sql: 'SELECT * FROM schedules WHERE id = ?', args: [scheduleId] });
  const schedule = found.rows[0] as Record<string, unknown> | undefined;
  if (!schedule) throw new Error('Mata kuliah tidak ditemukan.');
  const start = timeValue(input.start_time || schedule.start_time, 'Jam mulai');
  const end = timeValue(input.end_time || schedule.end_time, 'Jam selesai');
  if (end <= start) throw new Error('Jam selesai harus setelah jam mulai.');
  await db.execute({
    sql: `INSERT INTO schedule_overrides
            (date, schedule_id, subject, lecturer, start_time, end_time, room, status, note, updated_by, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          ON CONFLICT(date, schedule_id) DO UPDATE SET
            start_time = excluded.start_time, end_time = excluded.end_time,
            room = excluded.room, status = excluded.status, note = excluded.note,
            updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP`,
    args: [
      dateValue(input.date, 'Tanggal'),
      scheduleId,
      String(schedule.subject),
      String(schedule.lecturer),
      start, end,
      requiredText(input.room || schedule.room, 'Ruang', 80),
      enumValue(input.status, ['normal', 'online', 'room_changed', 'time_changed', 'cancelled'] as const, 'Status'),
      optionalText(input.note, 'Catatan', 500),
      email,
    ],
  });
}

export async function createAnnouncement(db: Client, email: string, input: Record<string, unknown>) {
  await db.execute({
    sql: 'INSERT INTO announcements (title, body, link_url, pinned, created_by) VALUES (?, ?, ?, ?, ?)',
    args: [
      requiredText(input.title, 'Judul pengumuman', 180),
      requiredText(input.body, 'Isi pengumuman', 3000),
      optionalUrl(input.link_url, 'Tautan'),
      input.pinned === 'on' || input.pinned === true || input.pinned === '1' ? 1 : 0,
      email,
    ],
  });
}

export async function createTask(db: Client, email: string, input: Record<string, unknown>) {
  await db.execute({
    sql: `INSERT INTO tasks (title, subject, category, deadline, description, submission_url, status, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      requiredText(input.title, 'Judul tugas', 180),
      requiredText(input.subject, 'Mata kuliah', 160),
      enumValue(input.category, ['tugas', 'project', 'uts_uas'] as const, 'Kategori'),
      deadlineValue(input.deadline),
      optionalText(input.description, 'Deskripsi', 2000),
      optionalUrl(input.submission_url, 'Tautan pengumpulan'),
      enumValue(input.status || 'active', ['active', 'closed'] as const, 'Status'),
      email,
    ],
  });
}

/** Batas foto galeri setelah kompresi di browser admin: 2 MB. */
export const MAX_GALLERY_IMAGE_BYTES = 2 * 1024 * 1024;

const IMAGE_SIGNATURES: Record<string, (bytes: Buffer) => boolean> = {
  'image/jpeg': (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.length > 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
};

function galleryVisibility(value: unknown): 'public' | 'private' {
  if (value === 'public' || value === 'private') return value;
  throw new Error('Visibilitas foto harus public atau private.');
}

/**
 * Upload foto galeri langsung oleh admin. Bytes foto disimpan di Turso
 * (base64) supaya tidak perlu layanan storage baru; foto private hanya
 * disajikan route gambar setelah session admin terverifikasi.
 */
export async function createGalleryItem(db: Client, email: string, input: Record<string, unknown>) {
  const visibility = galleryVisibility(input.visibility ?? 'public');
  const bytes = input.image_bytes;
  if (!Buffer.isBuffer(bytes) || bytes.length === 0) {
    throw new Error('Pilih foto yang mau diupload dulu.');
  }
  if (bytes.length > MAX_GALLERY_IMAGE_BYTES) {
    throw new Error('Foto terlalu besar. Maksimal 2 MB setelah kompresi.');
  }
  const mime = typeof input.image_mime === 'string' ? input.image_mime : '';
  const signature = IMAGE_SIGNATURES[mime];
  if (!signature || !signature(bytes)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP yang valid.');
  }
  await db.execute({
    sql: `INSERT INTO gallery_items
            (title, caption, image_url, event_date, visibility, image_data, image_mime, image_size, created_by)
          VALUES (?, ?, '', ?, ?, ?, ?, ?, ?)`,
    args: [
      requiredText(input.title, 'Judul foto', 180),
      optionalText(input.caption, 'Keterangan', 1000),
      dateValue(input.event_date, 'Tanggal kegiatan', false),
      visibility,
      bytes.toString('base64'),
      mime,
      bytes.length,
      email,
    ],
  });
}

export async function setGalleryVisibility(db: Client, input: Record<string, unknown>) {
  const id = intInRange(input.id, 'ID', 1, Number.MAX_SAFE_INTEGER);
  const result = await db.execute({
    sql: 'UPDATE gallery_items SET visibility = ? WHERE id = ?',
    args: [galleryVisibility(input.visibility), id],
  });
  if (result.rowsAffected === 0) throw new Error('Foto tidak ditemukan.');
}
