export function requiredText(value: unknown, label: string, max = 300): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new Error(`${label} wajib diisi.`);
  if (text.length > max) throw new Error(`${label} maksimal ${max} karakter.`);
  return text;
}

export function optionalText(value: unknown, label: string, max = 1000): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return null;
  if (text.length > max) throw new Error(`${label} maksimal ${max} karakter.`);
  return text;
}

export function requiredUrl(value: unknown, label: string): string {
  const text = requiredText(value, label, 2000);
  return assertHttpUrl(text, label);
}

export function optionalUrl(value: unknown, label: string): string | null {
  const text = optionalText(value, label, 2000);
  return text ? assertHttpUrl(text, label) : null;
}

function assertHttpUrl(text: string, label: string): string {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new Error(`${label} harus berupa URL yang valid.`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`${label} hanya boleh memakai http atau https.`);
  }
  return url.toString();
}

export function intInRange(value: unknown, label: string, min: number, max: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${label} harus bilangan ${min}–${max}.`);
  }
  return number;
}

export function enumValue<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  throw new Error(`${label} tidak valid.`);
}

export function dateValue(value: unknown, label: string, required = true): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    if (required) throw new Error(`${label} wajib diisi.`);
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error(`${label} harus berformat YYYY-MM-DD.`);
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    throw new Error(`${label} bukan tanggal yang valid.`);
  }
  return text;
}

export function timeValue(value: unknown, label: string): string {
  const text = requiredText(value, label, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
    throw new Error(`${label} harus berformat HH:mm.`);
  }
  return text;
}

export function deadlineValue(value: unknown): string {
  const text = requiredText(value, 'Deadline', 40);
  // Terima format lama "YYYY-MM-DD HH:mm", ISO, dan datetime-local.
  const normalized = text.replace('T', ' ').slice(0, 16);
  if (!/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(normalized)) {
    throw new Error('Deadline harus berisi tanggal dan jam yang valid.');
  }
  dateValue(normalized.slice(0, 10), 'Deadline');
  return normalized;
}
