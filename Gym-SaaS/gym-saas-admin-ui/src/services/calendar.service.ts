import type { CalendarEvent } from '../types/api';
import { api } from './api';

export async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  const res = await api.get<CalendarEvent[]>('/org/calendar/events');
  return res.data;
}

export async function createCalendarEvent(payload: {
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;
}): Promise<CalendarEvent> {
  const res = await api.post<CalendarEvent>('/org/calendar/events', payload);
  return res.data;
}

export async function updateCalendarEvent(
  id: string,
  payload: Partial<{
    title: string;
    description: string;
    startsAt: string;
    endsAt: string;
  }>,
): Promise<CalendarEvent> {
  const res = await api.patch<CalendarEvent>(
    `/org/calendar/events/${id}`,
    payload,
  );
  return res.data;
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await api.delete(`/org/calendar/events/${id}`);
}
