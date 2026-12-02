const WEEKDAYS_FULL = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
];

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(key: string, delta: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function addMonths(key: string, delta: number): string {
  const dt = parseDateKey(key);
  const targetMonth = dt.getMonth() + delta;
  const result = new Date(dt.getFullYear(), targetMonth, 1, 12, 0, 0, 0);
  return toDateKey(result);
}

/** Monday-first start of week */
export function getWeekStart(key: string): Date {
  const dt = parseDateKey(key);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return dt;
}

export function getWeekDays(anchorKey: string): string[] {
  const start = getWeekStart(anchorKey);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toDateKey(d);
  });
}

export interface MonthCell {
  key: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthGrid(anchorKey: string): MonthCell[] {
  const anchor = parseDateKey(anchorKey);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();

  const firstOfMonth = new Date(year, month, 1, 12, 0, 0, 0);
  const startOffset = firstOfMonth.getDay() === 0 ? 6 : firstOfMonth.getDay() - 1;
  const gridStart = new Date(year, month, 1 - startOffset, 12, 0, 0, 0);

  const lastOfMonth = new Date(year, month + 1, 0, 12, 0, 0, 0);
  const totalVisible = startOffset + lastOfMonth.getDate();
  const rows = Math.ceil(totalVisible / 7);
  const totalCells = rows * 7;

  return Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return {
      key: toDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === month,
    };
  });
}

export function formatHeaderDate(key: string): string {
  const dt = parseDateKey(key);
  return `${WEEKDAYS_FULL[dt.getDay()]}, ${dt.getDate()} ${MONTHS_GENITIVE[dt.getMonth()]}`;
}

export function formatWeekRange(weekKeys: string[]): string {
  const first = parseDateKey(weekKeys[0]);
  const last = parseDateKey(weekKeys[6]);
  if (first.getMonth() === last.getMonth()) {
    return `${first.getDate()}–${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;
  }
  return `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]} – ${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;
}

export function formatMonthTitle(key: string): string {
  const dt = parseDateKey(key);
  return `${MONTHS_NOMINATIVE[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getDayOfWeekIso(key: string): number {
  const dt = parseDateKey(key);
  const d = dt.getDay();
  return d === 0 ? 7 : d; // 1=Mon .. 7=Sun
}

export function getLastNDays(endKey: string, count: number): string[] {
  return Array.from({ length: count }, (_, idx) => addDays(endKey, -(count - 1 - idx)));
}

export function formatShortDayMonth(key: string): string {
  const dt = parseDateKey(key);
  return `${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]}`;
}

export function formatMonthShort(key: string): string {
  const dt = parseDateKey(key);
  return MONTHS_SHORT[dt.getMonth()];
}

export function formatRemainingPhrase(remaining: number, total: number): string {
  if (total === 0) {
    return 'Добавь дела — и начнём день';
  }
  if (remaining === 0) {
    return 'День закрыт — отличная работа!';
  }
  return `Ещё ${remaining} — и день закрыт`;
}
