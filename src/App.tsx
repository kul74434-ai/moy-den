import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Moon, MoreHorizontal, Plus, Sun, Volume2, VolumeX } from 'lucide-react';
import { AddTaskModal } from './components/AddTaskModal';
import { CalendarCard, DaySummary } from './components/CalendarCard';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DayHeader } from './components/DayHeader';
import { HabitList } from './components/HabitList';
import { HabitManagerModal } from './components/HabitManagerModal';
import { SettingsModal } from './components/SettingsModal';
import { TaskList } from './components/TaskList';
import { AppSettings, AppState, DayRecord, Habit } from './types';
import { addDays, getTodayKey, getWeekDays } from './utils/dates';
import {
  playCheckSound,
  playDayCompleteSound,
  playTimerGoalSound,
} from './utils/sound';
import {
  createDefaultState,
  createEmptyDay,
  exportStateToFile,
  isHabitDoneOnDay,
  loadState,
  saveState,
  validateImportedState,
} from './utils/storage';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [viewAnchorDate, setViewAnchorDate] = useState<string>(() => getTodayKey());
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isHabitManagerOpen, setIsHabitManagerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const toastTimerRef = useRef<number | null>(null);
  const announcedTimerGoalRef = useRef<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync iOS Light / Dark theme to document & status bar meta
  useEffect(() => {
    const theme = state.settings.theme;
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#000000' : '#F2F4F9');
    }
  }, [state.settings.theme]);

  // Live tick for active timer
  useEffect(() => {
    if (!state.activeTimer) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.activeTimer]);

  const getRunningSecondsFor = useCallback(
    (dateKey: string, habitId: string): number => {
      const active = state.activeTimer;
      if (!active || active.dateKey !== dateKey || active.habitId !== habitId) {
        return 0;
      }
      return Math.max(0, Math.floor((nowMs - active.startedAt) / 1000));
    },
    [state.activeTimer, nowMs],
  );

  // Detect live timer crossing its goal threshold
  useEffect(() => {
    const active = state.activeTimer;
    if (!active) {
      announcedTimerGoalRef.current = null;
      return;
    }
    const habit = state.habits.find((h) => h.id === active.habitId);
    if (!habit || habit.type !== 'timer') return;

    const minSeconds = (habit.minMinutes ?? 30) * 60;
    const saved = state.days[active.dateKey]?.habitSeconds?.[habit.id] ?? 0;
    const elapsed = Math.max(0, Math.floor((nowMs - active.startedAt) / 1000));
    const goalKey = `${active.dateKey}:${habit.id}`;

    if (saved < minSeconds && saved + elapsed >= minSeconds && announcedTimerGoalRef.current !== goalKey) {
      announcedTimerGoalRef.current = goalKey;
      playTimerGoalSound(state.settings.soundEnabled);
      setConfettiKey((k) => k + 1);
      showToast(`Цель «${habit.title}» достигнута! 🎉`);
    }
  }, [nowMs, state.activeTimer, state.days, state.habits, state.settings.soundEnabled, showToast]);

  const currentDay: DayRecord = state.days[selectedDate] ?? createEmptyDay();

  // Compute day totals for header
  const { completedCount, totalCount } = useMemo(() => {
    const doneHabits = state.habits.filter((h) =>
      isHabitDoneOnDay(h, currentDay, getRunningSecondsFor(selectedDate, h.id)),
    ).length;
    const doneTasks = currentDay.tasks.filter((t) => t.done).length;
    return {
      completedCount: doneHabits + doneTasks,
      totalCount: state.habits.length + currentDay.tasks.length,
    };
  }, [state.habits, currentDay, selectedDate, getRunningSecondsFor]);

  // Trigger celebration when day transitions from incomplete to complete
  const prevCompletionRef = useRef<{ date: string; wasComplete: boolean }>({
    date: selectedDate,
    wasComplete: totalCount > 0 && completedCount === totalCount,
  });

  useEffect(() => {
    const isNowComplete = totalCount > 0 && completedCount === totalCount;
    const prev = prevCompletionRef.current;

    if (prev.date === selectedDate && !prev.wasComplete && isNowComplete) {
      playDayCompleteSound(state.settings.soundEnabled);
      setConfettiKey((k) => k + 1);
      showToast('День полностью закрыт! Так держать ✨');
    }

    prevCompletionRef.current = { date: selectedDate, wasComplete: isNowComplete };
  }, [selectedDate, completedCount, totalCount, state.settings.soundEnabled, showToast]);

  // Weekly goal count for the week of viewAnchorDate
  const weeklyGoalDone = useMemo(() => {
    const goalHabit = state.habits.find((h) => h.id === state.settings.weeklyGoal.habitId);
    if (!goalHabit) return 0;
    const weekKeys = getWeekDays(viewAnchorDate);
    return weekKeys.filter((dk) =>
      isHabitDoneOnDay(goalHabit, state.days[dk], getRunningSecondsFor(dk, goalHabit.id)),
    ).length;
  }, [state.habits, state.days, state.settings.weeklyGoal.habitId, viewAnchorDate, getRunningSecondsFor]);

  // Calendar day summary helper
  const getDaySummary = useCallback(
    (dateKey: string): DaySummary => {
      const day = state.days[dateKey];
      if (!day && state.activeTimer?.dateKey !== dateKey) {
        return { hasProgress: false, isComplete: false, hasDot: false };
      }

      const doneHabits = state.habits.filter((h) =>
        isHabitDoneOnDay(h, day, getRunningSecondsFor(dateKey, h.id)),
      ).length;
      const tasks = day?.tasks ?? [];
      const doneTasks = tasks.filter((t) => t.done).length;
      const total = state.habits.length + tasks.length;
      const done = doneHabits + doneTasks;

      const weeklyHabit = state.habits.find((h) => h.id === state.settings.weeklyGoal.habitId);
      const weeklyHabitDone = weeklyHabit
        ? isHabitDoneOnDay(weeklyHabit, day, getRunningSecondsFor(dateKey, weeklyHabit.id))
        : false;

      return {
        hasProgress: done > 0,
        isComplete: total > 0 && done === total,
        hasDot: tasks.length > 0 || weeklyHabitDone,
      };
    },
    [state.days, state.habits, state.activeTimer, state.settings.weeklyGoal.habitId, getRunningSecondsFor],
  );

  // Yesterday unfinished tasks count (for quick pull into today)
  const yesterdayKey = addDays(getTodayKey(), -1);
  const yesterdayUnfinishedCount = useMemo(() => {
    const yDay = state.days[yesterdayKey];
    if (!yDay) return 0;
    return yDay.tasks.filter((t) => !t.done).length;
  }, [state.days, yesterdayKey]);

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setViewAnchorDate(dateKey);
  };

  // Helper to commit any currently running timer into state.days
  const commitActiveTimer = (prev: AppState, now: number): AppState => {
    const active = prev.activeTimer;
    if (!active) return prev;
    const elapsed = Math.max(0, Math.floor((now - active.startedAt) / 1000));
    const existingDay = prev.days[active.dateKey] ?? createEmptyDay();
    const updatedDay: DayRecord = {
      ...existingDay,
      habitSeconds: {
        ...existingDay.habitSeconds,
        [active.habitId]: (existingDay.habitSeconds[active.habitId] ?? 0) + elapsed,
      },
    };
    return {
      ...prev,
      activeTimer: null,
      days: {
        ...prev.days,
        [active.dateKey]: updatedDay,
      },
    };
  };

  const handleToggleHabitCheck = (habitId: string) => {
    const wasDone = Boolean(currentDay.checkedHabits[habitId]);
    if (!wasDone) {
      playCheckSound(state.settings.soundEnabled);
    }

    setState((prev) => {
      const day = prev.days[selectedDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...day,
            checkedHabits: {
              ...day.checkedHabits,
              [habitId]: !day.checkedHabits[habitId],
            },
          },
        },
      };
    });
  };

  const handleToggleTimer = (habitId: string) => {
    const now = Date.now();
    setNowMs(now);

    setState((prev) => {
      const isSameActive =
        prev.activeTimer?.dateKey === selectedDate && prev.activeTimer?.habitId === habitId;
      const committed = commitActiveTimer(prev, now);
      if (isSameActive) {
        return committed;
      }
      return {
        ...committed,
        activeTimer: {
          dateKey: selectedDate,
          habitId,
          startedAt: now,
        },
      };
    });
  };

  const handleAddQuickMinutes = (habitId: string, minutes: number) => {
    const now = Date.now();
    const habit = state.habits.find((h) => h.id === habitId);
    const minSeconds = (habit?.minMinutes ?? 30) * 60;
    const prevTotal =
      (currentDay.habitSeconds[habitId] ?? 0) + getRunningSecondsFor(selectedDate, habitId);
    const nextTotal = prevTotal + minutes * 60;

    if (prevTotal < minSeconds && nextTotal >= minSeconds) {
      playTimerGoalSound(state.settings.soundEnabled);
      setConfettiKey((k) => k + 1);
      showToast(`Цель «${habit?.title ?? 'Привычка'}» достигнута! 🎉`);
    } else {
      playCheckSound(state.settings.soundEnabled);
    }

    setState((prev) => {
      const day = prev.days[selectedDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...day,
            habitSeconds: {
              ...day.habitSeconds,
              [habitId]: (day.habitSeconds[habitId] ?? 0) + minutes * 60,
            },
          },
        },
      };
    });
    setNowMs(now);
  };

  const handleResetTimer = (habitId: string) => {
    setState((prev) => {
      const isRunningThis =
        prev.activeTimer?.dateKey === selectedDate && prev.activeTimer?.habitId === habitId;
      const day = prev.days[selectedDate] ?? createEmptyDay();
      return {
        ...prev,
        activeTimer: isRunningThis ? null : prev.activeTimer,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...day,
            habitSeconds: {
              ...day.habitSeconds,
              [habitId]: 0,
            },
          },
        },
      };
    });
    showToast('Таймер сброшен');
  };

  const handleAddTask = (title: string, targetDate: string) => {
    setState((prev) => {
      const day = prev.days[targetDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [targetDate]: {
            ...day,
            tasks: [
              ...day.tasks,
              {
                id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                title,
                done: false,
                createdAt: Date.now(),
              },
            ],
          },
        },
      };
    });

    if (targetDate !== selectedDate) {
      setSelectedDate(targetDate);
      setViewAnchorDate(targetDate);
    }
    showToast('Задача добавлена');
  };

  const handleToggleTask = (taskId: string) => {
    const task = currentDay.tasks.find((t) => t.id === taskId);
    if (task && !task.done) {
      playCheckSound(state.settings.soundEnabled);
    }

    setState((prev) => {
      const day = prev.days[selectedDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...day,
            tasks: day.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
          },
        },
      };
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => {
      const day = prev.days[selectedDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...day,
            tasks: day.tasks.filter((t) => t.id !== taskId),
          },
        },
      };
    });
  };

  const handleCarryToTomorrow = () => {
    const nextDate = addDays(selectedDate, 1);
    const unfinished = currentDay.tasks.filter((t) => !t.done);
    if (unfinished.length === 0) return;

    setState((prev) => {
      const fromDay = prev.days[selectedDate] ?? createEmptyDay();
      const toDay = prev.days[nextDate] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...fromDay,
            tasks: fromDay.tasks.filter((t) => t.done),
          },
          [nextDate]: {
            ...toDay,
            tasks: [...toDay.tasks, ...unfinished],
          },
        },
      };
    });

    showToast(`Перенесено задач на завтра: ${unfinished.length}`);
  };

  const handlePullFromYesterday = () => {
    const todayKey = getTodayKey();
    const yDay = state.days[yesterdayKey];
    if (!yDay) return;
    const unfinished = yDay.tasks.filter((t) => !t.done);
    if (unfinished.length === 0) return;

    setState((prev) => {
      const prevYesterday = prev.days[yesterdayKey] ?? createEmptyDay();
      const prevToday = prev.days[todayKey] ?? createEmptyDay();
      return {
        ...prev,
        days: {
          ...prev.days,
          [yesterdayKey]: {
            ...prevYesterday,
            tasks: prevYesterday.tasks.filter((t) => t.done),
          },
          [todayKey]: {
            ...prevToday,
            tasks: [...prevToday.tasks, ...unfinished],
          },
        },
      };
    });

    showToast(`Задачи со вчера перенесены: ${unfinished.length}`);
  };

  const handleSaveHabit = (habit: Habit) => {
    setState((prev) => {
      const exists = prev.habits.some((h) => h.id === habit.id);
      const nextHabits = exists
        ? prev.habits.map((h) => (h.id === habit.id ? habit : h))
        : [...prev.habits, habit];
      return { ...prev, habits: nextHabits };
    });
    showToast('Привычка сохранена');
  };

  const handleDeleteHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      activeTimer: prev.activeTimer?.habitId === habitId ? null : prev.activeTimer,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
    showToast('Привычка удалена');
  };

  const handleMoveHabit = (habitId: string, direction: -1 | 1) => {
    setState((prev) => {
      const idx = prev.habits.findIndex((h) => h.id === habitId);
      const nextIdx = idx + direction;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.habits.length) return prev;
      const copy = [...prev.habits];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return { ...prev, habits: copy };
    });
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setState((prev) => ({ ...prev, settings: nextSettings }));
  };

  const handleExport = () => {
    exportStateToFile(state);
    showToast('Резервная копия сохранена');
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateImportedState(parsed);
        if (!validated) {
          showToast('Неверный формат файла бэкапа');
          return;
        }
        setState(validated);
        showToast('Данные восстановлены из бэкапа');
        setIsSettingsOpen(false);
      } catch {
        showToast('Не удалось прочитать JSON-файл');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    setState(createDefaultState());
    const today = getTodayKey();
    setSelectedDate(today);
    setViewAnchorDate(today);
    showToast('Возвращены стартовые примеры');
  };

  const isViewingToday = selectedDate === getTodayKey();

  return (
    <div className="app-shell">
      <ConfettiBurst triggerKey={confettiKey} />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <main className="app-frame">
        <div className="top-bar">
          <div className="top-bar-left">
            {!isViewingToday && (
              <button
                type="button"
                className="top-pill"
                onClick={() => handleSelectDate(getTodayKey())}
              >
                <ChevronLeft size={16} strokeWidth={2.4} />
                Сегодня
              </button>
            )}
          </div>

          <div className="top-bar-actions">
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() =>
                handleUpdateSettings({
                  ...state.settings,
                  theme: state.settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              title={
                state.settings.theme === 'dark'
                  ? 'Переключить на светлую тему'
                  : 'Переключить на тёмную тему'
              }
              aria-label="Переключить тему"
            >
              {state.settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className={`icon-circle-btn ${!state.settings.soundEnabled ? 'icon-circle-btn--muted' : ''}`}
              onClick={() =>
                handleUpdateSettings({
                  ...state.settings,
                  soundEnabled: !state.settings.soundEnabled,
                })
              }
              title={state.settings.soundEnabled ? 'Выключить звуки' : 'Включить звуки'}
              aria-label="Переключить звук"
            >
              {state.settings.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>

            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => setIsSettingsOpen(true)}
              title="Настройки и резервная копия"
              aria-label="Открыть настройки"
            >
              <MoreHorizontal size={19} />
            </button>
          </div>
        </div>

        <DayHeader
          selectedDate={selectedDate}
          completedCount={completedCount}
          totalCount={totalCount}
        />

        <CalendarCard
          selectedDate={selectedDate}
          viewAnchorDate={viewAnchorDate}
          mode={calendarMode}
          onModeChange={setCalendarMode}
          onSelectDate={handleSelectDate}
          onShiftAnchor={setViewAnchorDate}
          getDaySummary={getDaySummary}
          weeklyGoal={state.settings.weeklyGoal}
          weeklyGoalDone={weeklyGoalDone}
        />

        <HabitList
          habits={state.habits}
          day={currentDay}
          selectedDate={selectedDate}
          activeTimer={state.activeTimer}
          nowMs={nowMs}
          onToggleCheck={handleToggleHabitCheck}
          onToggleTimer={handleToggleTimer}
          onAddQuickMinutes={handleAddQuickMinutes}
          onResetTimer={handleResetTimer}
          onOpenEditor={() => setIsHabitManagerOpen(true)}
        />

        <TaskList
          selectedDate={selectedDate}
          tasks={currentDay.tasks}
          yesterdayUnfinishedCount={yesterdayUnfinishedCount}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
          onCarryToTomorrow={handleCarryToTomorrow}
          onPullFromYesterday={handlePullFromYesterday}
        />

        <div className="bottom-cta-wrap">
          <button
            type="button"
            className="bottom-cta-btn"
            onClick={() => setIsAddTaskOpen(true)}
          >
            <span className="bottom-cta-plus" aria-hidden="true">
              <Plus size={16} strokeWidth={2.8} />
            </span>
            <span>Задача</span>
          </button>
        </div>
      </main>

      <AddTaskModal
        isOpen={isAddTaskOpen}
        defaultDate={selectedDate}
        onClose={() => setIsAddTaskOpen(false)}
        onAddTask={handleAddTask}
      />

      <HabitManagerModal
        isOpen={isHabitManagerOpen}
        habits={state.habits}
        onClose={() => setIsHabitManagerOpen(false)}
        onSaveHabit={handleSaveHabit}
        onDeleteHabit={handleDeleteHabit}
        onMoveHabit={handleMoveHabit}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={state.settings}
        habits={state.habits}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onExport={handleExport}
        onImport={handleImport}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}

export default App;
