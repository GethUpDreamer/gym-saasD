import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoleOption } from '../services/users.service';
import { createUser } from '../services/users.service';
import { getApiErrorMessage } from '../services/api';

const inputClass =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2';

type Props = {
  open: boolean;
  roles: RoleOption[];
  onClose: () => void;
  onCreated: () => void;
};

export function AddUserModal({ open, roles, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roles: [] as string[],
  });

  if (!open) return null;

  function reset() {
    setForm({ name: '', email: '', password: '', roles: [] });
    setError(null);
  }

  function handleClose() {
    if (!submitting) {
      reset();
      onClose();
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createUser({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        roles: form.roles,
      });
      reset();
      onCreated();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, t('usersPage.createError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-user-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close modal"
        onClick={handleClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="add-user-title" className="text-lg font-semibold text-zinc-100">
            {t('usersPage.createTitle')}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded-lg px-2 py-1 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
          >
            ✕
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          {error ? (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <input
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className={inputClass}
            placeholder={t('usersPage.formName')}
            required
          />
          <input
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className={inputClass}
            placeholder={t('usersPage.formEmail')}
            type="email"
            required
          />
          <input
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            className={inputClass}
            placeholder={t('usersPage.formPassword')}
            type="password"
            minLength={8}
            required
          />
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
            <div className="mb-2 text-xs text-zinc-400">{t('usersPage.formRoles')}</div>
            <div className="flex flex-wrap gap-3">
              {roles.map((r) => (
                <label key={r.roleId} className="flex items-center gap-2 text-sm text-zinc-200">
                  <input
                    type="checkbox"
                    checked={form.roles.includes(r.roleId)}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        roles: e.target.checked
                          ? [...p.roles, r.roleId]
                          : p.roles.filter((id) => id !== r.roleId),
                      }))
                    }
                  />
                  {r.roleName}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
            >
              {t('usersPage.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting || form.roles.length === 0}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? t('usersPage.creating') : t('usersPage.createButton')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
