import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { isEmailWhitelisted } from '@/lib/auth-guard';
import { getDbClient, getGalleryImage } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Menyajikan foto galeri hasil upload admin.
 * Foto private hanya untuk session admin terverifikasi; selain itu 404
 * supaya keberadaannya tidak bocor lewat URL langsung.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) {
    return new Response('Tidak ditemukan', { status: 404 });
  }

  const session = await getServerSession(authOptions).catch(() => null);
  const isAdmin = Boolean(session?.user?.email && isEmailWhitelisted(session.user.email));
  const image = await getGalleryImage(getDbClient(), numericId, isAdmin);
  if (!image) return new Response('Tidak ditemukan', { status: 404 });

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      'Content-Type': image.mime,
      'Content-Length': String(image.bytes.length),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': image.visibility === 'public'
        ? 'public, max-age=86400'
        : 'private, no-store',
    },
  });
}
