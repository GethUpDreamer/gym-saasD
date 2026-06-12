import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  AthleteLevel,
  AthleteStatus,
  CreateAthletePayload,
  Gender,
  OrgAthleteCategory,
} from '../types/api';
import { createAthlete } from '../services/athletes.service';
import { createSubscription } from '../services/subscriptions.service';
import { createPayment } from '../services/payments.service';
import { fetchAthleteCategories } from '../services/athlete-categories-catalog.service';
import { fetchServices, type CatalogService } from '../services/services-catalog.service';
import { getApiErrorMessage } from '../services/api';
import { notifyError, notifySuccess, notifyWarning } from '../services/notification.service';

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Calendar add for YYYY-MM-DD (UTC date parts). */
function addDaysIso(iso: string, days: number): string {
  const [y, mo, da] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, da));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function daysFromStartToEndUtc(startIso: string, endIso: string): number {
  const parse = (s: string) => {
    const [yy, mm, dd] = s.split('-').map(Number);
    return Date.UTC(yy, mm - 1, dd);
  };
  return Math.round((parse(endIso) - parse(startIso)) / (24 * 60 * 60 * 1000));
}

const inputClass =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2';
const dateInputClass = `${inputClass} min-h-[2.5rem] [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:rounded [&::-webkit-calendar-picker-indicator]:p-0.5 [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-datetime-edit-fields-wrapper]:p-0`;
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
  const [athleteCategories, setAthleteCategories] = useState<OrgAthleteCategory[]>(
    [],
  );
  const [services, setServices] = useState<CatalogService[]>([]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [serviceQuery, setServiceQuery] = useState('');
  const [servicePickerOpen, setServicePickerOpen] = useState(false);
  const servicePickerRef = React.useRef<HTMLDivElement>(null);
  const [months, setMonths] = useState(1);
  const [nextPaymentDate, setNextPaymentDate] = useState(() =>
    addDaysIso(todayIsoDate(), 30),
  );
  const [daysFromToday, setDaysFromToday] = useState('30');
  const [paidAmount, setPaidAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const monthlyTotal = React.useMemo(() => {
    return serviceIds.reduce((sum, id) => {
      const s = services.find((x) => x.id === id);
      return sum + (s ? Number(s.price) : 0);
    }, 0);
  }, [serviceIds, services]);

  const totalAmount = monthlyTotal * months;
  const paidNum = parseFloat(String(paidAmount).replace(',', '.')) || 0;
  const remaining = Math.max(0, Number((totalAmount - paidNum).toFixed(2)));

  const availableServices = React.useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    return services
      .filter((s) => !serviceIds.includes(s.id))
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [services, serviceIds, serviceQuery]);

  function addServiceById(id: string) {
    setServiceIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setServiceQuery('');
    setServicePickerOpen(false);
  }

  React.useEffect(() => {
    if (!open) return;
    const t = todayIsoDate();
    setNextPaymentDate(addDaysIso(t, 30));
    setDaysFromToday('30');
    setMonths(1);
    setPaidAmount('');
    setServiceQuery('');
    setServicePickerOpen(false);
    void (async () => {
      try {
        const [svcList, catList] = await Promise.all([
          fetchServices({ activeOnly: true }),
          fetchAthleteCategories({ activeOnly: true }),
        ]);
        setServices(svcList);
        setAthleteCategories(catList);
      } catch {
        setServices([]);
        setAthleteCategories([]);
      }
    })();
  }, [open]);

  React.useEffect(() => {
    if (!open || !servicePickerOpen) return;
    function onDocMouseDown(ev: MouseEvent) {
      const el = servicePickerRef.current;
      if (el && !el.contains(ev.target as Node)) setServicePickerOpen(false);
    }
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, [open, servicePickerOpen]);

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
    setServiceIds([]);
    setServiceQuery('');
    setServicePickerOpen(false);
    setMonths(1);
    setNextPaymentDate(addDaysIso(todayIsoDate(), 30));
    setDaysFromToday('30');
    setPaidAmount('');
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
    if (athleteCategories.length === 0) {
      notifyWarning('Add athlete categories in Settings before creating an athlete.');
      return;
    }
    if (!category.trim()) {
      notifyWarning('Select a category.');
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

    if (serviceIds.length > 0) {
      if (nextPaymentDate < joinDate) {
        notifyWarning('Next payment date must be on or after join date.');
        setSubmitting(false);
        return;
      }
    }

    try {
      const athlete = await createAthlete(payload);
      if (serviceIds.length > 0) {
        await createSubscription({
          athleteId: athlete.id,
          serviceIds,
        });
        try {
          await createPayment({
            athleteId: athlete.id,
            months,
            paidAmount: paidNum,
            paymentDate: todayIsoDate(),
            startDate: joinDate,
            endDate: nextPaymentDate,
          });
        } catch (payErr) {
          const payMsg = getApiErrorMessage(
            payErr,
            'Could not record the initial payment.',
          );
          notifyError(payMsg);
          notifySuccess(t('notifications.success.athleteCreated'));
          reset();
          onCreated();
          onClose();
          return;
        }
      }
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
      <div className="relative z-10 max-h-[90vh] w-[min(calc(100vw-2rem),80rem)] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl">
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

        <form className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-3" onSubmit={onSubmit}>
          {error ? (
            <div className="col-span-full rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <h3 className="col-span-full text-sm font-semibold tracking-wide text-zinc-200">
            Athlete information
          </h3>

          <div className="md:col-span-1">
            <label className={labelClass}>First name</label>
            <input
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass}>Last name</label>
            <input
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass}>Phone</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
              maxLength={32}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass}>Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="md:col-span-1">
            <label className={labelClass} htmlFor="add-athlete-gender">
              Gender
            </label>
            <select
              id="add-athlete-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className={inputClass}
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className={labelClass} htmlFor="add-athlete-dob">
              Date of birth
            </label>
            <input
              id="add-athlete-dob"
              required
              type="date"
              autoComplete="bday"
              max={todayIsoDate()}
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className={dateInputClass}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass} htmlFor="add-athlete-join-date">
              Join Date
            </label>
            <input
              id="add-athlete-join-date"
              required
              type="date"
              max={todayIsoDate()}
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
              className={dateInputClass}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass} htmlFor="add-athlete-category">
              Category
            </label>
            <select
              id="add-athlete-category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
              disabled={athleteCategories.length === 0}
            >
              <option value="">Select a category…</option>
              {athleteCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            {athleteCategories.length === 0 ? (
              <p className="mt-1 text-xs text-zinc-500">
                No categories yet. Add them in Settings → Athlete categories.
              </p>
            ) : null}
          </div>

          <div className="md:col-span-1">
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
          <div className="md:col-span-1">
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

          <div className="col-span-full">
            <label className={labelClass}>Medical notes (optional)</label>
            <textarea
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              className={`${inputClass} min-h-[56px] resize-y`}
              maxLength={8000}
              rows={2}
            />
          </div>

          <h3 className="col-span-full mt-2 border-t border-zinc-800 pt-4 text-sm font-semibold tracking-wide text-zinc-200">
            Subscription &amp; first payment
          </h3>

          <div className="col-span-full">
            <label className={labelClass} id="add-athlete-services-label">
              Services
            </label>
            <div
              ref={servicePickerRef}
              className="relative rounded-lg border border-zinc-800 bg-zinc-950 p-3"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="relative min-w-0 flex-1">
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={servicePickerOpen}
                    aria-controls="add-athlete-service-listbox"
                    aria-labelledby="add-athlete-services-label"
                    aria-autocomplete="list"
                    value={serviceQuery}
                    onChange={(e) => {
                      setServiceQuery(e.target.value);
                      setServicePickerOpen(true);
                    }}
                    onFocus={() => setServicePickerOpen(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setServicePickerOpen(false);
                        return;
                      }
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (availableServices[0]) addServiceById(availableServices[0].id);
                      }
                    }}
                    placeholder="Search services…"
                    className={inputClass}
                    autoComplete="off"
                  />
                  {servicePickerOpen && availableServices.length > 0 ? (
                    <ul
                      id="add-athlete-service-listbox"
                      role="listbox"
                      className="absolute left-0 right-0 z-20 mt-1 max-h-48 overflow-auto rounded-lg border border-zinc-700 bg-zinc-950 py-1 shadow-lg"
                    >
                      {availableServices.map((s) => (
                        <li key={s.id} role="none">
                          <button
                            type="button"
                            role="option"
                            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-900"
                            onMouseDown={(ev) => ev.preventDefault()}
                            onClick={() => addServiceById(s.id)}
                          >
                            <span className="min-w-0 truncate">{s.name}</span>
                            <span className="shrink-0 text-xs text-zinc-500">
                              ${Number(s.price).toFixed(2)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {servicePickerOpen &&
                  availableServices.length === 0 &&
                  serviceQuery.trim() !== '' &&
                  services.length > 0 ? (
                    <p className="absolute left-0 right-0 z-20 mt-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-500 shadow-lg">
                      No matching services.
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={availableServices.length === 0}
                  onClick={() => {
                    if (availableServices[0]) addServiceById(availableServices[0].id);
                  }}
                >
                  Add
                </button>
              </div>

              {serviceIds.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {serviceIds.map((id) => {
                    const s = services.find((x) => x.id === id);
                    if (!s) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/90 pl-2.5 pr-1 py-1 text-xs text-zinc-200"
                      >
                        <span className="truncate">
                          {s.name}{' '}
                          <span className="text-zinc-500">(${Number(s.price).toFixed(2)})</span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${s.name}`}
                          className="shrink-0 rounded-full p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                          onClick={() =>
                            setServiceIds((prev) => prev.filter((x) => x !== id))
                          }
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : services.length > 0 ? (
                <p className="mt-2 text-xs text-zinc-600">No services added yet.</p>
              ) : null}

              {services.length === 0 ? (
                <p className="mt-2 text-xs text-zinc-500">No active services configured in Settings.</p>
              ) : null}
            </div>
          </div>

          <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className={labelClass}>Months billed</label>
              <input
                type="number"
                min={1}
                step={1}
                value={months}
                onChange={(e) => setMonths(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="add-athlete-next-payment">
                Next payment date
              </label>
              <input
                id="add-athlete-next-payment"
                type="date"
                value={nextPaymentDate}
                onChange={(e) => {
                  const v = e.target.value;
                  setNextPaymentDate(v);
                  const d = daysFromStartToEndUtc(todayIsoDate(), v);
                  if (Number.isFinite(d)) setDaysFromToday(String(d));
                }}
                className={dateInputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Days from today</label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="e.g. 30"
                value={daysFromToday}
                onChange={(e) => {
                  const v = e.target.value;
                  setDaysFromToday(v);
                  const n = parseInt(v, 10);
                  if (!Number.isFinite(n) || v.trim() === '') return;
                  setNextPaymentDate(addDaysIso(todayIsoDate(), n));
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Paid amount</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0.00"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Remaining</label>
              <input
                readOnly
                value={remaining.toFixed(2)}
                className={`${inputClass} cursor-not-allowed bg-zinc-900/80 text-zinc-300`}
              />
            </div>
          </div>

          <div className="col-span-full flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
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
