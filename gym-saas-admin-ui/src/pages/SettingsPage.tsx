import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../auth/auth-context';
import { OrgPermission } from '../auth/permissions';
import type { OrgAthleteCategory } from '../types/api';
import {
  createAthleteCategory,
  fetchAthleteCategories,
  updateAthleteCategory,
} from '../services/athlete-categories-catalog.service';
import {
  createService,
  fetchServices,
  type CatalogService,
  updateService,
} from '../services/services-catalog.service';
import { notifyError, notifySuccess } from '../services/notification.service';

type OrgForm = {
  name: string;
  email: string;
  phone: string;
};

type ProfileForm = {
  email: string;
  password: string;
};

type ServiceForm = {
  name: string;
  price: string;
  isActive: boolean;
};

type AthleteCategoryForm = {
  name: string;
  isActive: boolean;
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
  const { user, organization, logout, refreshProfile, hasPermission } = useAuth();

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
  const [services, setServices] = useState<CatalogService[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<CatalogService | null>(null);
  const [savingService, setSavingService] = useState(false);
  const [serviceForm, setServiceForm] = useState<ServiceForm>({
    name: '',
    price: '',
    isActive: true,
  });

  const [athleteCategories, setAthleteCategories] = useState<OrgAthleteCategory[]>(
    [],
  );
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<OrgAthleteCategory | null>(
    null,
  );
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryForm, setCategoryForm] = useState<AthleteCategoryForm>({
    name: '',
    isActive: true,
  });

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

  useEffect(() => {
    if (!organization) return;
    void loadServices();
    void loadAthleteCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization?.id]);

  async function loadServices() {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const list = await fetchServices();
      setServices(list);
    } catch (err) {
      setServicesError(getApiErrorMessage(err, 'Failed to load services.'));
    } finally {
      setServicesLoading(false);
    }
  }

  async function loadAthleteCategories() {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const list = await fetchAthleteCategories();
      setAthleteCategories(list);
    } catch (err) {
      setCategoriesError(
        getApiErrorMessage(err, 'Failed to load athlete categories.'),
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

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
  const canManageServices = hasPermission(OrgPermission.SETTINGS_MANAGE);

  if (!user || !organization) {
    return <div className="text-zinc-300">Loading...</div>;
  }

  function openCreateServiceModal() {
    setEditingService(null);
    setServiceForm({ name: '', price: '', isActive: true });
    setServiceModalOpen(true);
  }

  function openEditServiceModal(s: CatalogService) {
    setEditingService(s);
    setServiceForm({
      name: s.name,
      price: String(s.price),
      isActive: s.isActive,
    });
    setServiceModalOpen(true);
  }

  async function onSaveService(e: React.FormEvent) {
    e.preventDefault();
    setSavingService(true);
    try {
      const payload = {
        name: serviceForm.name.trim(),
        price: Number(serviceForm.price),
        isActive: serviceForm.isActive,
      };
      if (!Number.isFinite(payload.price) || payload.price < 0) {
        throw new Error('Price must be a valid positive number');
      }
      if (editingService) {
        await updateService(editingService.id, payload);
        notifySuccess('Service updated');
      } else {
        await createService(payload);
        notifySuccess('Service created');
      }
      setServiceModalOpen(false);
      await loadServices();
    } catch (err) {
      notifyError(getApiErrorMessage(err, 'Failed to save service'));
    } finally {
      setSavingService(false);
    }
  }

  async function onToggleService(s: CatalogService) {
    try {
      await updateService(s.id, { isActive: !s.isActive });
      notifySuccess('Service status updated');
      await loadServices();
    } catch (err) {
      notifyError(getApiErrorMessage(err, 'Failed to update service status'));
    }
  }

  function openCreateCategoryModal() {
    setEditingCategory(null);
    setCategoryForm({ name: '', isActive: true });
    setCategoryModalOpen(true);
  }

  function openEditCategoryModal(c: OrgAthleteCategory) {
    setEditingCategory(c);
    setCategoryForm({
      name: c.name,
      isActive: c.isActive,
    });
    setCategoryModalOpen(true);
  }

  async function onSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSavingCategory(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        isActive: categoryForm.isActive,
      };
      if (!payload.name) {
        setSavingCategory(false);
        return;
      }
      if (editingCategory) {
        await updateAthleteCategory(editingCategory.id, payload);
        notifySuccess('Category updated');
      } else {
        await createAthleteCategory(payload);
        notifySuccess('Category created');
      }
      setCategoryModalOpen(false);
      await loadAthleteCategories();
    } catch (err) {
      notifyError(getApiErrorMessage(err, 'Failed to save category'));
    } finally {
      setSavingCategory(false);
    }
  }

  async function onToggleCategory(c: OrgAthleteCategory) {
    try {
      await updateAthleteCategory(c.id, { isActive: !c.isActive });
      notifySuccess('Category status updated');
      await loadAthleteCategories();
    } catch (err) {
      notifyError(getApiErrorMessage(err, 'Failed to update category status'));
    }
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

      <div className="mx-auto w-full max-w-5xl rounded-xl border border-zinc-800 bg-zinc-950/60 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-zinc-100">Services</h3>
          {canManageServices ? (
            <button
              type="button"
              onClick={openCreateServiceModal}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
            >
              Add Service
            </button>
          ) : null}
        </div>

        {servicesError ? (
          <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {servicesError}
          </div>
        ) : null}

        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {servicesLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-zinc-400">
                    Loading...
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                    No services yet.
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id} className="border-t border-zinc-800/60 bg-zinc-950">
                    <td className="px-4 py-3 text-zinc-100">{s.name}</td>
                    <td className="px-4 py-3 text-zinc-300">
                      ${Number(s.price).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          s.isActive
                            ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300'
                            : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400'
                        }
                      >
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {canManageServices ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditServiceModal(s)}
                              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-900"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void onToggleService(s)}
                              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-900"
                            >
                              {s.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-zinc-500">Read only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl rounded-xl border border-zinc-800 bg-zinc-950/60 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-zinc-100">Athlete categories</h3>
          {canManageServices ? (
            <button
              type="button"
              onClick={openCreateCategoryModal}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
            >
              Add category
            </button>
          ) : null}
        </div>
        <p className="mb-4 text-sm text-zinc-500">
          Used in the Add athlete form (program type, e.g. fitness, boxing).
        </p>

        {categoriesError ? (
          <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {categoriesError}
          </div>
        ) : null}

        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categoriesLoading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-zinc-400">
                    Loading...
                  </td>
                </tr>
              ) : athleteCategories.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-zinc-500">
                    No categories yet.
                  </td>
                </tr>
              ) : (
                athleteCategories.map((c) => (
                  <tr key={c.id} className="border-t border-zinc-800/60 bg-zinc-950">
                    <td className="px-4 py-3 text-zinc-100">{c.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          c.isActive
                            ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300'
                            : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400'
                        }
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {canManageServices ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditCategoryModal(c)}
                              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-900"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void onToggleCategory(c)}
                              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-900"
                            >
                              {c.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-zinc-500">Read only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {serviceModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <button
            type="button"
            className="absolute inset-0"
            onClick={() => !savingService && setServiceModalOpen(false)}
            aria-label="Close modal"
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <h4 className="text-lg font-semibold text-zinc-100">
              {editingService ? 'Edit Service' : 'Add Service'}
            </h4>
            <form className="mt-4 space-y-4" onSubmit={onSaveService}>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Name</label>
                <input
                  value={serviceForm.name}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Price</label>
                <input
                  value={serviceForm.price}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, price: e.target.value }))
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-200">
                <input
                  type="checkbox"
                  checked={serviceForm.isActive}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingService}
                  onClick={() => setServiceModalOpen(false)}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingService}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
                >
                  {savingService ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {categoryModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <button
            type="button"
            className="absolute inset-0"
            onClick={() => !savingCategory && setCategoryModalOpen(false)}
            aria-label="Close modal"
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <h4 className="text-lg font-semibold text-zinc-100">
              {editingCategory ? 'Edit category' : 'Add category'}
            </h4>
            <form className="mt-4 space-y-4" onSubmit={onSaveCategory}>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Name</label>
                <input
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                  required
                  maxLength={160}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-200">
                <input
                  type="checkbox"
                  checked={categoryForm.isActive}
                  onChange={(e) =>
                    setCategoryForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingCategory}
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
                >
                  {savingCategory ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

