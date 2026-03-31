import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '../services/api';
import {
  createSystemCategory,
  deactivateSystemCategory,
  fetchSystemCategories,
  updateSystemCategory,
} from '../services/system.service';
import { notifyError, notifySuccess, notifyWarning } from '../services/notification.service';
import type { Category } from '../types/api';

type CategoryFormState = {
  id?: string;
  name: string;
  description: string;
  isActive: boolean;
};

const INITIAL_FORM: CategoryFormState = {
  name: '',
  description: '',
  isActive: true,
};

export default function SystemCategoriesPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(INITIAL_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSystemCategories(true);
      setItems(data);
    } catch (err) {
      const message = getApiErrorMessage(err, t('notifications.error.generic'));
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = useMemo(
    () => (form.id ? 'Edit Category' : 'Add Category'),
    [form.id],
  );

  function onOpenCreate() {
    setForm(INITIAL_FORM);
    setOpen(true);
  }

  function onOpenEdit(item: Category) {
    setForm({
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      isActive: item.isActive,
    });
    setOpen(true);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      notifyWarning(t('notifications.warning.requiredName'));
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await updateSystemCategory(form.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        });
      } else {
        await createSystemCategory({
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        });
      }
      notifySuccess('Category saved successfully');
      setOpen(false);
      setForm(INITIAL_FORM);
      await load();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to save category');
      setError(message);
      notifyError(message);
    } finally {
      setSaving(false);
    }
  }

  async function onDeactivate(id: string) {
    try {
      await deactivateSystemCategory(id);
      notifySuccess('Category deactivated');
      await load();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to deactivate category');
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
          <h3 className="text-sm font-semibold text-zinc-100">Categories</h3>
          <button
            type="button"
            onClick={onOpenCreate}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
          >
            Add Category
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
        {loading ? (
          <div className="text-sm text-zinc-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th className="px-2 py-3">Name</th>
                  <th className="px-2 py-3">Description</th>
                  <th className="px-2 py-3">Status</th>
                  <th className="px-2 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b border-zinc-900 text-zinc-200">
                    <td className="px-2 py-3">{it.name}</td>
                    <td className="px-2 py-3 text-zinc-400">{it.description || '—'}</td>
                    <td className="px-2 py-3">
                      <span
                        className={`rounded px-2 py-1 text-xs ${
                          it.isActive
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-zinc-700/40 text-zinc-400'
                        }`}
                      >
                        {it.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-2 py-3 space-x-2">
                      <button
                        type="button"
                        onClick={() => onOpenEdit(it)}
                        className="rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
                      >
                        Edit
                      </button>
                      {it.isActive ? (
                        <button
                          type="button"
                          onClick={() => void onDeactivate(it.id)}
                          className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-xs text-red-200 hover:bg-red-500/20"
                        >
                          Deactivate
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {items.length === 0 ? (
                  <tr>
                    <td className="px-2 py-4 text-zinc-500" colSpan={4}>
                      No categories yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                Close
              </button>
            </div>
            <form className="grid grid-cols-1 gap-3" onSubmit={onSave}>
              <Input
                label="Name"
                value={form.name}
                onChange={(v) => setForm((p) => ({ ...p, name: v }))}
              />
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Active
              </label>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-zinc-400">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
      />
    </div>
  );
}

