'use client';
import { useState } from 'react';
import { ApiFail, call } from './api';

export function LoginForm({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiFail | null>(null);
  return (
    <form noValidate className="space-y-5" onSubmit={async (e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setErr(null);
      try { await call('login', { method: 'POST', json: { email: f.get('email'), password: f.get('password') } }); location.assign(next); }
      catch (x) { setErr(x as ApiFail); setBusy(false); }
    }}>
      {(['email', 'password'] as const).map((k) => (
        <label key={k} className="block font-semibold text-navy">{k === 'email' ? 'Email' : 'Password'}
          <input name={k} type={k} autoComplete={k === 'email' ? 'username' : 'current-password'} required aria-invalid={!!err?.fields[k]} aria-describedby={err?.fields[k] ? `${k}-err` : undefined} className="field mt-1.5 font-normal text-ink" />
          {err?.fields[k] && <span id={`${k}-err`} className="mt-1 block text-sindoor">{err.fields[k]}</span>}
        </label>
      ))}
      <p role="alert" className="font-semibold text-sindoor empty:hidden">{err && !Object.keys(err.fields).length ? err.message : ''}</p>
      <button type="submit" disabled={busy} className="btn-navy w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
