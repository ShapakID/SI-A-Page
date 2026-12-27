import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ACTIVE_SEMESTER, getActiveSemester, getAdminData, getClassData,
  getDbClient, getGalleryImage, initDb,
} from '../lib/db.ts';
import {
  createAnnouncement, createCourse, createGalleryItem, createSchedule,
  createScheduleOverride, createTask, deleteRow, setActiveSemester,
  setGalleryVisibility,
} from '../lib/mutations.ts';

const email = 'admin@example.com';
// JPEG 1x1 valid (magic bytes FF D8 FF) untuk uji upload.
const JPEG_1PX = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
  'base64',
);

test('initDb mempertahankan data lama, tanpa tabel anggota, default semester aktif 4', async () => {
  const db = getDbClient('file::memory:');
  await db.execute(`CREATE TABLE schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT, day_of_week INTEGER NOT NULL, subject TEXT NOT NULL,
    lecturer TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, room TEXT NOT NULL,
    semester INTEGER NOT NULL DEFAULT 3, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  await db.execute({
    sql: 'INSERT INTO schedules (day_of_week, subject, lecturer, start_time, end_time, room, semester) VALUES (1, ?, ?, ?, ?, ?, 3)',
    args: ['Kecerdasan Artifisial', 'Dosen Lama', '07:30', '09:30', 'Ruang Lama'],
  });
  await db.execute(`CREATE TABLE materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, subject TEXT NOT NULL,
    semester INTEGER NOT NULL, lecturer TEXT, drive_url TEXT NOT NULL,
    material_type TEXT NOT NULL, created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  await db.execute({
    sql: 'INSERT INTO materials (title, subject, semester, drive_url, material_type, created_by) VALUES (?, ?, 3, ?, ?, ?)',
    args: ['Slide Lama', 'Kecerdasan Artifisial', 'https://example.com/slide', 'slide', email],
  });

  await initDb(db);
  await initDb(db);

  const kept = await db.execute('SELECT title FROM materials');
  assert.equal(kept.rows.length, 1, 'data materials lama tidak dihapus');
  const tables = await db.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'",
  );
  assert.equal(tables.rows.length, 0, 'anggota batal total: tabel members tidak dibuat');

  assert.equal(DEFAULT_ACTIVE_SEMESTER, 4);
  assert.equal(await getActiveSemester(db), 4, 'default migrasi tetap 4');
  const data = await getClassData(db, { today: '2026-12-28' });
  assert.equal(data.activeSemester, 4);
  assert.equal(data.schedules.length, 0);
  assert.deepEqual(data.announcements, []);
  assert.deepEqual(data.gallery, []);
  assert.equal('members' in data, false);
  assert.equal('materials' in data, false);
  assert.equal(data.courses.length, 7);
  assert.equal(data.courses.reduce((sum, c) => sum + c.credits, 0), 24);
  assert.equal(data.courses.filter((c) => c.has_practicum).length, 4);
  assert.ok(data.courses.every((c) => c.semester === 4 && !c.lecturer));
});

test('mutasi admin v1: jadwal, perubahan, pengumuman, tugas', async () => {
  const db = getDbClient('file::memory:');
  await initDb(db);

  await createSchedule(db, {
    day_of_week: 2, course_code: 'F14252015', kind: 'praktikum',
    start_time: '10:00', end_time: '12:00', room: 'Lab Contoh',
  });
  const schedule = (await db.execute('SELECT * FROM schedules')).rows[0];
  await createScheduleOverride(db, email, {
    schedule_id: schedule.id, date: '2026-12-29', status: 'room_changed', room: 'Lab Lain', note: 'Pindah lab',
  });
  await createAnnouncement(db, email, { title: 'Info', body: 'Isi info', pinned: 'on' });
  await createTask(db, email, {
    title: 'Tugas 1', subject: 'Pemrograman Web', category: 'tugas',
    deadline: '2026-12-30T23:59', submission_url: 'https://example.com/kumpul',
  });

  let data = await getClassData(db, { semester: 4, today: '2026-12-28' });
  assert.equal(data.schedules.length, 1);
  assert.equal(data.schedules[0].kind, 'praktikum');
  assert.equal(data.overrides.length, 1, 'perubahan jadwal mendatang ikut terbaca publik');
  assert.equal(data.overrides[0].status, 'room_changed');
  assert.equal(data.announcements[0].pinned, 1);
  assert.equal(data.tasks[0].deadline, '2026-12-30 23:59');

  await deleteRow(db, 'announcements', data.announcements[0].id);
  await deleteRow(db, 'schedules', data.schedules[0].id);
  data = await getClassData(db, { semester: 4, today: '2026-12-28' });
  assert.equal(data.announcements.length, 0);
  assert.equal(data.schedules.length, 0);
  assert.equal(data.overrides.length, 0);
});

test('galeri upload: foto private tidak bocor ke publik, admin tetap bisa lihat', async () => {
  const db = getDbClient('file::memory:');
  await initDb(db);

  await createGalleryItem(db, email, {
    title: 'Foto publik', caption: 'Kegiatan', event_date: '2026-12-20',
    visibility: 'public', image_bytes: JPEG_1PX, image_mime: 'image/jpeg',
  });
  await createGalleryItem(db, email, {
    title: 'Foto private', event_date: '2026-12-21',
    visibility: 'private', image_bytes: JPEG_1PX, image_mime: 'image/jpeg',
  });

  const pub = await getClassData(db, { semester: 4, today: '2026-12-28' });
  assert.equal(pub.gallery.length, 1, 'hanya foto public di data publik');
  assert.equal(pub.gallery[0].title, 'Foto publik');
  assert.equal('image_data' in pub.gallery[0], false);

  const admin = await getAdminData(db);
  assert.equal(admin.gallery.length, 2);
  const privateItem = admin.gallery.find((g) => g.title === 'Foto private');
  assert.ok(privateItem);
  assert.equal('image_data' in privateItem, false);

  assert.equal(await getGalleryImage(db, privateItem.id, false), null);
  const asAdmin = await getGalleryImage(db, privateItem.id, true);
  assert.ok(asAdmin);
  assert.equal(asAdmin.mime, 'image/jpeg');
  assert.ok(asAdmin.bytes.length > 0);
  assert.ok(await getGalleryImage(db, pub.gallery[0].id, false));

  await setGalleryVisibility(db, { id: privateItem.id, visibility: 'public' });
  const after = await getClassData(db, { semester: 4, today: '2026-12-28' });
  assert.equal(after.gallery.length, 2);
});

test('mutasi menolak input tidak valid dan entitas di luar v1', async () => {
  const db = getDbClient('file::memory:');
  await initDb(db);
  await assert.rejects(
    () => createSchedule(db, {
      day_of_week: 9, subject: 'X', lecturer: 'Y', start_time: '10:00', end_time: '09:00', room: 'R', semester: 3,
    }),
    /Jam selesai|Hari/,
  );
  await assert.rejects(() => deleteRow(db, 'members', 1), /tidak dikenal/);
  await assert.rejects(() => deleteRow(db, 'materials', 1), /tidak dikenal/);
  await assert.rejects(
    () => createGalleryItem(db, email, { title: 'X', visibility: 'public' }),
    /foto/i,
  );
  await assert.rejects(
    () => createGalleryItem(db, email, {
      title: 'X', visibility: 'public',
      image_bytes: Buffer.from('bukan gambar'), image_mime: 'image/jpeg',
    }),
    /gambar|format/i,
  );
  await assert.rejects(
    () => createGalleryItem(db, email, {
      title: 'X', visibility: 'rahasia',
      image_bytes: JPEG_1PX, image_mime: 'image/jpeg',
    }),
    /visibilitas|public|private/i,
  );
});

test('semester aktif: setting admin tersimpan, invalid ditolak, filter mengikuti', async () => {
  const db = getDbClient('file::memory:');
  await initDb(db);
  assert.equal(await getActiveSemester(db), 4, 'belum diatur admin: default 4');

  // Jadwal semester 4 + mata kuliah semester 5 sebagai pembanding filter.
  await createSchedule(db, {
    day_of_week: 1, course_code: 'F14252015', kind: 'teori',
    start_time: '07:30', end_time: '10:00', room: 'Ruang 1',
  });
  await createCourse(db, email, {
    code: 'F14252020', name: 'Contoh Semester Lima', credits: 3, semester: 5,
  });
  await createSchedule(db, {
    day_of_week: 2, course_code: 'F14252020', kind: 'teori',
    start_time: '10:00', end_time: '12:00', room: 'Ruang 2',
  });

  let data = await getClassData(db, { today: '2026-12-28' });
  assert.equal(data.activeSemester, 4);
  assert.equal(data.courses.length, 7);
  assert.deepEqual(data.schedules.map((slot) => slot.semester), [4]);

  assert.equal(await setActiveSemester(db, { semester: '5' }), 5);
  assert.equal(await getActiveSemester(db), 5, 'setting tersimpan di site_meta');
  await initDb(db);
  assert.equal(await getActiveSemester(db), 5, 'initDb tidak menimpa pilihan admin');

  data = await getClassData(db, { today: '2026-12-28' });
  assert.equal(data.activeSemester, 5);
  assert.deepEqual(data.courses.map((c) => c.code), ['F14252020']);
  assert.deepEqual(data.schedules.map((slot) => slot.semester), [5]);

  const admin = await getAdminData(db);
  assert.equal(admin.activeSemester, 5);
  assert.equal(admin.courses.length, 8, 'data semester lain tidak dihapus');
  assert.equal(admin.schedules.length, 2, 'jadwal semester lain tetap jadi arsip');

  // Semester aktif kosong: publik kosong, bukan jatuh ke semester lain.
  await setActiveSemester(db, { semester: 6 });
  data = await getClassData(db, { today: '2026-12-28' });
  assert.equal(data.activeSemester, 6);
  assert.deepEqual(data.courses, []);
  assert.deepEqual(data.schedules, []);

  for (const invalid of [0, 15, 2.5, 'abc', '', null, undefined]) {
    await assert.rejects(
      () => setActiveSemester(db, { semester: invalid }),
      /Semester aktif/,
      `nilai ${String(invalid)} ditolak`,
    );
  }
  assert.equal(await getActiveSemester(db), 6, 'nilai invalid tidak mengubah setting');

  // Nilai rusak di DB (diutak-atik manual) jatuh ke default, bukan error.
  await db.execute({
    sql: "UPDATE site_meta SET value = 'rusak' WHERE key = 'active_semester'",
    args: [],
  });
  assert.equal(await getActiveSemester(db), DEFAULT_ACTIVE_SEMESTER);
});
