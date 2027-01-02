'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LOGO_SI_A25 } from '@/lib/logo';

export function LoginForm() {
  const error = useSearchParams().get('error');
  const [loading, setLoading] = useState(false);
  const message = error === 'AccessDenied'
    ? 'Email Google ini tidak ada di daftar admin kelas.'
    : error
      ? 'Login belum berhasil. Coba lagi dengan email admin.'
      : null;

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 font-black">
            <ArrowLeft className="h-4 w-4" /> Kembali ke SI-A
          </Link>
          <ThemeToggle />
        </div>
        <section className="pop-in relative mt-5 border-2 border-ink bg-card p-7 shadow-pop sm:p-9">
          <div aria-hidden className="floaty absolute -right-5 -top-5 h-14 w-14 rounded-full border-2 border-ink bg-gradient-to-br from-cyan-300 to-teal-200" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SI_A25} alt="Logo kelas SI-A25" width={76} height={80} className="h-20 w-auto drop-shadow-[3px_3px_0_rgb(var(--ink))]" />
          <h1 className="mt-5 font-display text-3xl font-black">Login admin</h1>
          <p className="mt-2 leading-relaxed text-ink/75">
            Khusus pengurus kelas SI-A yang emailnya terdaftar. Data yang diubah akan tampil di halaman publik.
          </p>
          {message ? (
            <p role="alert" className="mt-5 border-2 border-ink bg-rose-100 px-4 py-3 font-bold text-[#04263b]">{message}</p>
          ) : null}
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              await signIn('google', { callbackUrl: '/admin' });
            }}
            className="btn-pop mt-6 min-h-12 w-full border-2 border-ink bg-ink px-5 py-3 font-black text-paper shadow-popSm disabled:opacity-60"
          >
            {loading ? 'Menghubungkan ke Google…' : 'Masuk dengan Google'}
          </button>
        </section>
      </div>
    </main>
  );
}
