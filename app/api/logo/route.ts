import { LOGO_SI_A25_DATA_URI } from '@/lib/logo';

// Logo kelas disimpan sebagai data URI teks di lib/logo.ts (snapshot push
// GitHub hanya UTF-8); route ini menyajikannya sebagai PNG yang bisa di-cache.
export function GET() {
  const base64 = LOGO_SI_A25_DATA_URI.split(',')[1] || '';
  return new Response(Buffer.from(base64, 'base64'), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
