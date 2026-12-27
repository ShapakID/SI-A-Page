'use server';

import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { authOptions } from '@/auth';
import { assertAdminSession } from '@/lib/auth-guard';
import { getDbClient, initDb } from '@/lib/db';
import {
  createAnnouncement, createCourse, createGalleryItem, createSchedule,
  createScheduleOverride, createTask, deleteRow, setActiveSemester,
  setGalleryVisibility, updateCourseLecturer,
} from '@/lib/mutations';

function formObject(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(formData.entries());
}

async function run(
  section: string,
  successMessage: string,
  work: (email: string, input: Record<string, unknown>) => Promise<void>,
  formData: FormData,
) {
  let target: string;
  try {
    const session = await getServerSession(authOptions);
    const admin = assertAdminSession(session);
    const db = getDbClient();
    await initDb(db);
    await work(admin.email, formObject(formData));
    target = `/admin?ok=${encodeURIComponent(successMessage)}#${section}`;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan.';
    if (message.startsWith('Unauthorized')) redirect('/admin/login');
    target = `/admin?error=${encodeURIComponent(message)}#${section}`;
  }
  revalidatePath('/');
  revalidatePath('/tugas');
  revalidatePath('/pengumuman');
  revalidatePath('/admin');
  redirect(target);
}

export async function updateActiveSemester(formData: FormData) {
  await run('semester-aktif', 'Semester aktif disimpan. Halaman publik sekarang mengikuti pilihanmu.', async (_email, input) => {
    await setActiveSemester(getDbClient(), input);
  }, formData);
}

export async function addCourse(formData: FormData) {
  await run('jadwal', 'Mata kuliah ditambahkan.', async (email, input) => {
    await createCourse(getDbClient(), email, input);
  }, formData);
}

export async function setCourseLecturer(formData: FormData) {
  await run('jadwal', 'Dosen mata kuliah disimpan.', async (_email, input) => {
    await updateCourseLecturer(getDbClient(), input);
  }, formData);
}

export async function addSchedule(formData: FormData) {
  await run('jadwal', 'Jadwal ditambahkan.', async (_email, input) => {
    await createSchedule(getDbClient(), input);
  }, formData);
}

export async function addScheduleOverride(formData: FormData) {
  await run('jadwal', 'Perubahan jadwal disimpan.', async (email, input) => {
    await createScheduleOverride(getDbClient(), email, input);
  }, formData);
}

export async function addAnnouncement(formData: FormData) {
  await run('pengumuman', 'Pengumuman ditambahkan.', async (email, input) => {
    await createAnnouncement(getDbClient(), email, input);
  }, formData);
}

export async function addTask(formData: FormData) {
  await run('tugas', 'Tugas ditambahkan.', async (email, input) => {
    await createTask(getDbClient(), email, input);
  }, formData);
}

export async function addGalleryItem(formData: FormData) {
  await run('galeri', 'Foto galeri diupload.', async (email, input) => {
    const photo = formData.get('photo');
    if (!(photo instanceof File) || photo.size === 0) {
      throw new Error('Pilih foto yang mau diupload dulu.');
    }
    await createGalleryItem(getDbClient(), email, {
      ...input,
      image_bytes: Buffer.from(await photo.arrayBuffer()),
      image_mime: photo.type,
    });
  }, formData);
}

export async function toggleGalleryVisibility(formData: FormData) {
  await run('galeri', 'Visibilitas foto diubah.', async (_email, input) => {
    await setGalleryVisibility(getDbClient(), input);
  }, formData);
}

export async function removeRow(formData: FormData) {
  const section = String(formData.get('section') || 'jadwal');
  await run(section, 'Data dihapus.', async (_email, input) => {
    await deleteRow(getDbClient(), String(input.entity || ''), input.id);
  }, formData);
}
