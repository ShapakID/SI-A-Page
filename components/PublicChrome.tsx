import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { isEmailWhitelisted } from '@/lib/auth-guard';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LOGO_SI_A25 } from '@/lib/logo';

// Gradasi keluarga logo: navy perisai -> teal -> cyan -> biru es.
// Pasangan latar+teks selalu eksplisit supaya terbaca di kedua mode.
export const ACCENTS = [
  'bg-gradient-to-r from-[#041e42] to-[#0b6e8c] text-white',
  'bg-gradient-to-r from-[#075985] to-[#0891b2] text-white',
  'bg-gradient-to-r from-[#67e8f9] to-[#a5f3fc] text-[#04263b]',
  'bg-gradient-to-r from-[#0f766e] to-[#0d9488] text-white',
  'bg-gradient-to-r from-[#155e75] to-[#0e7490] text-white',
  'bg-gradient-to-r from-[#1e40af] to-[#0284c7] text-white',
  'bg-gradient-to-r from-[#083344] to-[#0f766e] text-white',
];
export const SOFT = [
  'bg-cyan-100 text-[#04263b] dark:bg-cyan-950 dark:text-cyan-50',
  'bg-sky-100 text-[#04263b] dark:bg-sky-950 dark:text-sky-50',
  'bg-teal-100 text-[#04263b] dark:bg-teal-950 dark:text-teal-50',
  'bg-blue-100 text-[#04263b] dark:bg-blue-950 dark:text-blue-50',
  'bg-cyan-50 text-[#04263b] dark:bg-[#07304f] dark:text-cyan-50',
  'bg-sky-50 text-[#04263b] dark:bg-[#062b4a] dark:text-sky-50',
  'bg-teal-50 text-[#04263b] dark:bg-[#05333a] dark:text-teal-50',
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SI_A25} alt="Logo kelas SI-A25" width={44} height={46} className="h-11 w-auto shrink-0 drop-shadow-[2px_2px_0_rgb(var(--ink))]" />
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
              className={`px-2.5 py-2 text-sm font-bold hover:bg-cyan-200 hover:text-[#04263b] ${key === current && key !== 'home' ? 'bg-cyan-300 text-[#04263b]' : ''}`}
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
            className={`shrink-0 border border-ink/30 px-2.5 py-1.5 text-xs font-bold ${key === current && key !== 'home' ? 'bg-cyan-300 text-[#04263b]' : 'bg-card'}`}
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
    <footer className="border-t-2 border-ink bg-gradient-to-r from-[#041e42] to-[#064e6b] text-white">
      <div className="stripes h-3" aria-hidden />
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-medium text-white/75">Powered by</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_SI_A25}
            alt="Logo SI-A 2025"
            width={32}
            height={34}
            className="h-8 w-auto shrink-0 object-contain"
          />
          <span className="font-display text-sm font-black tracking-wide text-white sm:text-base">
            Pengurus Kelas SI-A {angkatan}
          </span>
        </div>

        <div className="flex flex-col items-start gap-2">
          <span className="text-sm text-white/75">Ikuti kami</span>
          <a
  href="https://www.instagram.com/inforsysta25_?gwpx=YThsNTFqNHk3bzA5"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Instagram @inforsysta25_"
  className="inline-flex h-10 w-10 items-center justify-center border-2 border-white/30 bg-white/10 text-white transition hover:border-cyan-300 hover:bg-cyan-300 hover:text-[#04263b]"
>
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
  </svg>
</a>
        </div>
      </div>
    </footer>
  );
}