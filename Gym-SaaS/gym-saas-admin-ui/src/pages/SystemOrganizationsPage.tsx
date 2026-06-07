import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { OrganizationCard } from '../components/OrganizationCard';
import {
  OrganizationForm,
  type OrganizationFormSubmitValues,
} from '../components/OrganizationForm';
import { OrganizationSearch } from '../components/OrganizationSearch';
import { getApiErrorMessage } from '../services/api';
import {
  createOrganization,
  deleteOrganization,
  fetchOrganizationById,
  fetchOrganizations,
  patchOrganizationStatus,
  updateOrganization,
} from '../services/organizationService';
import { fetchSystemCategories } from '../services/system.service';
import {
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../services/notification.service';
import type { Category, Organization } from '../types/api';

export default function SystemOrganizationsPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOrg, setEditOrg] = useState<Organization | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const categoriesForCreate = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const categoriesForEdit = useMemo(() => {
    const active = categories.filter((c) => c.isActive);
    if (!editOrg?.categoryId) return active;
    if (active.some((c) => c.id === editOrg.categoryId)) return active;
    const fallback =
      editOrg.category ?? categories.find((c) => c.id === editOrg.categoryId);
    return fallback ? [...active, fallback] : active;
  }, [categories, editOrg]);

  const onSearchDebounced = useCallback((q: string) => {
    setSearchQuery(q);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrganizations(searchQuery);
      setItems(data);
    } catch (err) {
      const message = getApiErrorMessage(err, t('notifications.error.generic'));
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchSystemCategories(true);
        setCategories(data);
      } catch (err) {
        const message = getApiErrorMessage(err, t('notifications.error.generic'));
        notifyError(message);
      }
    };
    void loadCategories();
  }, [t]);

  useEffect(() => {
    const id = (
      location.state as { highlightOrganizationId?: string } | null | undefined
    )?.highlightOrganizationId;
    if (!id) return;

    let cancelled = false;
    void (async () => {
      try {
        const org = await fetchOrganizationById(id);
        if (!cancelled) setEditOrg(org);
      } catch {
        /* list view is enough if fetch fails */
      } finally {
        if (!cancelled) {
          navigate(location.pathname, { replace: true, state: {} });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [location.state, location.pathname, navigate]);

  async function onCreateSubmit(values: OrganizationFormSubmitValues) {
    if (!values.name.trim()) {
      notifyWarning(t('notifications.warning.requiredName'));
      return;
    }
    if (!values.categoryId) {
      notifyWarning(t('systemOrganizations.categoryRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createOrganization({
        name: values.name.trim(),
        slug: values.slug.trim() || undefined,
        email: values.email.trim() || undefined,
        phone: values.phone.trim() || undefined,
        categoryId: values.categoryId,
        subscriptionPlan: values.subscriptionPlan,
        isActive: values.isActive,
      });
      setCreateOpen(false);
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

  async function onEditSubmit(values: OrganizationFormSubmitValues) {
    if (!editOrg) return;
    setSaving(true);
    setError(null);
    try {
      await updateOrganization(editOrg.id, {
        name: values.name.trim(),
        slug: values.slug.trim(),
        email: values.email.trim() || undefined,
        phone: values.phone.trim() || undefined,
        categoryId: values.categoryId ? values.categoryId : null,
        subscriptionPlan: values.subscriptionPlan,
        isActive: values.isActive,
      });
      setEditOrg(null);
      notifySuccess(t('systemOrganizations.updateSuccess'));
      await load();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('systemOrganizations.updateError'),
      );
      setError(message);
      notifyError(message);
    } finally {
      setSaving(false);
    }
  }

  async function onToggleStatus(org: Organization) {
    const isActiveNow = org.isActive !== false;
    const willActivate = !isActiveNow;
    const key = willActivate ? 'activateConfirm' : 'deactivateConfirm';
    if (!window.confirm(t(`systemOrganizations.${key}`, { name: org.name }))) {
      return;
    }
    setTogglingId(org.id);
    try {
      await patchOrganizationStatus(org.id, willActivate);
      notifySuccess(
        willActivate
          ? t('systemOrganizations.activatedToast')
          : t('systemOrganizations.deactivatedToast'),
      );
      await load();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('systemOrganizations.statusError'),
      );
      notifyError(message);
    } finally {
      setTogglingId(null);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm(t('systemOrganizations.deleteConfirm'))) return;
    try {
      await deleteOrganization(id);
      setEditOrg(null);
      notifySuccess(t('notifications.success.organizationDeleted'));
      await load();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('notifications.error.organizationDelete'),
      );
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              {t('systemOrganizations.title')}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {t('systemOrganizations.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
          >
            {t('systemOrganizations.create')}
          </button>
        </div>
        <div className="mt-4 max-w-xl">
          <OrganizationSearch
            onDebouncedChange={onSearchDebounced}
            debounceMs={300}
            placeholder={t('systemOrganizations.searchPlaceholder')}
          />
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">
            {t('systemOrganizations.empty')}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((org) => (
              <OrganizationCard
                key={org.id}
                organization={org}
                onSelect={(o) => setEditOrg(o)}
                onToggleStatus={(o) => void onToggleStatus(o)}
                statusBusy={togglingId === org.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Future: pagination / infinite scroll, filters, analytics preview */}
      {createOpen ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wide text-zinc-500">
                {t('systemOrganizations.create')}
              </span>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                {t('systemOrganizations.close')}
              </button>
            </div>
            <OrganizationForm
              key="create"
              mode="create"
              categories={categoriesForCreate}
              saving={saving}
              onSubmit={onCreateSubmit}
              onCancel={() => setCreateOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {editOrg ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wide text-zinc-500">
                {t('systemOrganizations.edit')}
              </span>
              <button
                type="button"
                onClick={() => setEditOrg(null)}
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                {t('systemOrganizations.close')}
              </button>
            </div>
            <OrganizationForm
              key={editOrg.id}
              mode="edit"
              categories={categoriesForEdit}
              organization={editOrg}
              saving={saving}
              onSubmit={onEditSubmit}
              onCancel={() => setEditOrg(null)}
              onDelete={onDelete}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
