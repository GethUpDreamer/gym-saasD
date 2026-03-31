import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Athlete } from '../types/api';
import { fetchAthletes } from '../services/athletes.service';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../auth/auth-context';

type TabKey = 'personal' | 'fitness' | 'medical' | 'performance' | 'badges';

interface EditFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  category: string;
  level: string;
  status: string;
  medicalNotes: string;
}

function buildEditPayload(form: EditFormState) {
  const payload: Record<string, unknown> = {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    phone: form.phone.trim(),
    category: form.category.trim(),
    level: form.level,
    status: form.status,
  };
  const email = form.email.trim();
  payload.email = email || null;
  const notes = form.medicalNotes.trim();
  payload.medicalNotes = notes || null;
  return payload;
}

export default function AthleteProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole('ADMIN') || hasRole('COACH');

  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('personal');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchAthletes();
        const found = list.find((a) => a.id === id);
        if (!cancelled) {
          if (!found) {
            setError('Athlete not found.');
          } else {
            setAthlete(found);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Failed to load athlete profile.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  function openEdit() {
    if (!athlete) return;
    setEditForm({
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      email: athlete.email ?? '',
      phone: athlete.phone,
      category: athlete.category,
      level: athlete.level,
      status: athlete.status,
      medicalNotes: athlete.medicalNotes ?? '',
    });
    setEditOpen(true);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !editForm) return;
    setSaving(true);
    setError(null);
    try {
      const payload = buildEditPayload(editForm);
      const res = await api.patch<Athlete>(`/athletes/${id}`, payload);
      setAthlete(res.data);
      setEditOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update athlete.'));
    } finally {
      setSaving(false);
    }
  }

  if (!id) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
        Invalid athlete id.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <div className="h-64 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
        <div className="space-y-3">
          <div className="h-12 animate-pulse rounded-lg bg-zinc-900/60" />
          <div className="h-64 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
        {error}
      </div>
    );
  }

  if (!athlete) {
    return null;
  }

  const fullName = `${athlete.firstName} ${athlete.lastName}`;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate('/athletes')}
        className="inline-flex items-center text-xs font-medium text-zinc-400 hover:text-zinc-200"
      >
        ← Back to athletes
      </button>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        {/* Left: profile card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-28 w-28 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-3xl font-semibold text-zinc-100">
              {athlete.firstName.charAt(0)}
              {athlete.lastName.charAt(0)}
            </div>
            <h2 className="mt-4 text-lg font-semibold text-zinc-50">
              {fullName}
            </h2>
            <p className="mt-1 text-xs uppercase tracking-wide text-zinc-500">
              {athlete.category}
            </p>
          </div>

          <div className="mt-6 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Level</span>
              <span className="font-medium text-zinc-100">{athlete.level}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Status</span>
              <span
                className={
                  athlete.status === 'ACTIVE'
                    ? 'rounded-full bg-soft/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-soft'
                    : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-zinc-400'
                }
              >
                {athlete.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Phone</span>
              <span className="font-medium text-zinc-100">{athlete.phone}</span>
            </div>
            {athlete.email ? (
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Email</span>
                <span className="truncate text-right text-zinc-100">
                  {athlete.email}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Joined</span>
              <span className="text-zinc-100">
                {new Date(athlete.joinDate).toLocaleDateString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!canEdit}
            onClick={openEdit}
            className="mt-6 w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Edit profile
          </button>

          <div className="mt-6 rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 p-3 text-xs text-zinc-500">
            Future: upload athlete photo and show more visual stats here.
          </div>
        </div>

        {/* Right: tabs + content */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70">
          <div className="border-b border-zinc-800 px-4 pt-3">
            <div className="flex flex-wrap gap-1">
              {[
                { key: 'personal', label: 'Personal Info' },
                { key: 'fitness', label: 'Fitness Info' },
                { key: 'medical', label: 'Medical Info' },
                { key: 'performance', label: 'Performance History' },
                { key: 'badges', label: 'Badges' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as TabKey)}
                  className={
                    'rounded-t-lg px-3 py-2 text-xs font-medium ' +
                    (activeTab === tab.key
                      ? 'bg-zinc-900 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-100')
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 p-6 text-sm text-zinc-100">
            {activeTab === 'personal' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Personal information
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Full name" value={fullName} />
                  <Field
                    label="Gender"
                    value={athlete.gender || '—'}
                  />
                  <Field
                    label="Date of birth"
                    value={new Date(athlete.dateOfBirth).toLocaleDateString()}
                  />
                  <Field
                    label="Category"
                    value={athlete.category}
                  />
                </div>
              </div>
            )}

            {activeTab === 'fitness' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Fitness profile
                </h3>
                <p className="text-sm text-zinc-400">
                  This section will show training focus, goals, and progress charts over time.
                </p>
                <div className="mt-3 h-40 rounded-lg border border-dashed border-zinc-800 bg-zinc-950/80" />
              </div>
            )}

            {activeTab === 'medical' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Medical information
                </h3>
                <p className="text-sm text-zinc-400">
                  Notes from onboarding, injuries, and any important medical alerts.
                </p>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 text-sm text-zinc-200">
                  {athlete.medicalNotes && athlete.medicalNotes.trim().length > 0
                    ? athlete.medicalNotes
                    : 'No medical notes recorded yet.'}
                </div>
              </div>
            )}

            {activeTab === 'performance' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Performance history
                </h3>
                <p className="text-sm text-zinc-400">
                  This panel will host performance charts (e.g. lifting max, conditioning tests)
                  and time series from the Performance module.
                </p>
                <div className="mt-3 h-48 rounded-lg border border-dashed border-zinc-800 bg-zinc-950/80" />
              </div>
            )}

            {activeTab === 'badges' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Badges & achievements
                </h3>
                <p className="text-sm text-zinc-400">
                  Connects to the Badges & Performance module to show earned badges and rankings.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
                    No badges assigned yet.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {editOpen && editForm ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-950 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">
                Edit athlete
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                Close
              </button>
            </div>
            <form className="space-y-4" onSubmit={onSave}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="First name"
                  value={editForm.firstName}
                  onChange={(v) => setEditForm((p) => p && { ...p, firstName: v })}
                />
                <Input
                  label="Last name"
                  value={editForm.lastName}
                  onChange={(v) => setEditForm((p) => p && { ...p, lastName: v })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Email"
                  type="email"
                  value={editForm.email}
                  onChange={(v) => setEditForm((p) => p && { ...p, email: v })}
                />
                <Input
                  label="Phone"
                  value={editForm.phone}
                  onChange={(v) => setEditForm((p) => p && { ...p, phone: v })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Category"
                  value={editForm.category}
                  onChange={(v) => setEditForm((p) => p && { ...p, category: v })}
                />
                <Select
                  label="Level"
                  value={editForm.level}
                  onChange={(v) => setEditForm((p) => p && { ...p, level: v })}
                  options={['BEGINNER', 'INTERMEDIATE', 'ADVANCED']}
                />
                <Select
                  label="Status"
                  value={editForm.status}
                  onChange={(v) => setEditForm((p) => p && { ...p, status: v })}
                  options={['ACTIVE', 'INACTIVE']}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Medical notes
                </label>
                <textarea
                  rows={3}
                  value={editForm.medicalNotes}
                  onChange={(e) =>
                    setEditForm((p) => p && { ...p, medicalNotes: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-2 w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className="text-sm text-zinc-100">{value}</div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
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

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-zinc-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

