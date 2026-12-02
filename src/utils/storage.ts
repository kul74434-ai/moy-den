import { AppState, DayRecord, Habit } from '../types';
import { getTodayKey } from './dates';

const STORAGE_KEY = 'moy_den_state_v1';

export function createEmptyDay(): DayRecord {
  return {
    checkedHabits: {},
    habitSeconds: {},
    tasks: [],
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
      id: 'back-morning',
      title: 'Зарядка для спины',
      subtitle: 'утром · каждый день',
      emoji: '🌅',
      type: 'check',
    },
    {
      id: 'back-evening',
      title: 'Зарядка для спины',
      subtitle: 'вечером, после работы · каждый день',
      emoji: '🌙',
      type: 'check',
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
    version: 1,
    habits: defaultHabits,
    days: {
      [today]: {
        checkedHabits: {},
        habitSeconds: {},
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
      version: 1,
      habits: parsed.habits,
      days: parsed.days ?? {},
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

export function isHabitDoneOnDay(
  habit: Habit,
  day: DayRecord | undefined,
  extraRunningSeconds = 0,
): boolean {
  if (!day && extraRunningSeconds === 0) return false;
  if (habit.type === 'check') {
    return Boolean(day?.checkedHabits?.[habit.id]);
  }
  const totalSeconds = (day?.habitSeconds?.[habit.id] ?? 0) + extraRunningSeconds;
  const minSeconds = (habit.minMinutes ?? 30) * 60;
  return totalSeconds >= minSeconds;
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
    version: 1,
    habits: candidate.habits,
    days: candidate.days,
    activeTimer: null,
    settings: {
      soundEnabled: candidate.settings?.soundEnabled ?? true,
      theme: candidate.settings?.theme === 'dark' ? 'dark' : 'light',
      weeklyGoal: candidate.settings?.weeklyGoal ?? fallback.settings.weeklyGoal,
    },
  };
}
