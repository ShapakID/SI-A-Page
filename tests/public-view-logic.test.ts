import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDeadline, formatIndonesianDate, getAcademicYear, getDayOfWeek,
  getSemesterNumber, getWitaToday, splitAnnouncements, splitTasks, statusLabel,
} from '../lib/ui-helpers.ts';
import type { Announcement, Task } from '../lib/types.ts';

test('hari dan tanggal Indonesia', () => {
  assert.equal(getDayOfWeek(new Date(2026, 10, 16)), 1); // Senin
  assert.equal(getDayOfWeek(new Date(2026, 10, 22)), 7); // Minggu
  assert.match(formatIndonesianDate('2026-11-16'), /Senin, 16 November 2026/);
  assert.match(formatDeadline('2026-11-20 23:59'), /23:59 WITA/);
});

test('getWitaToday memakai Asia/Makassar, bukan timezone server', () => {
  // 2026-12-27 16:30 UTC = 2026-12-28 00:30 WITA (Senin)
  assert.deepEqual(getWitaToday(new Date('2026-12-27T16:30:00Z')), {
    dateStr: '2026-12-28', dayOfWeek: 1, dateTimeStr: '2026-12-28 00:30',
  });
});

test('semester dan tahun akademik angkatan 2025', () => {
  assert.equal(getSemesterNumber(new Date(2026, 10, 15), 2025), 3);
  assert.equal(getAcademicYear(new Date(2026, 10, 15)), '2026/2027');
  assert.equal(getSemesterNumber(new Date(2027, 3, 10), 2025), 4);
  assert.equal(getAcademicYear(new Date(2027, 3, 10)), '2026/2027');
});

test('label status perubahan jadwal', () => {
  assert.equal(statusLabel('online'), 'Online');
  assert.equal(statusLabel('room_changed'), 'Pindah ruang');
  assert.equal(statusLabel('time_changed'), 'Ganti jam');
  assert.equal(statusLabel('cancelled'), 'Batal');
});

function task(id: number, deadline: string, status: Task['status'] = 'active'): Task {
  return {
    id, title: `Tugas ${id}`, subject: 'Pemrograman Web', category: 'tugas',
    deadline, status, created_by: 'admin@example.com',
  };
}

test('tugas aktif urut deadline terdekat, yang lewat/ditutup masuk arsip', () => {
  const tasks = [
    task(1, '2026-12-30 23:59'),
    task(2, '2026-12-28 10:00'),
    task(3, '2026-12-27 23:59'),
    task(4, '2027-01-05 23:59', 'closed'),
  ];
  const { active, archive } = splitTasks(tasks, '2026-12-28 00:30');
  assert.deepEqual(active.map((t) => t.id), [2, 1]);
  assert.deepEqual(archive.map((t) => t.id), [4, 3]);
});

function announcement(id: number, pinned = 0): Announcement {
  return { id, title: `Info ${id}`, body: 'Isi', pinned, created_by: 'admin@example.com' };
}

test('pengumuman pin + terbaru di utama, sisanya arsip publik', () => {
  const items = [
    announcement(9, 1), announcement(8), announcement(7), announcement(6),
    announcement(5), announcement(4), announcement(3),
  ];
  const { main, archive } = splitAnnouncements(items);
  assert.deepEqual(main.map((a) => a.id), [9, 8, 7, 6, 5]);
  assert.deepEqual(archive.map((a) => a.id), [4, 3]);
});
