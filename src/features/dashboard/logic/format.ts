import type { ISODate } from '@shared/types';
import { format } from 'date-fns';
import { nb } from 'date-fns/locale';
import { toDate } from '@/lib/date';

/** "20. mai", "1. des." */
export function formatDayMonth(date: ISODate): string {
  return format(toDate(date), 'd. MMM', { locale: nb });
}

/** "20. mai", "12.–16. okt.", "21. des.–1. jan." */
export function formatDateRange(start: ISODate, end: ISODate): string {
  if (start === end) return formatDayMonth(start);
  if (start.slice(0, 7) === end.slice(0, 7)) return `${Number(start.slice(8, 10))}.–${formatDayMonth(end)}`;
  return `${formatDayMonth(start)}–${formatDayMonth(end)}`;
}
