import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Athlete, OrgAthleteCategory, Payment, Subscription } from '../types/api';
import { fetchAthleteById } from '../services/athletes.service';
import { fetchAthleteCategories } from '../services/athlete-categories-catalog.service';
import {
  createPayment,
  fetchPayments,
  updatePaymentNextDate,
} from '../services/payments.service';
import { fetchSubscriptions } from '../services/subscriptions.service';
import { api, getApiErrorMessage } from '../services/api';
import { OrgPermission } from '../auth/permissions';
import { useAuth } from '../auth/auth-context';
import { notifyError, notifySuccess } from '../services/notification.service';
import { ManualCashPaymentForm } from '../components/ManualCashPaymentForm';
import {
  athletePaymentDueStatus,
  utcCalendarDaysUntilDue,
} from '../utils/due-payment';

type TabKey =
  | 'personal'
  | 'subscription'
  | 'fitness'
  | 'medical'
  | 'performance'
  | 'badges';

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
  const { t } = useTranslation();
  const { hasRole, hasPermission, permissionsLoading } = useAuth();
  const canEdit = hasRole('ADMIN') || hasRole('COACH');

  const canViewPaymentSchedule = useMemo(() => {
    if (permissionsLoading) return false;
    return (
      hasPermission(OrgPermission.PAYMENT_VIEW_SCHEDULE) ||
      hasPermission(OrgPermission.PAYMENT_MANAGE)
    );
  }, [permissionsLoading, hasPermission]);

  const canEditNextPaymentDate = useMemo(
    () =>
      hasPermission(OrgPermission.PAYMENT_EDIT_NEXT_PAYMENT) ||
      hasPermission(OrgPermission.PAYMENT_MANAGE),
    [hasPermission],
  );

  const canManagePayments = useMemo(() => {
    if (permissionsLoading) return false;
    return hasPermission(OrgPermission.PAYMENT_MANAGE);
  }, [permissionsLoading, hasPermission]);

  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [categoryCatalog, setCategoryCatalog] = useState<OrgAthleteCategory[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('personal');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [nextPaymentDraft, setNextPaymentDraft] = useState('');
  const [savingNextPayment, setSavingNextPayment] = useState(false);

  const [addPayMonths, setAddPayMonths] = useState(1);
  const [addPayPaid, setAddPayPaid] = useState('');
  const [addPayStart, setAddPayStart] = useState('');
  const [addPayEnd, setAddPayEnd] = useState('');
  const [addPayPaymentDate, setAddPayPaymentDate] = useState('');
  const [addPayNote, setAddPayNote] = useState('');
  const [savingAddPayment, setSavingAddPayment] = useState(false);
  const [showPersonalCashForm, setShowPersonalCashForm] = useState(false);

  const paymentsSorted = useMemo(() => {
    return [...payments].sort(
      (a, b) =>
        new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime(),
    );
  }, [payments]);

  const latestPayment = paymentsSorted[0] ?? null;

  const monthlyTotal = useMemo(() => {
    if (!subscription?.subscriptionServices?.length) return 0;
    return subscription.subscriptionServices.reduce(
      (sum, ss) => sum + Number(ss.service?.price ?? 0),
      0,
    );
  }, [subscription]);

  const nextDueYmd = useMemo(() => {
    if (latestPayment?.endDate) return latestPayment.endDate.slice(0, 10);
    if (subscription?.endDate) return subscription.endDate.slice(0, 10);
    return null;
  }, [latestPayment?.endDate, subscription?.endDate]);

  const paymentDueStatus = nextDueYmd ? athletePaymentDueStatus(nextDueYmd) : null;
  const outstandingAmount = latestPayment
    ? Number(latestPayment.remainingAmount)
    : 0;
  const daysUntilDue = nextDueYmd ? utcCalendarDaysUntilDue(nextDueYmd) : null;

  const subscriptionHasServices =
    !!subscription?.subscriptionServices &&
    subscription.subscriptionServices.length > 0;

  const needsPaymentAttention = useMemo(() => {
    if (!canViewPaymentSchedule || athlete?.status !== 'ACTIVE') return false;
    if (paymentDueStatus !== null) return true;
    if (outstandingAmount > 0) return true;
    return payments.length === 0 && subscriptionHasServices;
  }, [
    canViewPaymentSchedule,
    athlete?.status,
    paymentDueStatus,
    outstandingAmount,
    payments.length,
    subscriptionHasServices,
  ]);

  React.useEffect(() => {
    if (latestPayment) {
      setNextPaymentDraft(latestPayment.endDate.slice(0, 10));
    } else {
      setNextPaymentDraft('');
    }
  }, [latestPayment?.id, latestPayment?.endDate]);

  useEffect(() => {
    if (!athlete || !canViewPaymentSchedule) return;
    const start =
      latestPayment?.endDate?.slice(0, 10) ??
      subscription?.startDate?.slice(0, 10) ??
      athlete.joinDate.slice(0, 10);
    setAddPayStart(start);
    setAddPayEnd('');
    setAddPayMonths(1);
    setAddPayPaymentDate(todayIsoDate());
    if (monthlyTotal > 0) {
      setAddPayPaid((monthlyTotal * 1).toFixed(2));
    } else {
      setAddPayPaid('');
    }
  }, [
    athlete?.id,
    athlete?.joinDate,
    latestPayment?.id,
    latestPayment?.endDate,
    subscription?.id,
    subscription?.startDate,
    canViewPaymentSchedule,
    monthlyTotal,
  ]);

  const editCategoryNames = useMemo(() => {
    const names = new Set(categoryCatalog.map((c) => c.name));
    if (editForm?.category) names.add(editForm.category);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [categoryCatalog, editForm?.category]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setSubscription(null);
      setPayments([]);
      setCategoryCatalog([]);
      try {
        const found = await fetchAthleteById(id);
        if (cancelled) return;
        setAthlete(found);

        const cats = await fetchAthleteCategories({ activeOnly: true }).catch(
          () => [],
        );
        if (cancelled) return;
        setCategoryCatalog(cats);

        if (canViewPaymentSchedule) {
          const pays = await fetchPayments({ athleteId: id }).catch(() => []);
          if (!cancelled) setPayments(pays);
        } else if (!cancelled) {
          setPayments([]);
        }

        try {
          const subs = await fetchSubscriptions({ athleteId: id });
          if (!cancelled) setSubscription(subs[0] ?? null);
        } catch {
          if (!cancelled) setSubscription(null);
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
  }, [id, canViewPaymentSchedule]);

  async function saveNextPaymentDate() {
    if (!id || !latestPayment || !nextPaymentDraft.trim()) return;
    setSavingNextPayment(true);
    setError(null);
    try {
      await updatePaymentNextDate(latestPayment.id, nextPaymentDraft.trim());
      const pays = await fetchPayments({ athleteId: id });
      setPayments(pays);
      notifySuccess('Next payment date updated');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not update next payment date.');
      setError(msg);
      notifyError(msg);
    } finally {
      setSavingNextPayment(false);
    }
  }

  async function submitManualPayment() {
    if (!id || !athlete) return;
    if (!subscriptionHasServices) {
      notifyError('Add a subscription with at least one service before recording a payment.');
      return;
    }
    const paidNum = Number.parseFloat(addPayPaid);
    if (!Number.isFinite(paidNum) || paidNum < 0) {
      notifyError('Enter a valid paid amount (0 or more).');
      return;
    }
    if (!addPayStart.trim()) {
      notifyError('Select a period start date.');
      return;
    }
    if (addPayEnd.trim() && addPayEnd.trim() < addPayStart.trim()) {
      notifyError('Period end must be on or after period start.');
      return;
    }
    const payDate = addPayPaymentDate.trim() || todayIsoDate();
    setSavingAddPayment(true);
    try {
      await createPayment({
        athleteId: id,
        months: addPayMonths,
        paidAmount: paidNum,
        paymentDate: payDate,
        startDate: addPayStart.trim(),
        ...(addPayEnd.trim() ? { endDate: addPayEnd.trim() } : {}),
        ...(addPayNote.trim() ? { note: addPayNote.trim() } : {}),
      });
      const pays = await fetchPayments({ athleteId: id });
      setPayments(pays);
      setAddPayNote('');
      setShowPersonalCashForm(false);
      notifySuccess('Cash payment recorded');
    } catch (err) {
      notifyError(getApiErrorMessage(err, 'Could not record payment.'));
    } finally {
      setSavingAddPayment(false);
    }
  }

  function handlePayMonthsChange(months: number) {
    setAddPayMonths(months);
    if (monthlyTotal > 0) {
      setAddPayPaid((monthlyTotal * months).toFixed(2));
    }
  }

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
    if (!editForm.category.trim()) {
      setError('Select a category.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = buildEditPayload(editForm);
      const res = await api.patch<Athlete>(`/org/athletes/${id}`, payload);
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
        onClick={() => navigate('/org/athletes')}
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
            {subscription?.subscriptionServices &&
            subscription.subscriptionServices.length > 0 ? (
              <p className="mt-2 max-w-full px-1 text-xs leading-relaxed text-zinc-400">
                {subscription.subscriptionServices
                  .map((ss) => ss.service?.name)
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            ) : null}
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
            {canViewPaymentSchedule && latestPayment ? (
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Next payment</span>
                <span className="text-zinc-100">
                  {new Date(latestPayment.endDate).toLocaleDateString()}
                </span>
              </div>
            ) : null}
            {canViewPaymentSchedule &&
            latestPayment &&
            Number(latestPayment.remainingAmount) > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Outstanding</span>
                <span className="font-medium text-amber-200/90">
                  ${Number(latestPayment.remainingAmount).toFixed(2)}
                </span>
              </div>
            ) : null}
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
                { key: 'subscription', label: 'Subscription & billing' },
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
              <div className="space-y-4">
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
                    <Field
                      label="Phone"
                      value={athlete.phone || '—'}
                    />
                    <Field
                      label="Email"
                      value={athlete.email?.trim() ? athlete.email : '—'}
                    />
                  </div>
                </div>

                {needsPaymentAttention ? (
                  <div
                    className={
                      paymentDueStatus === 'EXPIRED'
                        ? 'rounded-lg border border-red-500/40 bg-red-500/10 p-4'
                        : 'rounded-lg border border-amber-500/40 bg-amber-500/10 p-4'
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p
                          className={
                            paymentDueStatus === 'EXPIRED'
                              ? 'text-sm font-semibold text-red-200'
                              : 'text-sm font-semibold text-amber-100'
                          }
                        >
                          {paymentDueStatus === 'EXPIRED'
                            ? t('dashboard.paymentStatusExpired')
                            : paymentDueStatus === 'EXPIRING_SOON'
                              ? t('dashboard.paymentStatusExpiringSoon')
                              : outstandingAmount > 0
                                ? 'Outstanding balance'
                                : 'Payment not recorded'}
                        </p>
                        {nextDueYmd ? (
                          <p className="mt-1 text-sm text-zinc-300">
                            Next payment:{' '}
                            <span className="font-medium tabular-nums">
                              {new Date(`${nextDueYmd}T12:00:00.000Z`).toLocaleDateString()}
                            </span>
                            {daysUntilDue !== null && paymentDueStatus ? (
                              <span className="ml-2 text-xs text-zinc-400">
                                (
                                {paymentDueStatus === 'EXPIRED'
                                  ? daysUntilDue < 0
                                    ? t('dashboard.dueRelativeOverdue', {
                                        count: Math.abs(daysUntilDue),
                                      })
                                    : t('dashboard.duePassed')
                                  : daysUntilDue === 0
                                    ? t('dashboard.dueRelativeToday')
                                    : t('dashboard.dueRelativeSoon', {
                                        count: daysUntilDue,
                                      })}
                                )
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                        {outstandingAmount > 0 ? (
                          <p className="mt-1 text-sm text-amber-100/90">
                            ${outstandingAmount.toFixed(2)} still owed on the latest payment.
                          </p>
                        ) : payments.length === 0 && subscriptionHasServices ? (
                          <p className="mt-1 text-sm text-zinc-400">
                            No payment has been recorded yet for this athlete.
                          </p>
                        ) : null}
                      </div>
                      {canManagePayments && subscriptionHasServices ? (
                        <button
                          type="button"
                          onClick={() => setShowPersonalCashForm((v) => !v)}
                          className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:brightness-110"
                        >
                          {showPersonalCashForm ? 'Hide form' : 'Record cash payment'}
                        </button>
                      ) : null}
                    </div>
                    {canManagePayments && subscriptionHasServices && showPersonalCashForm ? (
                      <div className="mt-4 border-t border-zinc-700/50 pt-4">
                        <ManualCashPaymentForm
                          title="Record cash payment"
                          months={addPayMonths}
                          paid={addPayPaid}
                          paymentDate={addPayPaymentDate}
                          start={addPayStart}
                          end={addPayEnd}
                          note={addPayNote}
                          monthlyTotal={monthlyTotal}
                          saving={savingAddPayment}
                          onMonthsChange={handlePayMonthsChange}
                          onPaidChange={setAddPayPaid}
                          onPaymentDateChange={setAddPayPaymentDate}
                          onStartChange={setAddPayStart}
                          onEndChange={setAddPayEnd}
                          onNoteChange={setAddPayNote}
                          onSubmit={() => void submitManualPayment()}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === 'subscription' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Subscription &amp; billing
                </h3>

                {!subscription ? (
                  <p className="text-sm text-zinc-500">
                    No subscription on file. Assign services when adding an athlete or from the
                    subscriptions area.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs uppercase tracking-wide text-zinc-500">
                        Status
                      </span>
                      <span
                        className={
                          subscription.status === 'ACTIVE'
                            ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300'
                            : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400'
                        }
                      >
                        {subscription.status}
                      </span>
                    </div>

                    <div>
                      <div className="mb-2 text-xs uppercase tracking-wide text-zinc-500">
                        Services
                      </div>
                      {subscription.subscriptionServices &&
                      subscription.subscriptionServices.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {subscription.subscriptionServices.map((ss) => (
                            <span
                              key={ss.id}
                              className="inline-flex rounded-full border border-zinc-700 bg-zinc-900/90 px-2.5 py-1 text-xs text-zinc-200"
                            >
                              {ss.service?.name ?? '—'}
                              {ss.service?.price != null ? (
                                <span className="ml-1 text-zinc-500">
                                  (${Number(ss.service.price).toFixed(2)}/mo)
                                </span>
                              ) : null}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-zinc-500">No services linked.</p>
                      )}
                    </div>

                    {(subscription.startDate || subscription.endDate) && (
                      <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                        {subscription.startDate ? (
                          <Field
                            label="Subscription start"
                            value={new Date(
                              subscription.startDate,
                            ).toLocaleDateString()}
                          />
                        ) : null}
                        {subscription.endDate ? (
                          <Field
                            label="Subscription end"
                            value={new Date(subscription.endDate).toLocaleDateString()}
                          />
                        ) : null}
                      </div>
                    )}
                  </div>
                )}

                <div className="border-t border-zinc-800 pt-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Payments
                  </h4>
                  {!canViewPaymentSchedule ? (
                    <p className="text-sm text-zinc-500">
                      You don&apos;t have permission to view payment schedule or next payment
                      dates.
                    </p>
                  ) : null}
                  {canViewPaymentSchedule &&
                  latestPayment &&
                  canEditNextPaymentDate ? (
                    <div className="mb-4 rounded-lg border border-zinc-800 bg-zinc-950/80 p-3">
                      <div className="text-xs font-medium text-zinc-400">
                        Edit next payment date (latest payment)
                      </div>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                        <div className="min-w-0 flex-1">
                          <label className="mb-1 block text-xs text-zinc-500">
                            Next payment date
                          </label>
                          <input
                            type="date"
                            value={nextPaymentDraft}
                            onChange={(e) => setNextPaymentDraft(e.target.value)}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={
                            savingNextPayment ||
                            !nextPaymentDraft ||
                            nextPaymentDraft === latestPayment.endDate.slice(0, 10)
                          }
                          onClick={() => void saveNextPaymentDate()}
                          className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-50"
                        >
                          {savingNextPayment ? 'Saving…' : 'Save date'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {canViewPaymentSchedule && paymentsSorted.length === 0 ? (
                    <div className="space-y-3">
                      <p className="text-sm text-zinc-500">
                        No payments recorded yet.
                      </p>
                      {canManagePayments && subscriptionHasServices ? (
                        <ManualCashPaymentForm
                          title="Add first cash payment"
                          months={addPayMonths}
                          paid={addPayPaid}
                          paymentDate={addPayPaymentDate}
                          start={addPayStart}
                          end={addPayEnd}
                          note={addPayNote}
                          monthlyTotal={monthlyTotal}
                          saving={savingAddPayment}
                          onMonthsChange={handlePayMonthsChange}
                          onPaidChange={setAddPayPaid}
                          onPaymentDateChange={setAddPayPaymentDate}
                          onStartChange={setAddPayStart}
                          onEndChange={setAddPayEnd}
                          onNoteChange={setAddPayNote}
                          onSubmit={() => void submitManualPayment()}
                        />
                      ) : null}
                      {canManagePayments && !subscriptionHasServices ? (
                        <p className="text-sm text-zinc-500">
                          Link this athlete to a subscription with at least one service before
                          recording payments. You can do that from{' '}
                          <button
                            type="button"
                            onClick={() => navigate('/subscriptions')}
                            className="font-medium text-accent underline-offset-2 hover:underline"
                          >
                            Subscriptions
                          </button>
                          .
                        </p>
                      ) : null}
                      {!canManagePayments ? (
                        <p className="text-xs text-zinc-600">
                          Recording payments requires the payment management permission.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {canViewPaymentSchedule && paymentsSorted.length > 0 ? (
                    <div className="space-y-4">
                    <div className="overflow-x-auto rounded-lg border border-zinc-800">
                      <table className="min-w-full text-left text-xs text-zinc-300">
                        <thead className="bg-zinc-900/80 text-zinc-500">
                          <tr>
                            <th className="px-3 py-2 font-medium">Paid on</th>
                            <th className="px-3 py-2 font-medium">Period</th>
                            <th className="px-3 py-2 font-medium">Next payment</th>
                            <th className="px-3 py-2 font-medium">Months</th>
                            <th className="px-3 py-2 font-medium">Total</th>
                            <th className="px-3 py-2 font-medium">Paid</th>
                            <th className="px-3 py-2 font-medium">Remaining</th>
                            <th className="px-3 py-2 font-medium">Method</th>
                            <th className="px-3 py-2 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paymentsSorted.map((p) => (
                            <tr
                              key={p.id}
                              className="border-t border-zinc-800/80 bg-zinc-950/50"
                            >
                              <td className="whitespace-nowrap px-3 py-2">
                                {new Date(p.paymentDate).toLocaleDateString()}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2">
                                {new Date(p.startDate).toLocaleDateString()} –{' '}
                                {new Date(p.endDate).toLocaleDateString()}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-zinc-200">
                                {new Date(p.endDate).toLocaleDateString()}
                              </td>
                              <td className="px-3 py-2">{p.months}</td>
                              <td className="px-3 py-2">
                                ${Number(p.totalAmount).toFixed(2)}
                              </td>
                              <td className="px-3 py-2">
                                ${Number(p.paidAmount).toFixed(2)}
                              </td>
                              <td className="px-3 py-2">
                                ${Number(p.remainingAmount).toFixed(2)}
                              </td>
                              <td className="px-3 py-2 capitalize text-zinc-400">
                                {p.method?.toLowerCase() ?? '—'}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={
                                    p.status === 'PAID'
                                      ? 'text-emerald-400'
                                      : 'text-amber-300'
                                  }
                                >
                                  {p.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {canManagePayments && subscriptionHasServices ? (
                      <ManualCashPaymentForm
                        title="Record new cash payment"
                        months={addPayMonths}
                        paid={addPayPaid}
                        paymentDate={addPayPaymentDate}
                        start={addPayStart}
                        end={addPayEnd}
                        note={addPayNote}
                        monthlyTotal={monthlyTotal}
                        saving={savingAddPayment}
                        onMonthsChange={handlePayMonthsChange}
                        onPaidChange={setAddPayPaid}
                        onPaymentDateChange={setAddPayPaymentDate}
                        onStartChange={setAddPayStart}
                        onEndChange={setAddPayEnd}
                        onNoteChange={setAddPayNote}
                        onSubmit={() => void submitManualPayment()}
                      />
                    ) : null}
                    </div>
                  ) : null}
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
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Category</label>
                  <select
                    required
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm((p) => p && { ...p, category: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                    disabled={editCategoryNames.length === 0}
                  >
                    <option value="">Select a category…</option>
                    {editCategoryNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  {editCategoryNames.length === 0 ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      Add athlete categories in Settings.
                    </p>
                  ) : null}
                </div>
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

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

