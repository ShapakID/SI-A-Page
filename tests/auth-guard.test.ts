import test from 'node:test';
import assert from 'node:assert/strict';
import { assertAdminSession, isEmailWhitelisted } from '../lib/auth-guard.ts';

test('whitelist email tidak peka huruf besar/kecil dan spasi', () => {
  assert.equal(isEmailWhitelisted(' Admin@Example.com ', 'admin@example.com, pj@example.com'), true);
  assert.equal(isEmailWhitelisted('lain@example.com', 'admin@example.com'), false);
  assert.equal(isEmailWhitelisted('admin@example.com', undefined), false);
  assert.equal(isEmailWhitelisted(null, 'admin@example.com'), false);
});

test('assertAdminSession hanya memakai ADMIN_EMAILS dari env', () => {
  process.env.ADMIN_EMAILS = 'admin@example.com';
  assert.equal(assertAdminSession({ user: { email: 'ADMIN@example.com', name: 'Admin' } }).email, 'admin@example.com');
  assert.throws(() => assertAdminSession({ user: { email: 'lain@example.com' } }), /Unauthorized/);
  assert.throws(() => assertAdminSession(null), /Unauthorized/);

  delete process.env.ADMIN_EMAILS;
  assert.throws(
    () => assertAdminSession({ user: { email: 'admin@example.com' } }),
    /Unauthorized/,
    'tanpa env tidak boleh ada fallback email bawaan kode',
  );
});
