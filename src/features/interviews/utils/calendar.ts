/** The days shown for a month: whole weeks from Sunday, including days of the months around it. */
export function getMonthDays(month: Date): Date[] {
  const year = month.getFullYear();
  const index = month.getMonth();
  const leading = new Date(year, index, 1).getDay();
  const daysInMonth = new Date(year, index + 1, 0).getDate();
  const cells = Math.ceil((leading + daysInMonth) / 7) * 7;
  return Array.from({ length: cells }, (_, cell) => new Date(year, index, cell - leading + 1));
}

export const addMonths = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth() + count, 1);
