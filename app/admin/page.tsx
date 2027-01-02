import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { ArrowLeft, LogOut, Trash2 } from 'lucide-react';
import { authOptions } from '@/auth';
import {
  addAnnouncement, addCourse, addSchedule, addScheduleOverride, addTask,
  removeRow, setCourseLecturer, toggleGalleryVisibility, updateActiveSemester,
} from '@/app/actions/admin-actions';
import { GalleryUploadForm } from '@/components/GalleryUploadForm';
import { LOGO_SI_A25 } from '@/lib/logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { isEmailWhitelisted } from '@/lib/auth-guard';
import { MAX_SEMESTER, MIN_SEMESTER, getAdminData, getDbClient } from '@/lib/db';
import { DAY_NAMES, formatDeadline } from '@/lib/ui-helpers';

export const dynamic = 'force-dynamic';

const inputCls = 'mt-1 min-h-11 w-full border-2 border-ink bg-card px-3 py-2 font-semibold';
const labelCls = 'block text-sm font-bold';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className={labelCls}>{label}{children}</label>;
}

function Submit({ children, color = 'bg-cyan-300' }: { children: string; color?: string }) {
  return (
    <button className={`btn-pop min-h-11 border-2 border-ink px-4 py-2.5 font-black text-[#04263b] shadow-popSm ${color}`}>
      {children}
    </button>
  );
}

function DeleteForm({ entity, id, section, label }: { entity: string; id: number; section: string; label: string }) {
  return (
    <form action={removeRow}>
      <input type="hidden" name="entity" value={entity} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="section" value={section} />
      <button aria-label={`Hapus ${label}`} title={`Hapus ${label}`}
        className="grid h-11 w-11 shrink-0 place-items-center border-2 border-ink bg-card text-rose-600 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950">
        <Trash2 className="h-4 w-4" />
      </button>
    </form>
  );
}

function Section({ id, title, color, children }: {
  id: string; title: string; color: string; children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-2 border-ink bg-card shadow-pop">
      <h2 className={`border-b-2 border-ink px-5 py-3 font-display text-xl font-black ${color}`}>{title}</h2>
      <div className="space-y-6 px-5 py-5">{children}</div>
    </section>
  );
}

function RowList({ children, empty }: { children: React.ReactNode; empty: string }) {
  const has = Array.isArray(children) ? children.length > 0 : Boolean(children);
  if (!has) return <p className="border border-dashed border-ink/35 px-4 py-3 text-sm text-ink/65">{empty}</p>;
  return <ul className="divide-y divide-ink/12 border border-ink/20">{children}</ul>;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const session = await getServerSession(authOptions).catch(() => null);
  if (!session?.user?.email || !isEmailWhitelisted(session.user.email)) redirect('/admin/login');

  const data = await getAdminData(getDbClient());
  const semester = data.activeSemester;
  const activeCourses = data.courses.filter((c) => c.semester === semester);
  const otherSchedules = data.schedules.filter((slot) => slot.semester !== semester);
  const sections = [
    ['Semester aktif', '#semester-aktif'], ['Jadwal', '#jadwal'],
    ['Pengumuman', '#pengumuman'], ['Tugas', '#tugas'], ['Galeri', '#galeri'],
  ] as const;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 font-black">
            <ArrowLeft className="h-4 w-4" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO_SI_A25} alt="Logo kelas SI-A25" width={36} height={38} className="h-9 w-auto" />
            SI-A
          </Link>
          <ThemeToggle />
          <span className="hidden max-w-56 truncate text-sm font-semibold text-ink/70 sm:block">{session.user.email}</span>
          <Link href="/api/auth/signout" className="btn-pop inline-flex min-h-11 items-center gap-1.5 border-2 border-ink bg-card px-3 py-2 text-sm font-black shadow-popSm">
            <LogOut className="h-4 w-4" /> Keluar
          </Link>
        </div>
        <nav aria-label="Bagian admin" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {sections.map(([label, href]) => (
            <a key={href} href={href} className="shrink-0 border border-ink/30 bg-card px-2.5 py-1.5 text-xs font-bold">{label}</a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="font-display text-4xl font-black">Panel admin SI-A</h1>
          <p className="mt-2 max-w-2xl text-ink/75">
            Tambah dan hapus data kelas di sini. Perubahan langsung tampil di halaman publik.
            Untuk mengubah data, hapus lalu tambahkan lagi.
          </p>
        </div>

        {params.ok ? <p role="status" className="border-2 border-ink bg-teal-100 px-4 py-3 font-bold text-[#04263b] shadow-popSm">{params.ok}</p> : null}
        {params.error ? <p role="alert" className="border-2 border-ink bg-rose-100 px-4 py-3 font-bold text-[#04263b] shadow-popSm">{params.error}</p> : null}

        <Section id="semester-aktif" title="Semester aktif" color="bg-cyan-200 dark:bg-cyan-950">
          <div className="flex flex-wrap items-start gap-4">
            <p className="grid h-20 w-20 shrink-0 rotate-[-3deg] place-items-center border-2 border-ink bg-gradient-to-br from-[#041e42] to-[#0b6e8c] text-center font-display text-white shadow-popSm">
              <span>
                <span className="block text-[10px] font-black uppercase tracking-widest">Semester</span>
                <span className="block text-3xl font-black leading-none">{semester}</span>
              </span>
            </p>
            <div className="min-w-0 flex-1">
              <p className="font-bold">Website sekarang menampilkan semester {semester}.</p>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/70">
                Pilihan ini menentukan mata kuliah dan jadwal yang tampil di halaman publik,
                sekaligus daftar yang kamu kelola di section jadwal di bawah. Data semester
                lain tidak dihapus, hanya tidak ditampilkan. Ganti di sini begitu kelas
                resmi masuk semester berikutnya.
              </p>
              <form action={updateActiveSemester} className="mt-4 flex flex-wrap items-end gap-3">
                <Field label="Tampilkan semester">
                  <select name="semester" defaultValue={semester} className={`${inputCls} w-44`}>
                    {Array.from({ length: MAX_SEMESTER - MIN_SEMESTER + 1 }, (_, i) => MIN_SEMESTER + i).map((n) => (
                      <option key={n} value={n}>Semester {n}{n === semester ? ' (aktif)' : ''}</option>
                    ))}
                  </select>
                </Field>
                <Submit color="bg-cyan-200">Simpan semester aktif</Submit>
              </form>
            </div>
          </div>
        </Section>

        <Section id="jadwal" title={`Mata kuliah & jadwal semester ${semester}`} color="bg-sky-200 dark:bg-sky-950">
          <div>
            <h3 className="font-black">Mata kuliah semester {semester}</h3>
            <p className="mt-1 text-sm text-ink/70">
              {activeCourses.length > 0
                ? `${activeCourses.length} mata kuliah semester ${semester} terdaftar (${activeCourses.reduce((sum, c) => sum + c.credits, 0)} SKS). Isi dosen dan slot jadwalnya begitu resmi diumumkan.`
                : `Belum ada mata kuliah semester ${semester}. Tambahkan lewat form di bawah; kolom semesternya sudah terisi ${semester}.`}
            </p>
            <div className="mt-4">
              <RowList empty={`Belum ada mata kuliah semester ${semester}.`}>
                {activeCourses.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{c.name}</span>
                      <span className="block text-sm text-ink/65">
                        {c.code} · {c.credits} SKS · {c.has_practicum ? 'Ada praktikum' : 'Tanpa praktikum'}
                        {c.lecturer ? ` · ${c.lecturer}` : ' · Dosen menyusul'}
                      </span>
                    </span>
                    <DeleteForm entity="courses" id={c.id} section="jadwal" label={c.name} />
                  </li>
                ))}
              </RowList>
            </div>
            <form action={setCourseLecturer} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Mata kuliah">
                <select name="course_code" required className={inputCls}>
                  <option value="">Pilih mata kuliah</option>
                  {activeCourses.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Nama dosen"><input name="lecturer" maxLength={160} className={inputCls} placeholder="Kosongkan untuk mengosongkan" /></Field>
              <Submit color="bg-cyan-200">Simpan dosen</Submit>
            </form>
            <details open={activeCourses.length === 0} className="mt-4 border border-ink/25 px-4 py-3">
              <summary className="cursor-pointer font-bold">Tambah mata kuliah semester {semester}</summary>
              <form action={addCourse} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Kode"><input name="code" required maxLength={20} className={inputCls} /></Field>
                <Field label="Nama mata kuliah"><input name="name" required maxLength={160} className={inputCls} /></Field>
                <Field label="SKS"><input name="credits" type="number" min={1} max={10} required className={inputCls} /></Field>
                <Field label="Semester"><input name="semester" type="number" min={1} max={14} defaultValue={semester} required className={inputCls} /></Field>
                <Field label="Dosen (opsional)"><input name="lecturer" maxLength={160} className={inputCls} /></Field>
                <label className="flex min-h-11 items-center gap-2 self-end font-bold">
                  <input name="has_practicum" type="checkbox" className="h-5 w-5 accent-[#0891b2]" /> Ada praktikum
                </label>
                <div><Submit>Tambah mata kuliah</Submit></div>
              </form>
            </details>
          </div>

          <div className="border-t-2 border-dashed border-ink/25 pt-5">
            <h3 className="font-black">Slot jadwal</h3>
            <p className="mt-1 text-sm text-ink/70">Satu slot untuk teori, satu slot lagi untuk praktikum bila harinya berbeda.</p>
            <form action={addSchedule} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Mata kuliah">
                <select name="course_code" required className={inputCls}>
                  <option value="">Pilih mata kuliah</option>
                  {activeCourses.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Jenis sesi">
                <select name="kind" className={inputCls} defaultValue="teori">
                  <option value="teori">Teori</option><option value="praktikum">Praktikum</option>
                </select>
              </Field>
              <Field label="Ruang"><input name="room" required maxLength={80} className={inputCls} /></Field>
              <Field label="Hari">
                <select name="day_of_week" className={inputCls} defaultValue="1">
                  {DAY_NAMES.map((day, i) => <option key={day} value={i + 1}>{day}</option>)}
                </select>
              </Field>
              <Field label="Jam mulai"><input name="start_time" type="time" required className={inputCls} /></Field>
              <Field label="Jam selesai"><input name="end_time" type="time" required className={inputCls} /></Field>
              <Field label="Dosen sesi (opsional)"><input name="lecturer" maxLength={160} className={inputCls} /></Field>
              <div className="flex items-end"><Submit>Tambah slot jadwal</Submit></div>
            </form>
            <div className="mt-4">
              <RowList empty="Belum ada slot jadwal semester ini.">
                {data.schedules.filter((slot) => slot.semester === semester).map((slot) => (
                  <li key={slot.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{slot.subject}{slot.kind === 'praktikum' ? ' · Praktikum' : ''}</span>
                      <span className="block text-sm text-ink/65">
                        {DAY_NAMES[slot.day_of_week - 1]} {slot.start_time}–{slot.end_time} · {slot.room}
                        {slot.lecturer ? ` · ${slot.lecturer}` : ''}
                      </span>
                    </span>
                    <DeleteForm entity="schedules" id={slot.id} section="jadwal" label={slot.subject} />
                  </li>
                ))}
              </RowList>
            </div>
          </div>

          <div className="border-t-2 border-dashed border-ink/25 pt-5">
            <h3 className="font-black">Perubahan jadwal pada tanggal tertentu</h3>
            <p className="mt-1 text-sm text-ink/70">Untuk kelas online, pindah ruang, ganti jam, atau batal pada satu tanggal.</p>
            <form action={addScheduleOverride} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Slot jadwal">
                <select name="schedule_id" required className={inputCls}>
                  <option value="">Pilih slot</option>
                  {data.schedules.filter((slot) => slot.semester === semester).map((slot) => (
                    <option key={slot.id} value={slot.id}>{slot.subject} — {DAY_NAMES[slot.day_of_week - 1]} {slot.start_time}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tanggal"><input name="date" type="date" required className={inputCls} /></Field>
              <Field label="Status">
                <select name="status" className={inputCls} defaultValue="online">
                  <option value="online">Online</option>
                  <option value="room_changed">Pindah ruang</option>
                  <option value="time_changed">Ganti jam</option>
                  <option value="cancelled">Batal</option>
                  <option value="normal">Sesuai jadwal</option>
                </select>
              </Field>
              <Field label="Jam mulai (kosongkan = tetap)"><input name="start_time" type="time" className={inputCls} /></Field>
              <Field label="Jam selesai (kosongkan = tetap)"><input name="end_time" type="time" className={inputCls} /></Field>
              <Field label="Ruang / tautan kelas"><input name="room" maxLength={80} className={inputCls} placeholder="Kosongkan bila tetap" /></Field>
              <Field label="Catatan"><input name="note" maxLength={500} className={inputCls} /></Field>
              <div className="flex items-end"><Submit color="bg-cyan-200">Simpan perubahan</Submit></div>
            </form>
            <div className="mt-4">
              <RowList empty="Belum ada perubahan jadwal.">
                {data.overrides.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{o.subject} · {o.date}</span>
                      <span className="block text-sm text-ink/65">{o.status} · {o.start_time}–{o.end_time} · {o.room}{o.note ? ` · ${o.note}` : ''}</span>
                    </span>
                    <DeleteForm entity="schedule_overrides" id={o.id} section="jadwal" label={`perubahan ${o.subject}`} />
                  </li>
                ))}
              </RowList>
            </div>
          </div>

          {otherSchedules.length > 0 ? (
            <details className="border border-ink/25 px-4 py-3">
              <summary className="cursor-pointer font-bold">
                Arsip jadwal semester lain ({otherSchedules.length} slot, tidak ditampilkan di publik)
              </summary>
              <ul className="mt-3 divide-y divide-ink/12">
                {otherSchedules.map((slot) => (
                  <li key={slot.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="font-bold">{slot.subject}</span>
                      <span className="block text-ink/65">Semester {slot.semester} · {DAY_NAMES[slot.day_of_week - 1]} {slot.start_time}–{slot.end_time} · {slot.room}</span>
                    </span>
                    <DeleteForm entity="schedules" id={slot.id} section="jadwal" label={slot.subject} />
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </Section>

        <Section id="pengumuman" title="Pengumuman" color="bg-teal-200 dark:bg-teal-950">
          <form action={addAnnouncement} className="grid gap-3">
            <Field label="Judul"><input name="title" required maxLength={180} className={inputCls} /></Field>
            <Field label="Isi pengumuman"><textarea name="body" required maxLength={3000} rows={4} className={inputCls} /></Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Tautan (opsional)"><input name="link_url" type="url" placeholder="https://…" className={inputCls} /></Field>
              <label className="flex min-h-11 items-center gap-2 font-bold">
                <input name="pinned" type="checkbox" className="h-5 w-5 accent-[#0891b2]" /> Sematkan di atas
              </label>
            </div>
            <div><Submit color="bg-teal-200">Tambah pengumuman</Submit></div>
          </form>
          <RowList empty="Belum ada pengumuman.">
            {data.announcements.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{a.pinned ? 'Disematkan · ' : ''}{a.title}</span>
                  <span className="block truncate text-sm text-ink/65">{a.body}</span>
                </span>
                <DeleteForm entity="announcements" id={a.id} section="pengumuman" label={a.title} />
              </li>
            ))}
          </RowList>
        </Section>

        <Section id="tugas" title="Tugas" color="bg-blue-200 dark:bg-blue-950">
          <form action={addTask} className="grid gap-3 sm:grid-cols-2">
            <Field label="Judul tugas"><input name="title" required maxLength={180} className={inputCls} /></Field>
            <Field label="Mata kuliah">
              <input name="subject" required maxLength={160} list="daftar-mata-kuliah" className={inputCls} />
              <datalist id="daftar-mata-kuliah">
                {activeCourses.map((c) => <option key={c.code} value={c.name} />)}
              </datalist>
            </Field>
            <Field label="Kategori">
              <select name="category" className={inputCls} defaultValue="tugas">
                <option value="tugas">Tugas</option><option value="project">Project</option><option value="uts_uas">UTS / UAS</option>
              </select>
            </Field>
            <Field label="Deadline (WITA)"><input name="deadline" type="datetime-local" required className={inputCls} /></Field>
            <Field label="Tautan pengumpulan (opsional)"><input name="submission_url" type="url" placeholder="https://…" className={inputCls} /></Field>
            <Field label="Status">
              <select name="status" className={inputCls} defaultValue="active">
                <option value="active">Aktif</option><option value="closed">Ditutup</option>
              </select>
            </Field>
            <div className="sm:col-span-2"><Field label="Deskripsi (opsional)"><textarea name="description" maxLength={2000} rows={3} className={inputCls} /></Field></div>
            <div><Submit color="bg-blue-200">Tambah tugas</Submit></div>
          </form>
          <RowList empty="Belum ada tugas.">
            {data.tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{t.title}</span>
                  <span className="block text-sm text-ink/65">{t.subject} · {formatDeadline(t.deadline)} · {t.status}</span>
                </span>
                <DeleteForm entity="tasks" id={t.id} section="tugas" label={t.title} />
              </li>
            ))}
          </RowList>
        </Section>

        <Section id="galeri" title="Galeri" color="bg-sky-200 dark:bg-sky-950">
          <p className="text-sm text-ink/70">
            Upload foto langsung dari HP/laptop. Foto dikompres otomatis sebelum disimpan.
            Foto private hanya bisa dilihat admin yang login; foto public tampil di halaman utama.
          </p>
          <GalleryUploadForm />
          <RowList empty="Belum ada foto galeri.">
            {data.gallery.map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.has_image ? `/api/gallery/${g.id}` : g.image_url}
                  alt=""
                  className="h-12 w-16 shrink-0 border border-ink/25 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{g.title}</span>
                  <span className="block text-sm text-ink/65">
                    {g.visibility === 'private' ? 'Private — hanya admin' : 'Public'}
                    {g.event_date ? ` · ${g.event_date}` : ''}
                  </span>
                </span>
                <form action={toggleGalleryVisibility}>
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="visibility" value={g.visibility === 'private' ? 'public' : 'private'} />
                  <button className="btn-pop min-h-11 shrink-0 border-2 border-ink bg-card px-3 py-2 text-sm font-black shadow-popSm">
                    Jadikan {g.visibility === 'private' ? 'public' : 'private'}
                  </button>
                </form>
                <DeleteForm entity="gallery_items" id={g.id} section="galeri" label={g.title} />
              </li>
            ))}
          </RowList>
        </Section>
      </main>
    </div>
  );
}
