import { Suspense } from 'react';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<p className="grid min-h-screen place-items-center font-bold">Memuat login…</p>}>
      <LoginForm />
    </Suspense>
  );
}
