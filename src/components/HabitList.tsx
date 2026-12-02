import { Check, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ActiveTimer, DayRecord, Habit } from '../types';
import { formatTimer } from '../utils/dates';
import { isHabitDoneOnDay } from '../utils/storage';

interface HabitListProps {
  habits: Habit[];
  day: DayRecord;
  selectedDate: string;
  activeTimer: ActiveTimer | null;
  nowMs: number;
  onToggleCheck: (habitId: string) => void;
  onToggleTimer: (habitId: string) => void;
  onAddQuickMinutes: (habitId: string, minutes: number) => void;
  onResetTimer: (habitId: string) => void;
  onOpenEditor: () => void;
}

export function HabitList({
  habits,
  day,
  selectedDate,
  activeTimer,
  nowMs,
  onToggleCheck,
  onToggleTimer,
  onAddQuickMinutes,
  onResetTimer,
  onOpenEditor,
}: HabitListProps) {
  const getRunningExtraSeconds = (habitId: string) => {
    if (
      activeTimer &&
      activeTimer.dateKey === selectedDate &&
      activeTimer.habitId === habitId
    ) {
      return Math.max(0, Math.floor((nowMs - activeTimer.startedAt) / 1000));
    }
    return 0;
  };

  const completedHabits = habits.filter((h) =>
    isHabitDoneOnDay(h, day, getRunningExtraSeconds(h.id)),
  ).length;

  return (
    <section className="section-block" aria-label="Привычки">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="section-title">Привычки</h2>
          <button
            type="button"
            className="section-edit-btn"
            onClick={onOpenEditor}
            title="Настроить привычки"
          >
            <SlidersHorizontal size={12} />
            Настроить
          </button>
        </div>
        <span className="section-counter">
          {completedHabits} из {habits.length}
        </span>
      </div>

      <div className="card habits-card">
        {habits.length === 0 ? (
          <div className="empty-state">
            Привычек пока нет — нажми «Настроить», чтобы добавить первую.
          </div>
        ) : (
          habits.map((habit) => {
            const extraSeconds = getRunningExtraSeconds(habit.id);
            const isRunning =
              activeTimer?.dateKey === selectedDate && activeTimer?.habitId === habit.id;
            const totalSeconds = (day.habitSeconds[habit.id] ?? 0) + extraSeconds;
            const isDone = isHabitDoneOnDay(habit, day, extraSeconds);

            if (habit.type === 'check') {
              return (
                <div key={habit.id} className="habit-item">
                  <div className="habit-row">
                    <div className="habit-icon-box" aria-hidden="true">
                      {habit.emoji}
                    </div>
                    <div className="habit-info">
                      <div className={`habit-name ${isDone ? 'habit-name--done' : ''}`}>
                        {habit.title}
                      </div>
                      {habit.subtitle && <div className="habit-sub">{habit.subtitle}</div>}
                    </div>
                    <button
                      type="button"
                      className={`habit-check-btn ${isDone ? 'habit-check-btn--done' : ''}`}
                      onClick={() => onToggleCheck(habit.id)}
                      aria-label={isDone ? `Снять отметку: ${habit.title}` : `Выполнить: ${habit.title}`}
                      aria-pressed={isDone}
                    >
                      {isDone && <Check size={16} strokeWidth={2.7} />}
                    </button>
                  </div>
                </div>
              );
            }

            const minSeconds = (habit.minMinutes ?? 30) * 60;
            const maxSeconds = Math.max(minSeconds, (habit.maxMinutes ?? 60) * 60);
            const fillPercent = Math.min(100, (totalSeconds / maxSeconds) * 100);
            const markerPercent = Math.min(96, Math.max(8, (minSeconds / maxSeconds) * 100));

            return (
              <div key={habit.id} className="habit-item">
                <div className="habit-row">
                  <div className="habit-icon-box" aria-hidden="true">
                    {habit.emoji}
                  </div>
                  <div className="habit-info">
                    <div className={`habit-name ${isDone ? 'habit-name--done' : ''}`}>
                      {habit.title}
                    </div>
                    {habit.subtitle && <div className="habit-sub">{habit.subtitle}</div>}
                  </div>
                  <div
                    className={[
                      'habit-timer-value',
                      isRunning ? 'habit-timer-value--running' : '',
                      isDone && !isRunning ? 'habit-timer-value--done' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {formatTimer(totalSeconds)}
                  </div>
                </div>

                <div className="habit-timer-body">
                  <div className="habit-progress-track">
                    <div
                      className={`habit-progress-fill ${isDone ? 'habit-progress-fill--done' : ''}`}
                      style={{ width: `${fillPercent}%` }}
                    />
                    <div
                      className="habit-progress-marker"
                      style={{ left: `${markerPercent}%` }}
                      title={`Минимальная цель: ${habit.minMinutes ?? 30} мин`}
                    />
                  </div>

                  <div className="habit-timer-controls">
                    <button
                      type="button"
                      className={`timer-start-btn ${isRunning ? 'timer-start-btn--running' : ''}`}
                      onClick={() => onToggleTimer(habit.id)}
                    >
                      {isRunning ? (
                        <>
                          <span className="running-pulse" />
                          <Pause size={13} fill="currentColor" />
                          Пауза
                        </>
                      ) : (
                        <>
                          <Play size={13} fill="currentColor" />
                          Старт
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="timer-mini-btn"
                      onClick={() => onAddQuickMinutes(habit.id, 15)}
                      title="Добавить 15 минут вручную"
                    >
                      +15м
                    </button>

                    {totalSeconds > 0 && (
                      <button
                        type="button"
                        className="timer-mini-btn"
                        onClick={() => onResetTimer(habit.id)}
                        title="Сбросить таймер за этот день"
                        aria-label="Сбросить таймер"
                      >
                        <RotateCcw size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
