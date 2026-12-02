export type HabitType = 'check' | 'timer';

export interface Habit {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  type: HabitType;
  /** Minimum target in minutes to consider a timer habit done */
  minMinutes?: number;
  /** Full progress bar target in minutes */
  maxMinutes?: number;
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
  tasks: TaskItem[];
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

export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  soundEnabled: boolean;
  theme: ThemeMode;
  weeklyGoal: WeeklyGoal;
}

export interface AppState {
  version: number;
  habits: Habit[];
  days: Record<string, DayRecord>;
  activeTimer: ActiveTimer | null;
  settings: AppSettings;
}
