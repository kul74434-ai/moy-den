import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Coffee,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { ActiveTimer, DayRecord, Habit } from '../types';
import { formatTimer } from '../utils/dates';
import {
  formatScheduleLabel,
  isHabitDoneOnDay,
  isHabitScheduledOnDate,
  isHabitSkippedOnDay,
} from '../utils/storage';

interface HabitListProps {
  habits: Habit[];
  day: DayRecord;
  selectedDate: string;
  activeTimer: ActiveTimer | null;
  nowMs: number;
  onToggleCheck: (habitId: string) => void;
  onAdjustCounter: (habitId: string, delta: number) => void;
  onToggleSkip: (habitId: string) => void;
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
  onAdjustCounter,
  onToggleSkip,
  onToggleTimer,
  onAddQuickMinutes,
  onResetTimer,
  onOpenEditor,
}: HabitListProps) {
  const [showOffSchedule, setShowOffSchedule] = useState(false);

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

  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, selectedDate));
  const offScheduleHabits = habits.filter((h) => !isHabitScheduledOnDate(h, selectedDate));

  const activeScheduled = scheduledHabits.filter((h) => !isHabitSkippedOnDay(h, day));
  const completedHabits = activeScheduled.filter((h) =>
    isHabitDoneOnDay(h, day, getRunningExtraSeconds(h.id)),
  ).length;

  const renderHabitItem = (habit: Habit, isOffSchedule = false) => {
    const extraSeconds = getRunningExtraSeconds(habit.id);
    const isRunning =
      activeTimer?.dateKey === selectedDate && activeTimer?.habitId === habit.id;
    const isSkipped = isHabitSkippedOnDay(habit, day);
    const isDone = isHabitDoneOnDay(habit, day, extraSeconds);

    const scheduleHint =
      habit.daysOfWeek && habit.daysOfWeek.length > 0 && habit.daysOfWeek.length < 7
        ? formatScheduleLabel(habit.daysOfWeek)
        : null;

    if (isSkipped) {
      return (
        <div key={habit.id} className="habit-item habit-item--skipped">
          <div className="habit-row">
            <div className="habit-icon-box" aria-hidden="true">
              {habit.emoji}
            </div>
            <div className="habit-info">
              <div className="habit-name habit-name--done">{habit.title}</div>
              <div className="habit-sub">Выходной — статистика сохранена</div>
            </div>
            <button
              type="button"
              className="rest-badge-btn"
              onClick={() => onToggleSkip(habit.id)}
              title="Вернуть привычку в план на этот день"
            >
              <Coffee size={13} />
              Отдых
            </button>
          </div>
        </div>
      );
    }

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
              {(habit.subtitle || scheduleHint) && (
                <div className="habit-sub">
                  {habit.subtitle || scheduleHint}
                </div>
              )}
            </div>
            <div className="habit-actions-inline">
              {!isDone && !isOffSchedule && (
                <button
                  type="button"
                  className="habit-skip-btn"
                  onClick={() => onToggleSkip(habit.id)}
                  title="Пропустить сегодня (день отдыха без штрафа)"
                  aria-label={`Пропустить ${habit.title}`}
                >
                  <Coffee size={15} />
                </button>
              )}
              <button
                type="button"
                className={`habit-check-btn ${isDone ? 'habit-check-btn--done' : ''}`}
                onClick={() => onToggleCheck(habit.id)}
                aria-label={isDone ? `Снять отметку: ${habit.title}` : `Выполнить: ${habit.title}`}
                aria-pressed={isDone}
              >
                {isDone && <Check size={15} strokeWidth={2.8} />}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (habit.type === 'counter') {
      const current = day.habitCounts[habit.id] ?? 0;
      const target = Math.max(1, habit.targetCount ?? 8);
      const fillPercent = Math.min(100, (current / target) * 100);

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
              <div className="habit-sub">
                {habit.subtitle || `цель ${target} ${habit.unit ?? ''}`.trim()}
              </div>
            </div>
            <div className="habit-actions-inline">
              {!isDone && current === 0 && !isOffSchedule && (
                <button
                  type="button"
                  className="habit-skip-btn"
                  onClick={() => onToggleSkip(habit.id)}
                  title="Пропустить сегодня (день отдыха без штрафа)"
                  aria-label={`Пропустить ${habit.title}`}
                >
                  <Coffee size={15} />
                </button>
              )}
              <div className={`counter-stepper ${isDone ? 'counter-stepper--done' : ''}`}>
                <button
                  type="button"
                  className="counter-step-btn"
                  disabled={current <= 0}
                  onClick={() => onAdjustCounter(habit.id, -1)}
                  aria-label={`Уменьшить ${habit.title}`}
                >
                  <Minus size={13} strokeWidth={2.5} />
                </button>
                <span className="counter-value">
                  {current}/{target}
                </span>
                <button
                  type="button"
                  className="counter-step-btn counter-step-btn--plus"
                  onClick={() => onAdjustCounter(habit.id, 1)}
                  aria-label={`Увеличить ${habit.title}`}
                >
                  <Plus size={13} strokeWidth={2.6} />
                </button>
              </div>
            </div>
          </div>
          <div className="counter-bar-wrap">
            <div className="habit-progress-track" style={{ marginBottom: 0 }}>
              <div
                className={`habit-progress-fill ${isDone ? 'habit-progress-fill--done' : ''}`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>
        </div>
      );
    }

    const totalSeconds = (day.habitSeconds[habit.id] ?? 0) + extraSeconds;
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
          <div className="habit-actions-inline">
            {!isDone && !isRunning && totalSeconds === 0 && !isOffSchedule && (
              <button
                type="button"
                className="habit-skip-btn"
                onClick={() => onToggleSkip(habit.id)}
                title="Пропустить сегодня (день отдыха без штрафа)"
                aria-label={`Пропустить ${habit.title}`}
              >
                <Coffee size={15} />
              </button>
            )}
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
  };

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
          {completedHabits} из {activeScheduled.length}
        </span>
      </div>

      <div className="card habits-card">
        {scheduledHabits.length === 0 && offScheduleHabits.length === 0 ? (
          <div className="empty-state">
            Привычек пока нет — нажми «Настроить», чтобы добавить первую.
          </div>
        ) : (
          <>
            {scheduledHabits.length === 0 ? (
              <div className="empty-state">На этот день привычек по расписанию нет — отдыхай!</div>
            ) : (
              scheduledHabits.map((h) => renderHabitItem(h, false))
            )}

            {offScheduleHabits.length > 0 && (
              <div>
                <button
                  type="button"
                  className="off-schedule-toggle"
                  onClick={() => setShowOffSchedule((v) => !v)}
                >
                  <span>Вне расписания на этот день ({offScheduleHabits.length})</span>
                  {showOffSchedule ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                {showOffSchedule && offScheduleHabits.map((h) => renderHabitItem(h, true))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
