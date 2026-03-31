import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../auth/auth-context';

type OrgForm = {
  name: string;
  email: string;
  phone: string;
};

type ProfileForm = {
  email: string;
  password: string;
};

function buildOrgPayload(input: OrgForm) {
  const name = input.name.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();

  const payload: Record<string, unknown> = { name };
  if (email) payload.email = email.toLowerCase();
  if (phone) payload.phone = phone;
  return payload;
}

function buildProfilePayload(
  input: ProfileForm,
  currentEmail: string | null | undefined,
) {
  const email = input.email.trim();
  const password = input.password.trim();
  const payload: Record<string, unknown> = {};

  if (email && email.toLowerCase() !== String(currentEmail ?? '').toLowerCase()) {
    payload.email = email.toLowerCase();
  }
  if (password) {
    payload.password = password;
  }
  return payload;
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { user, organization, logout, refreshProfile } = useAuth();

  const [orgForm, setOrgForm] = useState<OrgForm>({
    name: '',
    email: '',
    phone: '',
  });
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    email: '',
    password: '',
  });

  const [savingOrg, setSavingOrg] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!organization) return;
    setOrgForm({
      name: organization.name ?? '',
      email: organization.email ?? '',
      phone: organization.phone ?? '',
    });
  }, [organization]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      email: user.email ?? '',
      password: '',
    });
  }, [user]);

  async function onUpdateOrganization(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!organization) return;

    const payload = buildOrgPayload(orgForm);
    if (!payload.name) return;

    setSavingOrg(true);
    try {
      await api.put(`/organizations/${organization.id}`, payload);
      await refreshProfile();
      setSuccess(t('forms.saveOrganization'));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update organization.'));
    } finally {
      setSavingOrg(false);
    }
  }

  async function onUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!user) return;

    if (profileForm.password.trim() && profileForm.password.trim().length < 8) {
      setError(t('forms.requiredIfUpdatingPassword'));
      return;
    }

    const payload = buildProfilePayload(profileForm, user.email);
    if (Object.keys(payload).length === 0) return;

    setSavingProfile(true);
    try {
      await api.patch(`/users/${user.id}`, payload);
      await refreshProfile();
      setSuccess(t('forms.saveProfile'));
      setProfileForm((prev) => ({ ...prev, password: '' }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  }

  const isAdmin = user?.role === 'ADMIN';

  if (!user || !organization) {
    return <div className="text-zinc-300">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-200">
          {success}
        </div>
      ) : null}

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-6">
        <h2 className="text-lg font-semibold text-zinc-100">
          {t('sidebar.settings')}
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          {t('forms.userProfile')}: <span className="text-zinc-200">{user.email}</span>
        </p>

        <button
          type="button"
          onClick={logout}
          className="mt-4 rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-semibold text-zinc-100 hover:bg-zinc-900"
        >
          Logout
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-6">
          <h3 className="text-sm font-semibold text-zinc-100">
            {t('forms.organizationInfo')}
          </h3>
          <form className="mt-4 space-y-4" onSubmit={onUpdateOrganization}>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t('forms.organizationName')}
              </label>
              <input
                value={orgForm.name}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t('forms.organizationEmail')}
              </label>
              <input
                value={orgForm.email}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                placeholder="org@example.com"
                type="email"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t('forms.organizationPhone')}
              </label>
              <input
                value={orgForm.phone}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                placeholder="+20123456789"
              />
            </div>

            <button
              type="submit"
              disabled={savingOrg}
              className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            >
              {savingOrg ? t('forms.updating') : t('forms.saveOrganization')}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-6">
          <h3 className="text-sm font-semibold text-zinc-100">
            {t('forms.userProfile')}
          </h3>
          {!isAdmin ? (
            <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-sm text-zinc-400">
              Only ADMIN can update email/password in this backend.
            </div>
          ) : null}

          <form className="mt-4 space-y-4" onSubmit={onUpdateProfile}>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t('forms.email')}
              </label>
              <input
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                placeholder="user@email.com"
                type="email"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t('forms.newPassword')}
              </label>
              <input
                value={profileForm.password}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, password: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                placeholder="••••••••"
                type="password"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile || !isAdmin}
              className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            >
              {savingProfile ? t('forms.updating') : t('forms.saveProfile')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

