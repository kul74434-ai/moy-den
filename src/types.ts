export type HabitType = 'check' | 'timer' | 'counter';

export type ThemeMode = 'light' | 'dark';

export type AppTab = 'today' | 'inbox' | 'stats';

export interface Habit {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  type: HabitType;
  /** Days of week 1 (Mon) .. 7 (Sun). Omitted or all 7 means every day */
  daysOfWeek?: number[];
  /** Minimum target in minutes to consider a timer habit done */
  minMinutes?: number;
  /** Full progress bar target in minutes */
  maxMinutes?: number;
  /** Target count for counter habits (e.g. 8 glasses of water) */
  targetCount?: number;
  /** Unit label for counter habits (e.g. "стаканов", "стр.") */
  unit?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
}

export interface DayRecord {
  checkedHabits: Record<string, boolean>;
  habitSeconds: Record<string, number>;
  habitCounts: Record<string, number>;
  skippedHabits: Record<string, boolean>;
  tasks: TaskItem[];
  /** 1..5 mood rating */
  mood?: number;
  /** Optional short reflection note for the day */
  note?: string;
}

export interface ActiveTimer {
  dateKey: string;
  habitId: string;
  startedAt: number;
}

export interface WeeklyGoal {
  habitId: string;
  label: string;
  emoji: string;
  targetDays: number;
}

export interface AppSettings {
  soundEnabled: boolean;
  theme: ThemeMode;
  weeklyGoal: WeeklyGoal;
}

export interface AppState {
  version: number;
  habits: Habit[];
  days: Record<string, DayRecord>;
  inboxTasks: TaskItem[];
  activeTimer: ActiveTimer | null;
  settings: AppSettings;
}
