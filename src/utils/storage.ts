import { AppState, DayRecord, Habit } from '../types';
import { getDayOfWeekIso, getTodayKey } from './dates';

const STORAGE_KEY = 'moy_den_state_v1';

export function createEmptyDay(): DayRecord {
  return {
    checkedHabits: {},
    habitSeconds: {},
    habitCounts: {},
    skippedHabits: {},
    tasks: [],
  };
}

export function normalizeDayRecord(raw: Partial<DayRecord> | undefined): DayRecord {
  return {
    checkedHabits: raw?.checkedHabits ?? {},
    habitSeconds: raw?.habitSeconds ?? {},
    habitCounts: raw?.habitCounts ?? {},
    skippedHabits: raw?.skippedHabits ?? {},
    tasks: Array.isArray(raw?.tasks) ? raw.tasks : [],
    mood: typeof raw?.mood === 'number' ? raw.mood : undefined,
    note: typeof raw?.note === 'string' ? raw.note : undefined,
  };
}

export function createDefaultState(): AppState {
  const today = getTodayKey();

  const defaultHabits: Habit[] = [
    {
      id: 'vitamins',
      title: 'Витамины',
      subtitle: 'каждый день',
      emoji: '💊',
      type: 'check',
    },
    {
      id: 'water',
      title: 'Вода',
      subtitle: 'цель 8 стаканов',
      emoji: '💧',
      type: 'counter',
      targetCount: 8,
      unit: 'стак.',
    },
    {
      id: 'back-morning',
      title: 'Зарядка для спины',
      subtitle: 'утром · каждый день',
      emoji: '🌅',
      type: 'check',
    },
    {
      id: 'back-evening',
      title: 'Зарядка для спины',
      subtitle: 'вечером, после работы · будни',
      emoji: '🌙',
      type: 'check',
      daysOfWeek: [1, 2, 3, 4, 5],
    },
    {
      id: 'ai-study',
      title: 'Изучение нейросетей',
      subtitle: 'цель 1–1,5 ч',
      emoji: '🤖',
      type: 'timer',
      minMinutes: 60,
      maxMinutes: 90,
    },
    {
      id: 'sport',
      title: 'Спорт',
      subtitle: 'цель 30 мин – 1 ч',
      emoji: '🏃',
      type: 'timer',
      minMinutes: 30,
      maxMinutes: 60,
    },
  ];

  return {
    version: 2,
    habits: defaultHabits,
    days: {
      [today]: {
        checkedHabits: {},
        habitSeconds: {},
        habitCounts: {},
        skippedHabits: {},
        tasks: [
          {
            id: 'demo-task-1',
            title: 'Записать видео с НГ подарком-сайтом и сделать его',
            done: false,
            createdAt: Date.now(),
          },
        ],
      },
    },
    inboxTasks: [
      {
        id: 'demo-inbox-1',
        title: 'Собрать идеи задач на следующую неделю',
        done: false,
        createdAt: Date.now(),
      },
    ],
    activeTimer: null,
    settings: {
      soundEnabled: true,
      theme: 'light',
      weeklyGoal: {
        habitId: 'sport',
        label: 'Спорт на неделе',
        emoji: '🏃',
        targetDays: 3,
      },
    },
  };
}

function normalizeDaysMap(rawDays: Record<string, Partial<DayRecord>> | undefined): Record<string, DayRecord> {
  const result: Record<string, DayRecord> = {};
  if (!rawDays || typeof rawDays !== 'object') return result;
  for (const [key, val] of Object.entries(rawDays)) {
    result[key] = normalizeDayRecord(val);
  }
  return result;
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.habits) || typeof parsed.days !== 'object') {
      return createDefaultState();
    }
    const fallback = createDefaultState();
    return {
      version: 2,
      habits: parsed.habits,
      days: normalizeDaysMap(parsed.days),
      inboxTasks: Array.isArray(parsed.inboxTasks) ? parsed.inboxTasks : [],
      activeTimer: parsed.activeTimer ?? null,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        theme: parsed.settings?.theme === 'dark' ? 'dark' : 'light',
        weeklyGoal: parsed.settings?.weeklyGoal ?? fallback.settings.weeklyGoal,
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (!habit.daysOfWeek || habit.daysOfWeek.length === 0 || habit.daysOfWeek.length === 7) {
    return true;
  }
  const isoDay = getDayOfWeekIso(dateKey);
  return habit.daysOfWeek.includes(isoDay);
}

export function isHabitSkippedOnDay(habit: Habit, day: DayRecord | undefined): boolean {
  return Boolean(day?.skippedHabits?.[habit.id]);
}

export function isHabitDoneOnDay(
  habit: Habit,
  day: DayRecord | undefined,
  extraRunningSeconds = 0,
): boolean {
  if (!day && extraRunningSeconds === 0) return false;
  if (day?.skippedHabits?.[habit.id]) return false;

  if (habit.type === 'check') {
    return Boolean(day?.checkedHabits?.[habit.id]);
  }
  if (habit.type === 'counter') {
    const count = day?.habitCounts?.[habit.id] ?? 0;
    const target = Math.max(1, habit.targetCount ?? 1);
    return count >= target;
  }
  const totalSeconds = (day?.habitSeconds?.[habit.id] ?? 0) + extraRunningSeconds;
  const minSeconds = (habit.minMinutes ?? 30) * 60;
  return totalSeconds >= minSeconds;
}

export function formatScheduleLabel(daysOfWeek?: number[]): string {
  if (!daysOfWeek || daysOfWeek.length === 0 || daysOfWeek.length === 7) {
    return 'каждый день';
  }
  const sorted = [...daysOfWeek].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') {
    return 'будни';
  }
  if (sorted.length === 2 && sorted.join(',') === '6,7') {
    return 'выходные';
  }
  const names = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  return sorted.map((d) => names[d]).join(', ');
}

export function exportStateToFile(state: AppState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `moy-den-backup-${getTodayKey()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateImportedState(data: unknown): AppState | null {
  if (!data || typeof data !== 'object') return null;
  const candidate = data as Partial<AppState>;
  if (!Array.isArray(candidate.habits) || !candidate.days || typeof candidate.days !== 'object') {
    return null;
  }
  const fallback = createDefaultState();
  return {
    version: 2,
    habits: candidate.habits,
    days: normalizeDaysMap(candidate.days),
    inboxTasks: Array.isArray(candidate.inboxTasks) ? candidate.inboxTasks : [],
    activeTimer: null,
    settings: {
      soundEnabled: candidate.settings?.soundEnabled ?? true,
      theme: candidate.settings?.theme === 'dark' ? 'dark' : 'light',
      weeklyGoal: candidate.settings?.weeklyGoal ?? fallback.settings.weeklyGoal,
    },
  };
}
