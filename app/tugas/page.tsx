import type { Metadata } from 'next';
import { Archive, ClipboardList, ExternalLink } from 'lucide-react';
import { getDbClient, getPublicTasks } from '@/lib/db';
import { categoryLabel, formatDeadline, getWitaToday, splitTasks } from '@/lib/ui-helpers';
import { ACCENTS, Empty, PublicFooter, PublicHeader, SectionHead } from '@/components/PublicChrome';
import { Reveal } from '@/components/Reveal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tugas SI-A | Sistem Informasi A Untad',
  description: 'Daftar tugas dan deadline kelas Sistem Informasi A Universitas Tadulako, urut deadline terdekat.',
};

export default async function TugasPage() {
  const angkatan = Number(process.env.NEXT_PUBLIC_ANGKATAN || 2025);
  const { dateTimeStr } = getWitaToday(new Date());
  const tasks = await getPublicTasks(getDbClient());
  const { active: activeTasks, archive: archivedTasks } = splitTasks(tasks, dateTimeStr);

  return (
    <div className="overflow-x-clip">
      <PublicHeader angkatan={angkatan} current="tugas" />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <Reveal>
          <SectionHead kicker="Tugas & deadline" title="Yang perlu dikumpulkan" color="bg-blue-200 dark:bg-blue-950" />
        </Reveal>
        <Reveal delay={60}>
          <p className="mt-4 max-w-2xl leading-relaxed text-ink/80">
            Tugas aktif kelas SI-A urut deadline terdekat. Yang sudah lewat deadline
            atau ditutup tetap tersimpan di arsip bawah.
          </p>
        </Reveal>

        {tasks.length === 0 ? (
          <Reveal delay={80}>
            <div className="mt-7">
              <Empty title="Belum ada tugas tercatat" body="Tugas yang ditambahkan admin akan tampil di sini, urut deadline terdekat. Lupa tugas? Cek halaman ini." />
            </div>
          </Reveal>
        ) : (
          <>
            {activeTasks.length === 0 ? (
              <div className="mt-7">
                <Empty title="Tidak ada tugas aktif" body="Semua tugas yang tercatat sudah lewat deadline atau ditutup. Riwayatnya ada di arsip di bawah." />
              </div>
            ) : (
              <ul className="mt-7 space-y-3">
                {activeTasks.map((task, i) => (
                  <Reveal key={task.id} delay={Math.min(i, 4) * 50}>
                    <li className="card-pop flex flex-wrap items-center gap-x-4 gap-y-2 border-2 border-ink bg-card px-5 py-4 shadow-popSm">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center border-2 border-ink ${ACCENTS[i % ACCENTS.length]}`}>
                        <ClipboardList className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-black leading-snug">{task.title}</span>
                        <span className="block text-sm text-ink/70">{task.subject} · {categoryLabel(task.category)}</span>
                        {task.description ? <span className="mt-1 block text-sm text-ink/80">{task.description}</span> : null}
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-black text-rose-700 dark:text-rose-300">{formatDeadline(task.deadline)}</span>
                        <span className="text-xs font-bold uppercase tracking-wide text-ink/55">Aktif</span>
                      </span>
                      {task.submission_url ? (
                        <a href={task.submission_url} target="_blank" rel="noreferrer" className="btn-pop inline-flex min-h-11 items-center border-2 border-ink bg-cyan-300 px-3 py-2 text-sm font-black text-[#04263b] shadow-popSm">
                          Kumpulkan
                        </a>
                      ) : null}
                    </li>
                  </Reveal>
                ))}
              </ul>
            )}
            {archivedTasks.length > 0 ? (
              <details className="mt-6 border-2 border-ink bg-card shadow-popSm">
                <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-5 py-3 font-black">
                  <Archive className="h-4 w-4" /> Arsip tugas ({archivedTasks.length})
                </summary>
                <ul className="divide-y divide-ink/15 border-t-2 border-ink">
                  {archivedTasks.map((task) => (
                    <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4">
                      <span className="min-w-0 flex-1">
                        <span className="block font-black leading-snug">{task.title}</span>
                        <span className="block text-sm text-ink/70">{task.subject} · {categoryLabel(task.category)}</span>
                        {task.description ? <span className="mt-1 block text-sm text-ink/80">{task.description}</span> : null}
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-black">{formatDeadline(task.deadline)}</span>
                        <span className="text-xs font-bold uppercase tracking-wide text-ink/55">
                          {task.status === 'closed' ? 'Ditutup' : 'Lewat deadline'}
                        </span>
                      </span>
                      {task.submission_url ? (
                        <a href={task.submission_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-4">
                          Link kumpul <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        )}
      </main>
      <PublicFooter angkatan={angkatan} />
    </div>
  );
}
