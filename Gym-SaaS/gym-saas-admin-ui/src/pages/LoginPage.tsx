import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/auth-context';
import { getOrganizationId } from '../auth/auth-storage';
import {
  DEV_DEFAULT_ORG_ID,
  DEV_TEST_ACCOUNT_PRESETS,
  DEV_TEST_EMAILS,
  DEV_TEST_ORGANIZATIONS,
  DEV_TEST_PASSWORDS,
} from '../config/dev-test-accounts';

const isDev = import.meta.env.DEV;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const storedOrganizationId = useMemo(() => getOrganizationId() ?? '', []);
  const [useStoredOrg, setUseStoredOrg] = useState(
    !isDev && storedOrganizationId !== '',
  );
  const [organizationId, setOrganizationId] = useState(
    isDev ? DEV_DEFAULT_ORG_ID : storedOrganizationId,
  );
  const [email, setEmail] = useState(
    isDev ? DEV_TEST_EMAILS[0].value : '',
  );
  const [password, setPassword] = useState(
    isDev ? DEV_TEST_PASSWORDS[0].value : '',
  );
  const [presetId, setPresetId] = useState(DEV_TEST_ACCOUNT_PRESETS[0].id);
  const [error, setError] = useState<string | null>(null);

  function applyPreset(id: string) {
    const preset = DEV_TEST_ACCOUNT_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    setUseStoredOrg(false);
    setOrganizationId(preset.organizationId);
    setEmail(preset.email);
    setPassword(preset.password);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await login({ email, password, organizationId: useStoredOrg ? undefined : organizationId });
      navigate('/', { replace: true });
    } catch (err) {
      const msg =
        (err as any)?.response?.data?.message ||
        (err as any)?.message ||
        'Login failed. Check your credentials and organization id.';
      setError(String(msg));
    }
  }

  const selectClassName =
    'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2';
  const inputClassName = selectClassName;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 shadow-sm">
        <div>
          <div className="text-accent text-sm font-semibold">GYM SaaS</div>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-100">Admin Login</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Sign in with your account to manage your organization.
          </p>
        </div>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          {isDev ? (
            <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-amber-200/90">
                Dev test login
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Quick pick</label>
                <select
                  value={presetId}
                  onChange={(e) => applyPreset(e.target.value)}
                  className={selectClassName}
                >
                  {DEV_TEST_ACCOUNT_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          {!isDev && storedOrganizationId ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-sm">
              <div className="text-zinc-300">Using saved organization:</div>
              <div className="mt-1 font-mono text-xs text-zinc-100">
                {storedOrganizationId}
              </div>
              <button
                type="button"
                onClick={() => setUseStoredOrg(false)}
                className="mt-3 text-xs font-semibold text-accent hover:brightness-110"
              >
                Change organization
              </button>
            </div>
          ) : null}

          {!useStoredOrg ? (
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Organization ID</label>
              {isDev ? (
                <select
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  className={selectClassName}
                >
                  {DEV_TEST_ORGANIZATIONS.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.label} ({org.id})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  className={inputClassName}
                  placeholder="e.g. uuid"
                />
              )}
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Email</label>
            {isDev ? (
              <select
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={selectClassName}
              >
                {DEV_TEST_EMAILS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
                placeholder="admin@org.com"
                type="email"
                autoComplete="email"
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Password</label>
            {isDev ? (
              <select
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={selectClassName}
              >
                {DEV_TEST_PASSWORDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
                placeholder="••••••••"
                type="password"
                autoComplete="current-password"
              />
            )}
          </div>

          {error ? (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            type="submit"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
