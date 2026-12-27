import type { Announcement, DayOfWeek, ScheduleStatus, Task, TaskCategory } from './types.ts';

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;

export function getDayOfWeek(date: Date): DayOfWeek {
  const day = date.getDay();
  return day === 0 ? 7 : (day as DayOfWeek);
}

/** Tanggal & jam hari ini menurut Asia/Makassar (WITA), apa pun timezone server. */
export function getWitaToday(now = new Date()): { dateStr: string; dayOfWeek: DayOfWeek; dateTimeStr: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdayMap: Record<string, DayOfWeek> = {
    Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7,
  };
  const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
  return {
    dateStr,
    dayOfWeek: weekdayMap[get('weekday')] ?? 1,
    dateTimeStr: `${dateStr} ${get('hour')}:${get('minute')}`,
  };
}

export function formatIndonesianDate(dateStr: string): string {
  const date = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
}

export function formatDeadline(deadline: string): string {
  const [datePart, timePart] = deadline.replace('T', ' ').split(' ');
  const date = formatIndonesianDate(datePart);
  return timePart ? `${date} · ${timePart.slice(0, 5)} WITA` : date;
}

/** Tahun akademik: Sep–Jan ganjil, Feb–Agu genap. Januari ikut tahun akademik sebelumnya. */
export function getAcademicYear(date: Date): string {
  const month = date.getMonth();
  const year = date.getFullYear();
  if (month >= 8) return `${year}/${year + 1}`;
  return `${year - 1}/${year}`;
}

export function getSemesterNumber(date: Date, angkatan: number): number {
  const month = date.getMonth();
  const academicStart = month >= 8 ? date.getFullYear() : date.getFullYear() - 1;
  const isOdd = month >= 8 || month === 0;
  return Math.max(1, (academicStart - angkatan) * 2 + (isOdd ? 1 : 2));
}

export function statusLabel(status: ScheduleStatus): string {
  return {
    normal: 'Sesuai jadwal', online: 'Online', room_changed: 'Pindah ruang',
    time_changed: 'Ganti jam', cancelled: 'Batal', rescheduled: 'Digeser',
  }[status];
}

export function categoryLabel(category: TaskCategory): string {
  return { tugas: 'Tugas', project: 'Project', uts_uas: 'UTS / UAS' }[category];
}




/**
 * Tugas aktif (belum lewat deadline WITA, status active) urut deadline terdekat.
 * Yang sudah lewat atau ditutup masuk arsip publik, terbaru dulu.
 * Deadline tersimpan sebagai "YYYY-MM-DD HH:mm" waktu dinding WITA.
 */
export function splitTasks(tasks: Task[], nowWita: string): { active: Task[]; archive: Task[] } {
  const active = tasks
    .filter((t) => t.status === 'active' && t.deadline >= nowWita)
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.id - b.id);
  const archive = tasks
    .filter((t) => !(t.status === 'active' && t.deadline >= nowWita))
    .sort((a, b) => b.deadline.localeCompare(a.deadline) || b.id - a.id);
  return { active, archive };
}

/** Pengumuman pin + 4 non-pin terbaru tampil utama; sisanya arsip publik. */
export function splitAnnouncements(items: Announcement[]): { main: Announcement[]; archive: Announcement[] } {
  const main: Announcement[] = [];
  const archive: Announcement[] = [];
  let nonPinnedShown = 0;
  for (const item of items) {
    if (item.pinned || nonPinnedShown < 4) {
      main.push(item);
      if (!item.pinned) nonPinnedShown += 1;
    } else {
      archive.push(item);
    }
  }
  return { main, archive };
}
