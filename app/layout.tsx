import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SI-A · Sistem Informasi A Untad',
  description: 'Profil, jadwal mata kuliah, pengumuman, tugas, dan galeri kelas Sistem Informasi A Universitas Tadulako angkatan 2025.',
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
