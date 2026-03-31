import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  AthleteLevel,
  AthleteStatus,
  CreateAthletePayload,
  Gender,
} from '../types/api';
import { createAthlete } from '../services/athletes.service';
import { getApiErrorMessage } from '../services/api';
import { notifyError, notifySuccess, notifyWarning } from '../services/notification.service';

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const inputClass =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2';
const labelClass = 'mb-1 block text-xs text-zinc-400';

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function AddAthleteModal({ open, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1990-01-01');
  const [gender, setGender] = useState<Gender>('MALE');
  const [joinDate, setJoinDate] = useState(todayIsoDate());
  const [level, setLevel] = useState<AthleteLevel>('BEGINNER');
  const [status, setStatus] = useState<AthleteStatus>('ACTIVE');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function reset() {
    setFirstName('');
    setLastName('');
    setPhone('');
    setCategory('');
    setEmail('');
    setDateOfBirth('1990-01-01');
    setJoinDate(todayIsoDate());
    setLevel('BEGINNER');
    setStatus('ACTIVE');
    setMedicalNotes('');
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
    if (!firstName.trim() || !lastName.trim()) {
      notifyWarning(t('notifications.warning.requiredName'));
      return;
    }
    setError(null);
    setSubmitting(true);
    const payload: CreateAthletePayload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      category: category.trim(),
      dateOfBirth,
      gender,
      joinDate,
      level,
      status,
    };
    if (email.trim()) payload.email = email.trim().toLowerCase();
    if (medicalNotes.trim()) payload.medicalNotes = medicalNotes.trim();

    try {
      await createAthlete(payload);
      notifySuccess(t('notifications.success.athleteCreated'));
      reset();
      onCreated();
      onClose();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        t('notifications.error.athleteCreate'),
      );
      setError(message);
      notifyError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-athlete-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close modal"
        onClick={handleClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="add-athlete-title" className="text-lg font-semibold text-zinc-100">
            Add athlete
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
        <p className="mt-1 text-sm text-zinc-500">
          Required fields match the gym backend (multi-tenant).
        </p>

        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          {error ? (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>First name</label>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Last name</label>
              <input
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Phone</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
              maxLength={32}
            />
          </div>

          <div>
            <label className={labelClass}>Category</label>
            <input
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
              placeholder="e.g. fitness, boxing"
              maxLength={64}
            />
          </div>

          <div>
            <label className={labelClass}>Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Date of birth</label>
              <input
                required
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Join date</label>
              <input
                required
                type="date"
                value={joinDate}
                onChange={(e) => setJoinDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className={inputClass}
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
                <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as AthleteLevel)}
                className={inputClass}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AthleteStatus)}
                className={inputClass}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Medical notes (optional)</label>
            <textarea
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              className={`${inputClass} min-h-[72px] resize-y`}
              maxLength={8000}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Create athlete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
