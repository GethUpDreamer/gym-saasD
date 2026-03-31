import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '../services/api';
import {
  checkSystemSlug,
  createSystemOrganization,
  deleteSystemOrganization,
  fetchSystemCategories,
  fetchSystemOrganizations,
} from '../services/system.service';
import {
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../services/notification.service';
import type { Category, Organization } from '../types/api';

type FormState = {
  name: string;
  slug: string;
  email: string;
  phone: string;
  categoryId: string;
};

export default function SystemOrganizationsPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugState, setSlugState] = useState<{
    checking: boolean;
    available: boolean | null;
    suggested: string;
  }>({ checking: false, available: null, suggested: '' });
  const [form, setForm] = useState<FormState>({
    name: '',
    slug: '',
    email: '',
    phone: '',
    categoryId: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSystemOrganizations();
      setItems(data);
    } catch (err) {
      const message = getApiErrorMessage(err, t('notifications.error.generic'));
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchSystemCategories(false);
        setCategories(data.filter((item) => item.isActive));
      } catch (err) {
        const message = getApiErrorMessage(err, t('notifications.error.generic'));
        notifyError(message);
      }
    };
    void loadCategories();
  }, [t]);

  useEffect(() => {
    if (!open) return;
    if (slugTouched) return;
    setForm((p) => ({ ...p, slug: slugify(p.name) }));
  }, [form.name, slugTouched, open]);

  useEffect(() => {
    if (!open) return;
    const slug = form.slug.trim();
    if (!slug) {
      setSlugState({ checking: false, available: null, suggested: '' });
      return;
    }
    const timer = setTimeout(async () => {
      setSlugState((p) => ({ ...p, checking: true }));
      try {
        const result = await checkSystemSlug(slug);
        setSlugState({
          checking: false,
          available: result.available,
          suggested: result.suggestedSlug,
        });
      } catch {
        setSlugState({ checking: false, available: null, suggested: '' });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form.slug, open]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      notifyWarning(t('notifications.warning.requiredName'));
      return;
    }
    if (!form.categoryId) {
      notifyWarning('Category is required');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createSystemOrganization({
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        categoryId: form.categoryId,
      });
      setForm({ name: '', slug: '', email: '', phone: '', categoryId: '' });
      setSlugTouched(false);
      setSlugState({ checking: false, available: null, suggested: '' });
      setOpen(false);
      notifySuccess(t('notifications.success.organizationCreated'));
      await load();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('notifications.error.organizationCreate'),
      );
      setError(message);
      notifyError(message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm('Delete this organization?')) return;
    try {
      await deleteSystemOrganization(id);
      notifySuccess(t('notifications.success.organizationDeleted'));
      await load();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('notifications.error.organizationDelete'),
      );
      setError(message);
      notifyError(message);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
          {error}
        </div>
      ) : null}

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-100">Organization Manager</h3>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
          >
            Create Organization
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
        <h3 className="text-sm font-semibold text-zinc-100">Organizations</h3>
        {loading ? (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-lg border border-zinc-800 bg-zinc-900/40"
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((org) => (
              <div
                key={org.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="text-sm font-semibold text-zinc-100">{org.name}</div>
                <div className="mt-1 text-xs text-zinc-400">{org.slug}</div>
                <div className="mt-2 text-xs text-zinc-400">
                  Category: {org.category?.name || '—'}
                </div>
                <div className="mt-2 text-xs text-zinc-500">
                  {org.email || 'No email'}
                </div>
                <div className="mt-1 text-xs text-zinc-500">
                  {org.phone || 'No phone'}
                </div>
                <button
                  type="button"
                  onClick={() => void onDelete(org.id)}
                  className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/20"
                >
                  Delete
                </button>
              </div>
            ))}
            {items.length === 0 ? (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-500">
                No organizations yet.
              </div>
            ) : null}
          </div>
        )}
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">Create Organization</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                Close
              </button>
            </div>

            <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={onCreate}>
              <Input
                label="Name"
                value={form.name}
                onChange={(v) => setForm((p) => ({ ...p, name: v }))}
              />
              <div>
                <Input
                  label="Slug"
                  value={form.slug}
                  onChange={(v) => {
                    setSlugTouched(true);
                    setForm((p) => ({ ...p, slug: v }));
                  }}
                />
                <div className="mt-1 text-xs text-zinc-500">
                  Used for URL (e.g., /org/fitness-pro)
                </div>
                <div className="mt-1 text-xs">
                  {slugState.checking ? (
                    <span className="text-zinc-400">Checking...</span>
                  ) : slugState.available === true ? (
                    <span className="text-emerald-400">Available ✓</span>
                  ) : slugState.available === false ? (
                    <span className="text-red-300">
                      Already taken ✗ (suggested: {slugState.suggested})
                    </span>
                  ) : null}
                </div>
              </div>
              <Input
                label="Email (optional)"
                value={form.email}
                onChange={(v) => setForm((p) => ({ ...p, email: v }))}
                type="email"
              />
              <Input
                label="Phone (optional)"
                value={form.phone}
                onChange={(v) => setForm((p) => ({ ...p, phone: v }))}
              />
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-zinc-400">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, categoryId: e.target.value }))
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="md:col-span-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Creating...' : 'Create'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-zinc-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
      />
    </div>
  );
}

