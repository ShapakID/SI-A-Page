import type { Metadata } from 'next';
import './globals.css';
import { LOGO_SI_A25 } from '@/lib/logo';

export const metadata: Metadata = {
  title: 'SI-A · Sistem Informasi A Untad',
  description: 'Profil, jadwal mata kuliah, pengumuman, tugas, dan galeri kelas Sistem Informasi A Universitas Tadulako angkatan 2025.',
  icons: { icon: LOGO_SI_A25, apple: LOGO_SI_A25 },
};

const THEME_INIT = `(function(){try{var t=localStorage.getItem('si-a-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
