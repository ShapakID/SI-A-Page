import Link from 'next/link';
import {
  CalendarDays, Camera, GraduationCap, MapPin, Sparkles,
} from 'lucide-react';
import { getClassData, getDbClient } from '@/lib/db';
import { mergeSchedulesWithOverrides } from '@/lib/schedule-merger';
import {
  DAY_NAMES, formatIndonesianDate, getAcademicYear, getWitaToday, splitTasks, statusLabel,
} from '@/lib/ui-helpers';
import {
  ACCENTS, Empty, PublicFooter, PublicHeader, SOFT, SectionHead,
} from '@/components/PublicChrome';
import { Reveal } from '@/components/Reveal';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const angkatan = Number(process.env.NEXT_PUBLIC_ANGKATAN || 2025);
  const now = new Date();
  const academicYear = getAcademicYear(now);
  const { dateStr, dayOfWeek, dateTimeStr } = getWitaToday(now);

  // Semester yang tampil mengikuti setting admin, bukan ditebak dari tanggal.
  const data = await getClassData(getDbClient(), { today: dateStr });
  const semester = data.activeSemester;
  const todayOverrides = data.overrides.filter((o) => o.date === dateStr);
  const today = mergeSchedulesWithOverrides(
    data.schedules.filter((s) => s.day_of_week === dayOfWeek),
    todayOverrides,
  );
  const { active: activeTasks } = splitTasks(data.tasks, dateTimeStr);

  return (
    <div className="overflow-x-clip">
      <a href="#jadwal" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-sunny focus:px-3 focus:text-[#1d1b2e] focus:py-2 focus:font-bold">
        Langsung ke jadwal
      </a>

      <PublicHeader angkatan={angkatan} current="home" />

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Profil / hero */}
        <section id="profil" className="relative scroll-mt-28 py-10 sm:py-16">
          <div aria-hidden className="floaty absolute right-2 top-8 hidden h-24 w-24 rounded-full border-2 border-ink bg-sunny md:block" style={{ '--tilt': '6deg' } as React.CSSProperties} />
          <div aria-hidden className="floaty absolute bottom-10 right-40 hidden h-12 w-12 rotate-12 border-2 border-ink bg-berry md:block" style={{ '--tilt': '12deg', animationDelay: '.8s' } as React.CSSProperties} />
          <div aria-hidden className="spin-slow absolute right-56 top-16 hidden text-grape md:block"><Sparkles className="h-10 w-10" /></div>

          <div className="relative grid items-end gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div className="pop-in">
              <p className="inline-flex items-center gap-2 border-2 border-ink bg-card px-3 py-1.5 text-xs font-black uppercase tracking-widest shadow-popSm">
                <GraduationCap className="h-4 w-4 text-grape" /> Fakultas Teknik · Universitas Tadulako
              </p>
              <h1 className="mt-5 font-display text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">
                Sistem<br />
                <span className="bg-sunny px-2 text-[#1d1b2e] box-decoration-clone">Informasi A</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/80 sm:text-lg">
                Rumah digital kelas SI-A angkatan {angkatan}: pusat info harian dan profil
                kelas. Jadwal semester {semester}, pengumuman, tugas, dan galeri — semua di satu tempat,
                tidak lagi ketimbun chat.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
                <span className="border-2 border-ink bg-grape px-3 py-1.5 text-white shadow-popSm">Semester {semester}</span>
                <span className="border-2 border-ink bg-card px-3 py-1.5 shadow-popSm">Tahun akademik {academicYear}</span>
                <span className="border-2 border-ink bg-sky2 px-3 py-1.5 text-white shadow-popSm">{formatIndonesianDate(dateStr)}</span>
              </div>
            </div>

            <aside className="card-pop border-2 border-ink bg-card p-5 shadow-pop" aria-label="Profil dan ringkasan hari ini">
              <div className="flex items-center gap-4 border-b-2 border-dashed border-ink/25 pb-4">
                <span aria-hidden className="grid h-16 w-16 shrink-0 rotate-[-4deg] place-items-center border-2 border-ink bg-grape font-display text-xl font-black text-white shadow-popSm">
                  SI-A
                </span>
                <span>
                  <span className="block font-display text-xl font-black leading-tight">Sistem Informasi A</span>
                  <span className="block text-sm font-semibold text-ink/70">
                    Program Studi Sistem Informasi · Angkatan {angkatan}
                  </span>
                  <span className="mt-1 inline-block border border-ink/40 px-1.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-ink/60">
                    Logo kelas menyusul
                  </span>
                </span>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-ink/60">
                <CalendarDays className="h-4 w-4 text-coral" /> Hari ini di kelas
              </p>
              {today.length === 0 ? (
                <p className="mt-3 font-display text-2xl font-black">
                  {data.schedules.length === 0
                    ? data.courses.length === 0
                      ? `Mata kuliah dan jadwal semester ${semester} belum diisi pengurus.`
                      : `Jadwal semester ${semester} menyusul. Daftar mata kuliahnya sudah ada di bawah.`
                    : 'Tidak ada jadwal kuliah hari ini.'}
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {today.slice(0, 3).map((item, i) => (
                    <li key={item.schedule_id} className={`border-2 border-ink px-3 py-2.5 ${SOFT[i % SOFT.length]}`}>
                      <span className="block text-xs font-black tabular-nums">{item.start_time}–{item.end_time} WITA · {item.room}</span>
                      <span className="block font-bold leading-snug">{item.subject}</span>
                    </li>
                  ))}
                </ul>
              )}
              <dl className="mt-5 grid grid-cols-3 divide-x-2 divide-ink border-t-2 border-ink pt-4 text-center">
                <div><dt className="text-[11px] font-black uppercase tracking-wide text-ink/60">Mata kuliah</dt><dd className="font-display text-2xl font-black">{data.courses.length}</dd></div>
                <div><dt className="text-[11px] font-black uppercase tracking-wide text-ink/60">Tugas aktif</dt><dd className="font-display text-2xl font-black"><Link href="/tugas" className="underline decoration-2 underline-offset-4">{activeTasks.length}</Link></dd></div>
                <div><dt className="text-[11px] font-black uppercase tracking-wide text-ink/60">Total SKS</dt><dd className="font-display text-2xl font-black">{data.courses.reduce((sum, c) => sum + c.credits, 0)}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 text-sm font-black">
                <Link href="/pengumuman" className="btn-pop inline-flex min-h-11 items-center border-2 border-ink bg-pink-200 px-3 py-2 text-[#1d1b2e] shadow-popSm dark:bg-pink-950 dark:text-paper">
                  Pengumuman ({data.announcements.length})
                </Link>
                <Link href="/tugas" className="btn-pop inline-flex min-h-11 items-center border-2 border-ink bg-orange-200 px-3 py-2 text-[#1d1b2e] shadow-popSm dark:bg-orange-950 dark:text-paper">
                  Lihat tugas
                </Link>
              </div>
            </aside>
          </div>
        </section>

        <div aria-hidden className="overflow-hidden border-y-2 border-ink bg-ink py-2 text-white">
          <div className="marquee-track flex w-max gap-8 whitespace-nowrap text-sm font-black uppercase tracking-widest">
            {[0, 1].map((copy) => (
              <span key={copy} className="flex gap-8">
                {['Jadwal', 'Pengumuman', 'Tugas', 'Galeri', 'Profil Kelas', `Semester ${semester}`, 'SI-A Untad'].map((word, i) => (
                  <span key={word} className={['text-sunny', 'text-pink-300', 'text-sky-300', 'text-orange-300'][i % 4]}>{word} ✦</span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* Mata kuliah & jadwal semester aktif */}
        <section className="py-14">
          <Reveal><SectionHead id="jadwal" kicker={`Semester ${semester}`} title="Mata kuliah & jadwal" color="bg-sunny text-[#1d1b2e]" /></Reveal>
          <Reveal delay={60}>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink/80">
{data.courses.length > 0 ? (
                <>
                  Ini {data.courses.length} mata kuliah semester {semester}
                  {' '}({data.courses.reduce((sum, c) => sum + c.credits, 0)} SKS).
                  Hari, jam, ruang, dan dosen tampil begitu pengurus mengisinya — belum ada yang dikarang di sini.
                </>
              ) : (
                <>Mata kuliah semester {semester} belum diisi pengurus kelas. Begitu ditambahkan admin, daftarnya tampil di sini.</>
              )}
            </p>
          </Reveal>

          {data.courses.length === 0 ? (
            <Reveal delay={80}>
              <div className="mt-7">
                <Empty
                  title={`Belum ada mata kuliah semester ${semester}`}
                  body="Pengurus kelas belum mengisi mata kuliah untuk semester aktif ini. Pengumuman dan tugas ada di halaman masing-masing, galeri tetap bisa dilihat di bawah."
                />
              </div>
            </Reveal>
          ) : null}

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.courses.map((course, i) => {
              const slots = data.schedules.filter((slot) => slot.course_code === course.code);
              return (
                <Reveal key={course.code} delay={(i % 3) * 60}>
                  <article className="card-pop flex h-full flex-col border-2 border-ink bg-card shadow-popSm">
                    <div className={`flex items-center justify-between gap-2 border-b-2 border-ink px-4 py-2.5 ${ACCENTS[i % ACCENTS.length]}`}>
                      <span className="text-xs font-black tracking-widest">{course.code}</span>
                      <span className="border border-[#1d1b2e] bg-white px-2 py-0.5 text-xs font-black text-[#1d1b2e]">{course.credits} SKS</span>
                    </div>
                    <div className="flex flex-1 flex-col px-4 py-4">
                      <h3 className="font-display text-xl font-black leading-snug">{course.name}</h3>
                      <p className="mt-2 flex flex-wrap gap-1.5 text-xs font-black">
                        <span className={`border border-ink px-2 py-0.5 ${course.has_practicum ? 'bg-orange-200 dark:bg-orange-950' : 'bg-teal-100 dark:bg-teal-950'}`}>
                          {course.has_practicum ? 'Ada praktikum' : 'Tanpa praktikum'}
                        </span>
                        <span className="border border-ink bg-card px-2 py-0.5">
                          {course.lecturer ? course.lecturer : 'Dosen menyusul'}
                        </span>
                      </p>
                      {slots.length === 0 ? (
                        <p className="mt-auto pt-4 text-sm font-bold text-ink/60">Hari, jam, dan ruang menyusul.</p>
                      ) : (
                        <ul className="mt-auto space-y-1.5 pt-4 text-sm font-bold">
                          {slots.map((slot) => (
                            <li key={slot.id} className="border border-ink/25 bg-paper px-2.5 py-1.5">
                              {DAY_NAMES[slot.day_of_week - 1]} {slot.start_time}–{slot.end_time} · {slot.room}
                              {slot.kind === 'praktikum' ? ' · Praktikum' : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>

          {data.schedules.length > 0 ? (
            <>
              <Reveal>
                <div className="mt-10 border-2 border-ink bg-card shadow-pop">
                  <h3 className="border-b-2 border-ink bg-violet-100 px-5 dark:bg-violet-950 py-3 font-black">
                    Hari ini · {formatIndonesianDate(dateStr)}
                  </h3>
                  {today.length === 0 ? (
                    <p className="px-5 py-6 text-ink/75">Tidak ada mata kuliah terjadwal hari ini.</p>
                  ) : (
                    <ul className="divide-y divide-ink/15">
                      {today.map((item, i) => (
                        <li key={item.schedule_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                          <span className={`border-2 border-ink px-2.5 py-1 text-sm font-black tabular-nums ${ACCENTS[i % ACCENTS.length]}`}>
                            {item.start_time}–{item.end_time}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-black leading-snug">{item.subject}</span>
                            {item.lecturer ? <span className="block text-sm text-ink/70">{item.lecturer}</span> : null}
                            {item.note ? <span className="block text-sm font-semibold text-coral">{item.note}</span> : null}
                          </span>
                          <span className="flex items-center gap-1 text-sm font-bold"><MapPin className="h-4 w-4" />{item.room}</span>
                          {item.is_overridden ? (
                            <span className="border border-ink bg-sunny px-2 py-0.5 text-xs font-black text-[#1d1b2e]">{statusLabel(item.status)}</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Reveal>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {DAY_NAMES.slice(0, 5).map((day, index) => {
                  const dayNumber = index + 1;
                  const items = data.schedules.filter((slot) => slot.day_of_week === dayNumber);
                  const isToday = dayNumber === dayOfWeek;
                  return (
                    <Reveal key={day} delay={index * 60}>
                      <article className={`card-pop h-full border-2 border-ink bg-card shadow-popSm ${isToday ? 'outline outline-4 outline-sunny' : ''}`}>
                        <h3 className={`flex items-center justify-between border-b-2 border-ink px-4 py-2.5 font-black ${ACCENTS[index % ACCENTS.length]}`}>
                          {day}
                          {isToday ? <span className="border border-[#1d1b2e] bg-white px-2 py-0.5 text-[11px] font-black uppercase text-[#1d1b2e]">Hari ini</span> : null}
                        </h3>
                        {items.length === 0 ? (
                          <p className="px-4 py-4 text-sm text-ink/65">Belum ada jadwal.</p>
                        ) : (
                          <ul className="space-y-3 px-4 py-4">
                            {items.map((item) => (
                              <li key={item.id}>
                                <p className="text-xs font-black tabular-nums text-ink/60">
                                  {item.start_time}–{item.end_time} · {item.room}{item.kind === 'praktikum' ? ' · Praktikum' : ''}
                                </p>
                                <p className="font-bold leading-snug">{item.subject}</p>
                                {item.lecturer ? <p className="text-sm text-ink/70">{item.lecturer}</p> : null}
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </>
          ) : null}

          {data.overrides.length > 0 ? (
            <Reveal>
              <div className="mt-8 border-2 border-ink bg-card shadow-pop">
                <h3 className="border-b-2 border-ink bg-pink-100 px-5 py-3 font-black dark:bg-pink-950">
                  Perubahan jadwal terdekat
                </h3>
                <ul className="divide-y divide-ink/15">
                  {data.overrides.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                      <span className="border-2 border-ink bg-sunny px-2.5 py-1 text-sm font-black text-[#1d1b2e]">
                        {statusLabel(item.status)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-black leading-snug">{item.subject}</span>
                        <span className="block text-sm text-ink/70">
                          {formatIndonesianDate(item.date)} · {item.start_time}–{item.end_time} WITA · {item.room}
                        </span>
                        {item.note ? <span className="block text-sm font-semibold">{item.note}</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ) : null}
        </section>

        {/* Galeri */}
        <section className="py-8 pb-16">
          <Reveal><SectionHead id="galeri" kicker="Galeri" title="Momen kegiatan kelas" color="bg-yellow-200 dark:bg-yellow-950" /></Reveal>
          {data.gallery.length === 0 ? (
            <Reveal delay={80}>
              <div className="mt-7 border-2 border-dashed border-ink/40 bg-card/70 px-5 py-10 text-center">
                <Camera className="wiggle mx-auto h-10 w-10 text-berry" aria-hidden />
                <p className="mt-3 font-bold">Galeri masih kosong</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-ink/70">Foto kegiatan kelas yang diatur public akan tampil di sini setelah diupload admin.</p>
              </div>
            </Reveal>
          ) : (
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.gallery.map((item, i) => (
                <Reveal key={item.id} delay={(i % 3) * 60}>
                  <figure className={`card-pop border-2 border-ink bg-card p-3 shadow-popSm ${i % 2 ? 'rotate-1' : '-rotate-1'}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.has_image ? `/api/gallery/${item.id}` : item.image_url} alt={item.caption || item.title} loading="lazy"
                      className="aspect-[4/3] w-full border border-ink/20 object-cover" />
                    <figcaption className="px-1 pb-1 pt-3">
                      <span className="block font-black leading-snug">{item.title}</span>
                      {item.caption ? <span className="mt-0.5 block text-sm text-ink/70">{item.caption}</span> : null}
                      {item.event_date ? <span className="mt-1 block text-xs font-bold uppercase tracking-wide text-ink/55">{formatIndonesianDate(item.event_date)}</span> : null}
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </main>

      <PublicFooter angkatan={angkatan} />
    </div>
  );
}
