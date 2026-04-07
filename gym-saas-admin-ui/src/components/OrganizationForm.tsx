import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { checkOrganizationSlugAvailability } from '../services/organizationService';
import type { Category, Organization } from '../types/api';

export const SUBSCRIPTION_PLAN_OPTIONS = [
  'Free',
  'Starter',
  'Pro',
  'Enterprise',
] as const;

export type OrganizationFormMode = 'create' | 'edit';

export type OrganizationFormSubmitValues = {
  name: string;
  slug: string;
  email: string;
  phone: string;
  categoryId: string;
  subscriptionPlan: string;
  isActive: boolean;
};

export type OrganizationFormProps = {
  mode: OrganizationFormMode;
  categories: Category[];
  saving: boolean;
  organization?: Organization | null;
  onSubmit: (values: OrganizationFormSubmitValues) => void | Promise<void>;
  onCancel: () => void;
  onDelete?: (id: string) => void;
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function OrganizationForm({
  mode,
  categories,
  saving,
  organization,
  onSubmit,
  onCancel,
  onDelete,
}: OrganizationFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subscriptionPlan, setSubscriptionPlan] = useState<string>('Free');
  const [isActive, setIsActive] = useState(true);
  const [slugState, setSlugState] = useState<{
    checking: boolean;
    available: boolean | null;
    suggested: string;
  }>({ checking: false, available: null, suggested: '' });

  useEffect(() => {
    if (mode !== 'edit' || !organization) return;
    setName(organization.name);
    setSlug(organization.slug);
    setSlugTouched(true);
    setEmail(organization.email ?? '');
    setPhone(organization.phone ?? '');
    setCategoryId(organization.categoryId ?? '');
    setSubscriptionPlan(organization.subscriptionPlan ?? 'Free');
    setIsActive(organization.isActive !== false);
  }, [mode, organization]);

  useEffect(() => {
    if (mode !== 'create') return;
    if (slugTouched) return;
    setSlug(slugify(name));
  }, [mode, name, slugTouched]);

  useEffect(() => {
    if (mode !== 'create') return;
    const s = slug.trim();
    if (!s) {
      setSlugState({ checking: false, available: null, suggested: '' });
      return;
    }
    const timer = window.setTimeout(async () => {
      setSlugState((p) => ({ ...p, checking: true }));
      try {
        const result = await checkOrganizationSlugAvailability(s);
        setSlugState({
          checking: false,
          available: result.available,
          suggested: result.suggestedSlug,
        });
      } catch {
        setSlugState({ checking: false, available: null, suggested: '' });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [mode, slug]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void onSubmit({
      name: name.trim(),
      slug: slug.trim(),
      email: email.trim(),
      phone: phone.trim(),
      categoryId,
      subscriptionPlan,
      isActive,
    });
  }

  const title =
    mode === 'create'
      ? t('systemOrganizations.formTitleCreate')
      : t('systemOrganizations.formTitleEdit');

  return (
    <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
      <div className="md:col-span-2">
        <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
      </div>

      <Field label={t('systemOrganizations.formName')}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
          required
        />
      </Field>

      <div>
        <Field label={t('systemOrganizations.formSlug')}>
          <input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
            required
          />
        </Field>
        {mode === 'create' ? (
          <>
            <p className="mt-1 text-xs text-zinc-500">
              {t('systemOrganizations.formSlugHint')}
            </p>
            <div className="mt-1 text-xs">
              {slugState.checking ? (
                <span className="text-zinc-400">
                  {t('systemOrganizations.slugChecking')}
                </span>
              ) : slugState.available === true ? (
                <span className="text-emerald-400">
                  {t('systemOrganizations.slugAvailable')}
                </span>
              ) : slugState.available === false ? (
                <span className="text-red-300">
                  {t('systemOrganizations.slugTaken', {
                    suggested: slugState.suggested,
                  })}
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <Field label={t('systemOrganizations.formEmail')}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
        />
      </Field>

      <Field label={t('systemOrganizations.formPhone')}>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
        />
      </Field>

      <Field label={t('systemOrganizations.formCategory')} className="md:col-span-2">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
          required={mode === 'create'}
        >
          {mode === 'create' ? (
            <option value="" disabled>
              {t('systemOrganizations.formCategoryPlaceholder')}
            </option>
          ) : (
            <option value="">{t('systemOrganizations.formCategoryNone')}</option>
          )}
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('systemOrganizations.formPlan')}>
        <select
          value={subscriptionPlan}
          onChange={(e) => setSubscriptionPlan(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
        >
          {SUBSCRIPTION_PLAN_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>

      {mode === 'edit' ? (
        <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-sm text-zinc-300 md:col-span-2">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-zinc-600 bg-zinc-900 text-accent focus:ring-accent/40"
          />
          {t('systemOrganizations.formOrgActive')}
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 md:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
        >
          {saving
            ? t('systemOrganizations.formSaving')
            : mode === 'create'
              ? t('systemOrganizations.formSubmitCreate')
              : t('systemOrganizations.formSubmitSave')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
        >
          {t('systemOrganizations.formCancel')}
        </button>
        {mode === 'edit' && organization && onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(organization.id)}
            className="ml-auto rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200 hover:bg-red-500/20"
          >
            {t('systemOrganizations.formDelete')}
          </button>
        ) : null}
      </div>
    </form>
  );
}

function Field({
  label,
  children,
  className = '',
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs text-zinc-400">{label}</label>
      {children}
    </div>
  );
}
