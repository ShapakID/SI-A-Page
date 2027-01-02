'use client';

import { useRef, useState } from 'react';
import { addGalleryItem } from '@/app/actions/admin-actions';

const inputCls = 'mt-1 min-h-11 w-full border-2 border-ink bg-card px-3 py-2 font-semibold';
const labelCls = 'block text-sm font-bold';
const MAX_DIMENSION = 1600;

/**
 * Kompres foto di browser admin sebelum upload: sisi terpanjang maksimal
 * 1600px, JPEG kualitas 0.82. Server tetap memvalidasi format dan ukuran.
 */
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('File harus berupa foto JPG, PNG, atau WebP.');
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    if (file.size > 2 * 1024 * 1024) throw new Error('Foto terlalu besar dan gagal dikompres. Maksimal 2 MB.');
    return file;
  }
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 2 * 1024 * 1024 && file.type !== 'image/png') return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) return file;
  return new File([blob], 'foto-galeri.jpg', { type: 'image/jpeg' });
}

export function GalleryUploadForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = formRef.current;
    if (!form || busy) return;
    setBusy(true);
    setError(null);
    try {
      const data = new FormData(form);
      const photo = data.get('photo');
      if (!(photo instanceof File) || photo.size === 0) throw new Error('Pilih foto yang mau diupload dulu.');
      data.set('photo', await compressImage(photo));
      await addGalleryItem(data);
    } catch (err) {
      // Server action yang berhasil akan redirect; error di sini dari kompresi/validasi awal.
      setError(err instanceof Error ? err.message : 'Upload gagal. Coba lagi.');
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <label className={labelCls}>
        Judul foto
        <input name="title" required maxLength={180} className={inputCls} />
      </label>
      <label className={labelCls}>
        Tanggal kegiatan (opsional)
        <input name="event_date" type="date" className={inputCls} />
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Foto (JPG, PNG, atau WebP; dikompres otomatis)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required className={inputCls} />
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Keterangan (opsional)
        <textarea name="caption" maxLength={1000} rows={2} className={inputCls} />
      </label>
      <label className={labelCls}>
        Visibilitas
        <select name="visibility" className={inputCls} defaultValue="public">
          <option value="public">Public — semua orang bisa lihat</option>
          <option value="private">Private — hanya admin</option>
        </select>
      </label>
      <div className="flex items-end">
        <button
          disabled={busy}
          className="btn-pop min-h-11 border-2 border-ink bg-cyan-300 px-4 py-2.5 font-black text-[#04263b] shadow-popSm disabled:opacity-60"
        >
          {busy ? 'Mengompres & upload…' : 'Upload foto'}
        </button>
      </div>
      {error ? (
        <p role="alert" className="border-2 border-ink bg-rose-100 px-3 py-2 font-bold text-[#04263b] sm:col-span-2">
          {error}
        </p>
      ) : null}
    </form>
  );
}
