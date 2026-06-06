/**
 * Date helpers for delivery slot dates and order timestamps. All slot dates are
 * stored as `YYYY-MM-DD` strings in the device's local timezone.
 */
import { FirestoreTimestamp } from '../types';

/** Formats a Date to a `YYYY-MM-DD` string. */
export const toDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const todayKey = (): string => toDateKey(new Date());

export const tomorrowKey = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateKey(d);
};

/** Human label for a date key, e.g. "Today", "Tomorrow" or "Mon, 9 Jun". */
export const labelForDateKey = (dateKey: string): string => {
  if (dateKey === todayKey()) return 'Today';
  if (dateKey === tomorrowKey()) return 'Tomorrow';
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

/** Converts a Firestore timestamp (or millis) to a Date. */
const toDate = (value?: FirestoreTimestamp | number | null): Date | null => {
  if (value == null) return null;
  if (typeof value === 'number') return new Date(value);
  if (typeof value.toMillis === 'function') return new Date(value.toMillis());
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  return null;
};

/** Formats an order timestamp like "9 Jun 2026, 4:35 PM". */
export const formatTimestamp = (
  value?: FirestoreTimestamp | number | null,
): string => {
  const date = toDate(value);
  if (!date) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/** Relative "x min ago" style string. */
export const timeAgo = (value?: FirestoreTimestamp | number | null): string => {
  const date = toDate(value);
  if (!date) return '';
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};
