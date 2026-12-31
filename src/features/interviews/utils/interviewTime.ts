export const INTERVIEW_TIME_SLOTS = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00',
] as const;

export function formatInterviewSlotLabel(value: string): string {
  const formatTime = (time: string) => {
    const [hourText, minute] = time.split(':');
    const hour = Number(hourText);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const twelveHour = hour % 12 || 12;
    return `${String(twelveHour).padStart(2, '0')}:${minute} ${suffix}`;
  };
  const [start, end] = value.split(' - ');
  return start && end ? `${formatTime(start)} - ${formatTime(end)}` : value;
}

export function getBrowserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function getLocalDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isFutureInterviewSlot(date: string, timeSlot: string, now = new Date(), startAt?: string): boolean {
  if (startAt) {
    const instant = new Date(startAt);
    return Number.isFinite(instant.getTime()) && instant.getTime() > now.getTime();
  }
  if (!date || !timeSlot) return false;
  const [startTime] = timeSlot.split(' - ');
  const start = new Date(`${date}T${startTime}:00`);
  return Number.isFinite(start.getTime()) && start.getTime() > now.getTime();
}

export function formatInterviewStart(startAt?: string, fallbackDate?: string, fallbackSlot?: string): string {
  if (startAt) {
    const instant = new Date(startAt);
    if (!Number.isNaN(instant.getTime())) {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(instant);
    }
  }
  return `${fallbackDate || ''} ${fallbackSlot || ''}`.trim();
}

export function formatTimeZone(timeZone?: string, startAt?: string): string {
  return startAt ? getBrowserTimeZone() : timeZone || getBrowserTimeZone();
}

/** Formats a plain YYYY-MM-DD date without shifting it to another timezone's day. */
export function formatCalendarDate(date: string, options: Intl.DateTimeFormatOptions): string {
  const parsed = new Date(`${date.split('T')[0]}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString(undefined, options);
}

/** The local calendar day of an interview, matching the local time shown next to it. */
export function getInterviewDay(interview: { startAt?: string; date?: string }): string {
  const instant = interview.startAt ? new Date(interview.startAt) : null;
  if (instant && !Number.isNaN(instant.getTime())) return getLocalDateInputValue(instant);
  return interview.date?.split('T')[0] ?? '';
}

export type InterviewPhase = 'upcoming' | 'open' | 'passed';

/** Where the current time falls relative to an interview slot, or null when its time is unknown. */
export function getInterviewPhase(
  interview?: { startAt?: string; endAt?: string; date?: string; timeSlot?: string },
  now = Date.now(),
): InterviewPhase | null {
  if (!interview) return null;
  const [startTime, endTime] = interview.timeSlot?.split(' - ') ?? [];
  const day = interview.date?.split('T')[0];
  const toMillis = (instant?: string, time?: string) => new Date(instant ?? `${day}T${time}:00`).getTime();
  const start = toMillis(interview.startAt, startTime);
  const end = toMillis(interview.endAt, endTime ?? startTime);

  if (now > end) return 'passed';
  if (now < start) return 'upcoming';
  return now >= start && now <= end ? 'open' : null;
}
