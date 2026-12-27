export function isEmailWhitelisted(
  email: string | null | undefined,
  whitelistCsv: string | undefined = process.env.ADMIN_EMAILS,
): boolean {
  if (!email || !whitelistCsv) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return whitelistCsv.split(',').map((i) => i.trim().toLowerCase()).filter(Boolean).includes(normalized);
}

export interface AdminUser { email: string; name: string }
type SessionLike = { user?: { email?: string | null; name?: string | null } | null } | null | undefined;

export function assertAdminSession(session: SessionLike): AdminUser {
  if (!session?.user) throw new Error('Unauthorized: Session missing');
  const rawEmail = session.user.email;
  if (!rawEmail || typeof rawEmail !== 'string') throw new Error('Unauthorized: Missing user email');
  const email = rawEmail.trim().toLowerCase();
  // Tanpa fallback daftar email di kode: whitelist hanya dari env ADMIN_EMAILS.
  if (!isEmailWhitelisted(email, process.env.ADMIN_EMAILS)) {
    throw new Error(`Unauthorized: Email ${email} not whitelisted`);
  }
  return { email, name: session.user.name || email };
}
