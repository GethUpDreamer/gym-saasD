import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/auth-context';
import { getOrganizationId } from '../auth/auth-storage';
import { api } from '../services/api';

const DEV_PASSWORD = 'Dev1234!';

type DevCredential = {
  organizationId: string;
  organizationName: string;
  email: string;
  role: string;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const storedOrganizationId = useMemo(() => getOrganizationId() ?? '', []);
  const [useStoredOrg, setUseStoredOrg] = useState(storedOrganizationId !== '');
  const [organizationId, setOrganizationId] = useState(storedOrganizationId);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showDev, setShowDev] = useState(false);
  const [devCredentials, setDevCredentials] = useState<DevCredential[]>([]);

  useEffect(() => {
    api.get<DevCredential[]>('/auth/dev-credentials')
      .then(res => setDevCredentials(res.data))
      .catch(() => {});
  }, []);

  function fillDevCreds(cred: DevCredential) {
    setOrganizationId(cred.organizationId);
    setEmail(cred.email);
    setPassword(DEV_PASSWORD);
    setUseStoredOrg(false);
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
          {storedOrganizationId ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-sm">
              <div className="text-zinc-300">
                Using saved organization:
              </div>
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
              <label className="mb-1 block text-xs text-zinc-400">
                Organization ID
              </label>
              <input
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                placeholder="e.g. uuid"
              />
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
              placeholder="admin@org.com"
              type="email"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Password</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
              placeholder="••••••••"
              type="password"
              autoComplete="current-password"
            />
          </div>

          {error ? <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div> : null}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            type="submit"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

          {devCredentials.length > 0 ? (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowDev(!showDev)}
                className="flex w-full items-center justify-between rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-500 hover:text-zinc-300"
              >
                Dev Credentials ({devCredentials.length})
                <span className={`transition-transform ${showDev ? 'rotate-180' : ''}`}>▾</span>
              </button>
              {showDev ? (
                <div className="mt-2 space-y-1 rounded-lg border border-zinc-800 bg-zinc-950/40 p-2 text-xs">
                  {devCredentials.map((cred) => (
                    <button
                      key={`${cred.organizationId}-${cred.email}`}
                      type="button"
                      onClick={() => fillDevCreds(cred)}
                      className="w-full rounded px-2 py-2 text-left hover:bg-zinc-800"
                    >
                      <div className="font-semibold text-zinc-200">{cred.organizationName}</div>
                      <div className="text-zinc-500">{cred.email}</div>
                      <div className="mt-0.5 text-zinc-600">
                        <span className="text-accent">{cred.role}</span>
                        {' '}&middot;{' '}
                        <span className="font-mono">{DEV_PASSWORD}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
      </div>
    </div>
  );
}

