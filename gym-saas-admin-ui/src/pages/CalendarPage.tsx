import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FullCalendar from '@fullcalendar/react';
import type {
  DateSelectArg,
  EventClickArg,
  EventDropArg,
  EventInput,
} from '@fullcalendar/core';
import type { EventResizeDoneArg } from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import frLocale from '@fullcalendar/core/locales/fr.js';
import arLocale from '@fullcalendar/core/locales/ar.js';
import { useAuth } from '../auth/auth-context';
import { OrgPermission } from '../auth/permissions';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  fetchCalendarEvents,
  updateCalendarEvent,
} from '../services/calendar.service';
import { getApiErrorMessage } from '../services/api';
import type { CalendarEvent } from '../types/api';
import './calendar-fullcalendar.css';

function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function eventTitle(ev: CalendarEvent, canSeeAllUsers: boolean): string {
  if (canSeeAllUsers && ev.creatorEmail) {
    return `${ev.title} · ${ev.creatorEmail}`;
  }
  return ev.title;
}

export default function CalendarPage() {
  const { t, i18n } = useTranslation();
  const { user, loading, permissionsLoading, hasPermission } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  /** `new` = slot picked; `edit` = manage own/org event; `view` = read-only details */
  const [calendarModal, setCalendarModal] = useState<
    null | 'new' | 'edit' | 'view'
  >(null);
  const [viewOnlyEvent, setViewOnlyEvent] = useState<CalendarEvent | null>(
    null,
  );

  const canView = hasPermission(OrgPermission.CALENDAR_VIEW);
  const canManage = hasPermission(OrgPermission.CALENDAR_MANAGE);
  const canSeeAllUsers = useMemo(
    () =>
      hasPermission(OrgPermission.CALENDAR_VIEW_ALL) || user?.role === 'ADMIN',
    [hasPermission, user?.role],
  );

  const fcLocale = useMemo(() => {
    if (i18n.language === 'fr') return frLocale;
    if (i18n.language === 'ar') return arLocale;
    return undefined;
  }, [i18n.language]);

  const reload = useCallback(async () => {
    setEventsLoading(true);
    setLoadError(null);
    try {
      const list = await fetchCalendarEvents();
      setEvents(list);
    } catch (e) {
      setLoadError(getApiErrorMessage(e, t('calendarPage.loadError')));
    } finally {
      setEventsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!loading && !permissionsLoading && canView) {
      void reload();
    }
  }, [loading, permissionsLoading, canView, reload]);

  const canManageEvent = useCallback(
    (ev: CalendarEvent): boolean => {
      if (!canManage) return false;
      if (canSeeAllUsers) return true;
      return ev.createdByUserId === user?.id;
    },
    [canManage, canSeeAllUsers, user?.id],
  );

  const fcEvents: EventInput[] = useMemo(
    () =>
      events.map((ev) => ({
        id: ev.id,
        title: eventTitle(ev, canSeeAllUsers),
        start: ev.startsAt,
        end: ev.endsAt,
        extendedProps: { raw: ev },
        editable: canManageEvent(ev),
        classNames: canManageEvent(ev) ? [] : ['fc-readonly-event'],
      })),
    [events, canSeeAllUsers, canManageEvent],
  );

  const closeCalendarModal = useCallback(() => {
    setCalendarModal(null);
    setViewOnlyEvent(null);
    setTitle('');
    setDescription('');
    setStartsAt('');
    setEndsAt('');
    setEditingId(null);
    setFormError(null);
  }, []);

  function resetForm() {
    setTitle('');
    setDescription('');
    setStartsAt('');
    setEndsAt('');
    setEditingId(null);
    setFormError(null);
  }

  function startEdit(ev: CalendarEvent) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description ?? '');
    setStartsAt(toLocalInputValue(ev.startsAt));
    setEndsAt(toLocalInputValue(ev.endsAt));
    setFormError(null);
  }

  useEffect(() => {
    if (!calendarModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCalendarModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [calendarModal, closeCalendarModal]);

  useEffect(() => {
    if (calendarModal) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
    return undefined;
  }, [calendarModal]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      };
      if (editingId) {
        await updateCalendarEvent(editingId, payload);
      } else {
        await createCalendarEvent(payload);
      }
      closeCalendarModal();
      await reload();
    } catch (err) {
      setFormError(getApiErrorMessage(err, t('calendarPage.saveError')));
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm(t('calendarPage.confirmDelete'))) return;
    setFormError(null);
    try {
      await deleteCalendarEvent(id);
      closeCalendarModal();
      await reload();
    } catch (err) {
      setFormError(getApiErrorMessage(err, t('calendarPage.deleteError')));
    }
  }

  function onEventClick(info: EventClickArg) {
    const raw = info.event.extendedProps.raw as CalendarEvent | undefined;
    if (!raw) return;
    if (canManageEvent(raw)) {
      startEdit(raw);
      setViewOnlyEvent(null);
      setCalendarModal('edit');
    } else {
      resetForm();
      setViewOnlyEvent(raw);
      setCalendarModal('view');
    }
  }

  function onDateSelect(info: DateSelectArg) {
    if (!canManage) return;
    info.view.calendar.unselect();
    setEditingId(null);
    setTitle('');
    setDescription('');
    setViewOnlyEvent(null);
    const start = info.start;
    let endMs: number;
    if (info.allDay && info.end) {
      endMs = info.end.getTime() - 60_000;
    } else if (info.end) {
      endMs = info.end.getTime();
    } else {
      endMs = start.getTime() + 60 * 60_000;
    }
    setStartsAt(toLocalInputValue(start.toISOString()));
    setEndsAt(toLocalInputValue(new Date(endMs).toISOString()));
    setFormError(null);
    setCalendarModal('new');
  }

  async function onEventDrop(info: EventDropArg) {
    const raw = info.event.extendedProps.raw as CalendarEvent | undefined;
    if (!raw || !info.event.start || !info.event.end) {
      info.revert();
      return;
    }
    if (!canManageEvent(raw)) {
      info.revert();
      return;
    }
    try {
      await updateCalendarEvent(raw.id, {
        startsAt: info.event.start.toISOString(),
        endsAt: info.event.end.toISOString(),
      });
      await reload();
    } catch {
      info.revert();
    }
  }

  async function onEventResize(info: EventResizeDoneArg) {
    const raw = info.event.extendedProps.raw as CalendarEvent | undefined;
    if (!raw || !info.event.start || !info.event.end) {
      info.revert();
      return;
    }
    if (!canManageEvent(raw)) {
      info.revert();
      return;
    }
    try {
      await updateCalendarEvent(raw.id, {
        startsAt: info.event.start.toISOString(),
        endsAt: info.event.end.toISOString(),
      });
      await reload();
    } catch {
      info.revert();
    }
  }

  if (user?.role === 'SUPER_ADMIN') {
    return <Navigate to="/system/dashboard" replace />;
  }

  if (!loading && !permissionsLoading && !canView) {
    return <Navigate to="/dashboard" replace />;
  }

  if (loading || permissionsLoading) {
    return (
      <div className="text-zinc-300">{t('calendarPage.loadingAuth')}</div>
    );
  }

  return (
    <div className="space-y-6">

      {loadError ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          {loadError}
        </div>
      ) : null}

      <div className="fc-theme-zinc overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-2 md:p-3">
        {eventsLoading ? (
          <div className="p-8 text-center text-sm text-zinc-400">
            {t('calendarPage.loadingEvents')}
          </div>
        ) : (
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            direction={i18n.dir() as 'ltr' | 'rtl'}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay',
            }}
            locale={fcLocale}
            height="auto"
            contentHeight={640}
            editable={canManage}
            selectable={canManage}
            selectMirror
            dayMaxEvents
            nowIndicator
            weekends
            events={fcEvents}
            eventClick={onEventClick}
            select={onDateSelect}
            eventDrop={onEventDrop}
            eventResize={onEventResize}
            slotMinTime="06:00:00"
            slotMaxTime="22:00:00"
            allDaySlot
            buttonText={{
              today: t('calendarPage.fcToday'),
              month: t('calendarPage.fcMonth'),
              week: t('calendarPage.fcWeek'),
              day: t('calendarPage.fcDay'),
            }}
          />
        )}
      </div>

      {calendarModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="presentation"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            aria-label={t('calendarPage.modalDismiss')}
            onClick={closeCalendarModal}
          />
          <div
            className="relative z-10 w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl ring-1 ring-zinc-800"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-modal-title"
          >
            {calendarModal === 'view' && viewOnlyEvent ? (
              <div className="space-y-4 text-sm">
                <h3
                  id="calendar-modal-title"
                  className="text-base font-semibold text-zinc-100"
                >
                  {viewOnlyEvent.title}
                </h3>
                {viewOnlyEvent.description ? (
                  <p className="text-zinc-400">{viewOnlyEvent.description}</p>
                ) : null}
                <p className="text-zinc-500">
                  {new Date(viewOnlyEvent.startsAt).toLocaleString()} →{' '}
                  {new Date(viewOnlyEvent.endsAt).toLocaleString()}
                </p>
                {canSeeAllUsers && viewOnlyEvent.creatorEmail ? (
                  <p className="text-zinc-500">
                    {t('calendarPage.colOwner')}: {viewOnlyEvent.creatorEmail}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={closeCalendarModal}
                  className="w-full rounded-lg border border-zinc-700 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
                >
                  {t('calendarPage.modalClose')}
                </button>
              </div>
            ) : canManage && (calendarModal === 'new' || calendarModal === 'edit') ? (
              <form onSubmit={onSubmit} className="space-y-3">
                <h3
                  id="calendar-modal-title"
                  className="text-base font-semibold text-zinc-100"
                >
                  {calendarModal === 'edit'
                    ? t('calendarPage.editEvent')
                    : t('calendarPage.newEvent')}
                </h3>
                <p className="text-xs text-zinc-500">
                  {t('calendarPage.modalSlotHint')}
                </p>
                {formError ? (
                  <div className="text-sm text-red-300">{formError}</div>
                ) : null}
                <div className="grid gap-3">
                  <label className="block text-xs text-zinc-400">
                    {t('calendarPage.fieldTitle')}
                    <input
                      value={title}
                      onChange={(x) => setTitle(x.target.value)}
                      required
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    {t('calendarPage.fieldDescription')}
                    <textarea
                      value={description}
                      onChange={(x) => setDescription(x.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    {t('calendarPage.fieldStarts')}
                    <input
                      type="datetime-local"
                      value={startsAt}
                      onChange={(x) => setStartsAt(x.target.value)}
                      required
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    {t('calendarPage.fieldEnds')}
                    <input
                      type="datetime-local"
                      value={endsAt}
                      onChange={(x) => setEndsAt(x.target.value)}
                      required
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
                    />
                  </label>
                </div>
                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:flex-wrap sm:justify-end">
                  <button
                    type="button"
                    onClick={closeCalendarModal}
                    className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
                  >
                    {t('calendarPage.cancel')}
                  </button>
                  {calendarModal === 'edit' && editingId ? (
                    <button
                      type="button"
                      onClick={() => void onDelete(editingId)}
                      className="rounded-lg border border-red-500/50 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10"
                    >
                      {t('calendarPage.delete')}
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
                  >
                    {saving ? t('calendarPage.saving') : t('calendarPage.save')}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-zinc-500">
        {t('calendarPage.fullCalendarCredit')}{' '}
        <a
          href="https://fullcalendar.io/docs/react"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          FullCalendar
        </a>
        {t('calendarPage.fullCalendarCreditAfterLink')}
      </p>
    </div>
  );
}
