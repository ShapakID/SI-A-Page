import type { Metadata } from 'next';
import { Archive, ExternalLink, Megaphone } from 'lucide-react';
import { getDbClient, getPublicAnnouncements } from '@/lib/db';
import { formatIndonesianDate, splitAnnouncements } from '@/lib/ui-helpers';
import { Empty, PublicFooter, PublicHeader, SOFT, SectionHead } from '@/components/PublicChrome';
import { Reveal } from '@/components/Reveal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pengumuman SI-A | Sistem Informasi A Untad',
  description: 'Pengumuman terbaru dan arsip pengumuman kelas Sistem Informasi A Universitas Tadulako.',
};

export default async function PengumumanPage() {
  const angkatan = Number(process.env.NEXT_PUBLIC_ANGKATAN || 2025);
  const announcements = await getPublicAnnouncements(getDbClient());
  const { main: mainAnnouncements, archive: archivedAnnouncements } = splitAnnouncements(announcements);

  return (
    <div className="overflow-x-clip">
      <PublicHeader angkatan={angkatan} current="pengumuman" />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <Reveal>
          <SectionHead kicker="Pengumuman" title="Info terbaru buat kelas" color="bg-pink-200 dark:bg-pink-950" />
        </Reveal>
        <Reveal delay={60}>
          <p className="mt-4 max-w-2xl leading-relaxed text-ink/80">
            Pengumuman pengurus kelas SI-A tersimpan di sini, tidak ketimbun chat.
            Yang lama tetap bisa dibaca di arsip bawah.
          </p>
        </Reveal>

        {announcements.length === 0 ? (
          <Reveal delay={80}>
            <div className="mt-7">
              <Empty title="Belum ada pengumuman" body="Pengumuman dari pengurus kelas akan muncul di sini dan tetap tersimpan sebagai arsip, tidak ketimbun chat." />
            </div>
          </Reveal>
        ) : (
          <>
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {mainAnnouncements.map((item, i) => (
                <Reveal key={item.id} delay={(i % 2) * 70}>
                  <article className={`card-pop h-full border-2 border-ink p-5 shadow-popSm ${SOFT[i % SOFT.length]}`}>
                    <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-ink/60">
                      <Megaphone className="h-4 w-4" />
                      {item.pinned ? 'Disematkan · ' : ''}{item.created_at ? formatIndonesianDate(item.created_at) : ''}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-black leading-snug">{item.title}</h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/85">{item.body}</p>
                    {item.link_url ? (
                      <a href={item.link_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-bold underline decoration-2 underline-offset-4">
                        Buka tautan <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : null}
                  </article>
                </Reveal>
              ))}
            </div>
            {archivedAnnouncements.length > 0 ? (
              <details className="mt-6 border-2 border-ink bg-card shadow-popSm">
                <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-5 py-3 font-black">
                  <Archive className="h-4 w-4" /> Arsip pengumuman ({archivedAnnouncements.length})
                </summary>
                <ul className="divide-y divide-ink/15 border-t-2 border-ink">
                  {archivedAnnouncements.map((item) => (
                    <li key={item.id} className="px-5 py-4">
                      <p className="text-xs font-black uppercase tracking-widest text-ink/60">
                        {item.created_at ? formatIndonesianDate(item.created_at) : ''}
                      </p>
                      <p className="mt-1 font-black leading-snug">{item.title}</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">{item.body}</p>
                      {item.link_url ? (
                        <a href={item.link_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-4">
                          Buka tautan <ExternalLink className="h-4 w-4" />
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
