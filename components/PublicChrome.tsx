import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { GraduationCap } from 'lucide-react';
import { authOptions } from '@/auth';
import { isEmailWhitelisted } from '@/lib/auth-guard';
import { ThemeToggle } from '@/components/ThemeToggle';

export const ACCENTS = [
  'bg-grape text-white', 'bg-coral text-white', 'bg-sunny text-[#1d1b2e]',
  'bg-sky2 text-white', 'bg-tangerine text-white', 'bg-teal2 text-white', 'bg-berry text-white',
];
export const SOFT = [
  'bg-violet-100 dark:bg-violet-950', 'bg-rose-100 dark:bg-rose-950',
  'bg-yellow-100 dark:bg-yellow-950', 'bg-sky-100 dark:bg-sky-950',
  'bg-orange-100 dark:bg-orange-950', 'bg-teal-100 dark:bg-teal-950',
  'bg-pink-100 dark:bg-pink-950',
];

export function SectionHead({ id, kicker, title, color }: {
  id?: string; kicker: string; title: string; color: string;
}) {
  return (
    <div id={id} className="scroll-mt-28">
      <p className={`inline-block border-2 border-ink px-3 py-1 text-xs font-black uppercase tracking-widest shadow-popSm ${color}`}>
        {kicker}
      </p>
      <h2 className="mt-4 font-display text-3xl font-black leading-tight sm:text-4xl">{title}</h2>
    </div>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="border-2 border-dashed border-ink/40 bg-card/70 px-5 py-8 text-center">
      <p className="font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink/70">{body}</p>
    </div>
  );
}

const NAV = [
  ['Profil', '/#profil', 'home'],
  ['Jadwal', '/#jadwal', 'home'],
  ['Pengumuman', '/pengumuman', 'pengumuman'],
  ['Tugas', '/tugas', 'tugas'],
  ['Galeri', '/#galeri', 'home'],
] as const;

export async function PublicHeader({ angkatan, current }: {
  angkatan: number;
  current: 'home' | 'tugas' | 'pengumuman';
}) {
  const session = await getServerSession(authOptions).catch(() => null);
  const isAdmin = Boolean(session?.user?.email && isEmailWhitelisted(session.user.email));

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SI-A beranda">
          <span className="grid h-10 w-10 rotate-[-4deg] place-items-center border-2 border-ink bg-grape font-display text-lg font-black text-white shadow-popSm">A</span>
          <span className="leading-none">
            <span className="block text-lg font-black tracking-tight">SI-A</span>
            <span className="block text-[11px] font-bold uppercase tracking-widest text-ink/60">Untad · {angkatan}</span>
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {NAV.map(([label, href, key]) => (
            <Link
              key={href}
              href={href}
              aria-current={key === current && key !== 'home' ? 'page' : undefined}
              className={`px-2.5 py-2 text-sm font-bold hover:bg-sunny ${key === current && key !== 'home' ? 'bg-sunny text-[#1d1b2e]' : ''}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isAdmin ? (
            <Link href="/admin" className="btn-pop inline-flex min-h-11 items-center border-2 border-ink bg-ink px-3.5 py-2 text-sm font-bold text-paper shadow-popSm">
              Halo Admin!
            </Link>
          ) : (
            <Link href="/admin/login" className="btn-pop inline-flex min-h-11 items-center border-2 border-ink bg-ink px-3.5 py-2 text-sm font-bold text-paper shadow-popSm">
              Login
            </Link>
          )}
        </div>
      </div>
      <nav aria-label="Navigasi bagian" className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
        {NAV.map(([label, href, key]) => (
          <Link
            key={href}
            href={href}
            aria-current={key === current && key !== 'home' ? 'page' : undefined}
            className={`shrink-0 border border-ink/30 px-2.5 py-1.5 text-xs font-bold ${key === current && key !== 'home' ? 'bg-sunny text-[#1d1b2e]' : 'bg-card'}`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function PublicFooter({ angkatan }: { angkatan: number }) {
  return (
    <footer className="border-t-2 border-ink bg-[#17142b] text-white">
      <div className="stripes h-3" aria-hidden />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-7 sm:px-6">
        <p className="flex items-center gap-2 font-black">
          <GraduationCap className="h-5 w-5 text-sunny" /> SI-A · Sistem Informasi A Untad · Angkatan {angkatan}
        </p>
        <p className="text-sm text-white/75">
          Profil, jadwal, pengumuman, tugas, dan galeri kelas dalam satu tempat.
        </p>
      </div>
    </footer>
  );
}
