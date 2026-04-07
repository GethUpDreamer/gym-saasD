import { CalendarEvent } from './entities/calendar-event.entity';

export type CalendarEventRow = CalendarEvent & {
  creatorEmail: string | null;
};
