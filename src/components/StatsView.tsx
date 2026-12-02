import { useMemo } from 'react';
import { DayRecord, Habit } from '../types';
import {
  addDays,
  formatMonthShort,
  formatShortDayMonth,
  getLastNDays,
  getTodayKey,
  getWeekStart,
  toDateKey,
} from '../utils/dates';
import {
  isHabitDoneOnDay,
  isHabitScheduledOnDate,
  isHabitSkippedOnDay,
} from '../utils/storage';
import { MOOD_OPTIONS } from './MoodCheckIn';

interface StatsViewProps {
  habits: Habit[];
  days: Record<string, DayRecord>;
  getRunningSecondsFor: (dateKey: string, habitId: string) => number;
  onJumpToDate: (dateKey: string) => void;
}

export function StatsView({
  habits,
  days,
  getRunningSecondsFor,
  onJumpToDate,
}: StatsViewProps) {
  const todayKey = getTodayKey();

  const getDayCompletionRatio = (dateKey: string): { done: number; total: number; ratio: number } => {
    const day = days[dateKey];
    const scheduled = habits.filter(
      (h) => isHabitScheduledOnDate(h, dateKey) && !isHabitSkippedOnDay(h, day),
    );
    const doneHabits = scheduled.filter((h) =>
      isHabitDoneOnDay(h, day, getRunningSecondsFor(dateKey, h.id)),
    ).length;
    const tasks = day?.tasks ?? [];
    const doneTasks = tasks.filter((t) => t.done).length;
    const total = scheduled.length + tasks.length;
    const done = doneHabits + doneTasks;
    return { done, total, ratio: total > 0 ? done / total : 0 };
  };

  // 12 weeks Monday-aligned heatmap
  const heatmapData = useMemo(() => {
    const currentWeekStart = getWeekStart(todayKey);
    const firstMonday = new Date(currentWeekStart);
    firstMonday.setDate(currentWeekStart.getDate() - 11 * 7);
    const firstKey = toDateKey(firstMonday);

    const columns: string[][] = [];
    const monthLabels: string[] = [];
    let lastMonth = '';

    for (let w = 0; w < 12; w++) {
      const colStartKey = addDays(firstKey, w * 7);
      const col: string[] = [];
      for (let d = 0; d < 7; d++) {
        col.push(addDays(colStartKey, d));
      }
      columns.push(col);

      const mLabel = formatMonthShort(col[0]);
      if (mLabel !== lastMonth) {
        monthLabels.push(mLabel);
        lastMonth = mLabel;
      } else {
        monthLabels.push('');
      }
    }

    return { columns, monthLabels };
  }, [todayKey]);

  // Last 30 days KPIs & per-habit consistency
  const summary30 = useMemo(() => {
    const last30 = getLastNDays(todayKey, 30);
    let totalChecks = 0;
    let totalPlanned = 0;
    let closedDays = 0;
    let moodSum = 0;
    let moodCount = 0;

    for (const dk of last30) {
      const day = days[dk];
      const scheduled = habits.filter(
        (h) => isHabitScheduledOnDate(h, dk) && !isHabitSkippedOnDay(h, day),
      );
      const done = scheduled.filter((h) =>
        isHabitDoneOnDay(h, day, getRunningSecondsFor(dk, h.id)),
      ).length;
      totalChecks += done;
      totalPlanned += scheduled.length;

      const comp = getDayCompletionRatio(dk);
      if (comp.total > 0 && comp.done === comp.total) {
        closedDays++;
      }

      if (day?.mood) {
        moodSum += day.mood;
        moodCount++;
      }
    }

    const overallPct = totalPlanned > 0 ? Math.round((totalChecks / totalPlanned) * 100) : 0;
    const avgMood = moodCount > 0 ? moodSum / moodCount : null;

    return { last30, overallPct, closedDays, avgMood };
  }, [todayKey, days, habits, getRunningSecondsFor]);

  const last14 = useMemo(() => getLastNDays(todayKey, 14), [todayKey]);
  const last7 = useMemo(() => getLastNDays(todayKey, 7), [todayKey]);

  const habitStats = useMemo(() => {
    return habits.map((h) => {
      let planned = 0;
      let done = 0;
      let skipped = 0;

      for (const dk of summary30.last30) {
        if (!isHabitScheduledOnDate(h, dk)) continue;
        const day = days[dk];
        if (isHabitSkippedOnDay(h, day)) {
          skipped++;
          continue;
        }
        planned++;
        if (isHabitDoneOnDay(h, day, getRunningSecondsFor(dk, h.id))) {
          done++;
        }
      }

      const pct = planned > 0 ? Math.round((done / planned) * 100) : 0;
      return { habit: h, planned, done, skipped, pct };
    });
  }, [habits, summary30.last30, days, getRunningSecondsFor]);

  const getHeatmapLevelClass = (dateKey: string): string => {
    if (dateKey > todayKey) return 'heatmap-cell--future';
    const { done, total, ratio } = getDayCompletionRatio(dateKey);
    if (done === 0 || total === 0) return '';
    if (ratio >= 0.99) return 'heatmap-cell--l4';
    if (ratio >= 0.66) return 'heatmap-cell--l3';
    if (ratio >= 0.34) return 'heatmap-cell--l2';
    return 'heatmap-cell--l1';
  };

  const avgMoodEmoji =
    summary30.avgMood !== null
      ? (MOOD_OPTIONS.find((m) => m.value === Math.round(summary30.avgMood!))?.emoji ?? '🙂')
      : '—';

  return (
    <div>
      <header className="view-header">
        <div className="day-date-label">Спокойный прогресс за 30 дней</div>
        <h1 className="day-title">Статистика</h1>
        <p className="day-subtitle">
          Без давления стриков — важна общая стабильность
        </p>
      </header>

      <div className="stats-kpi-grid">
        <div className="card stats-kpi-card">
          <div className="stats-kpi-value">{summary30.overallPct}%</div>
          <div className="stats-kpi-label">Стабильность</div>
        </div>
        <div className="card stats-kpi-card">
          <div className="stats-kpi-value">{summary30.closedDays}</div>
          <div className="stats-kpi-label">Закрыто дней</div>
        </div>
        <div className="card stats-kpi-card">
          <div className="stats-kpi-value">
            {summary30.avgMood !== null ? `${avgMoodEmoji} ${summary30.avgMood.toFixed(1)}` : '—'}
          </div>
          <div className="stats-kpi-label">Настроение</div>
        </div>
      </div>

      {/* 12-week Activity Heatmap */}
      <section className="card heatmap-card" aria-label="Тепловая карта активности">
        <div className="heatmap-top">
          <h2 className="heatmap-title">Карта 12 недель</h2>
          <div className="heatmap-legend" aria-hidden="true">
            <span>Меньше</span>
            <span className="heatmap-legend-dot" style={{ background: 'var(--fill-quaternary)' }} />
            <span className="heatmap-legend-dot heatmap-cell--l1" />
            <span className="heatmap-legend-dot heatmap-cell--l2" />
            <span className="heatmap-legend-dot heatmap-cell--l3" />
            <span className="heatmap-legend-dot heatmap-cell--l4" />
            <span>100%</span>
          </div>
        </div>

        <div className="heatmap-months">
          {heatmapData.monthLabels.map((lbl, idx) => (
            <span key={idx}>{lbl}</span>
          ))}
        </div>

        <div className="heatmap-body">
          <div className="heatmap-day-labels" aria-hidden="true">
            <span>Пн</span>
            <span />
            <span>Ср</span>
            <span />
            <span>Пт</span>
            <span />
            <span>Вс</span>
          </div>

          <div className="heatmap-columns">
            {heatmapData.columns.map((col, colIdx) => (
              <div key={colIdx} className="heatmap-col">
                {col.map((dateKey) => {
                  const comp = getDayCompletionRatio(dateKey);
                  const isFuture = dateKey > todayKey;
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isFuture}
                      className={`heatmap-cell ${getHeatmapLevelClass(dateKey)}`}
                      onClick={() => onJumpToDate(dateKey)}
                      title={
                        isFuture
                          ? formatShortDayMonth(dateKey)
                          : `${formatShortDayMonth(dateKey)}: ${comp.done}/${comp.total}`
                      }
                      aria-label={`${formatShortDayMonth(dateKey)}: выполнено ${comp.done} из ${comp.total}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Per-habit consistency */}
      <section className="section-block" aria-label="Стабильность привычек">
        <div className="section-header">
          <h2 className="section-title">Привычки за 30 дней</h2>
        </div>

        <div className="card habits-card">
          {habitStats.length === 0 ? (
            <div className="empty-state">Добавь привычки, чтобы видеть их стабильность</div>
          ) : (
            habitStats.map(({ habit, done, planned, skipped, pct }) => (
              <div key={habit.id} className="habit-stat-row">
                <div className="habit-stat-top">
                  <div className="habit-stat-name">
                    <span>{habit.emoji}</span>
                    <span>{habit.title}</span>
                  </div>
                  <span className="habit-stat-pct">{pct}%</span>
                </div>

                <div className="habit-progress-track" style={{ marginBottom: 0 }}>
                  <div
                    className={`habit-progress-fill ${pct >= 80 ? 'habit-progress-fill--done' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="habit-stat-meta">
                  <span>
                    {done} из {planned} дн.{skipped > 0 ? ` · отдых: ${skipped}` : ''}
                  </span>
                  <div className="mini-dots-row" title="Последние 14 дней">
                    {last14.map((dk) => {
                      const day = days[dk];
                      const scheduled = isHabitScheduledOnDate(habit, dk);
                      const isSkip = isHabitSkippedOnDay(habit, day);
                      const isDone = isHabitDoneOnDay(
                        habit,
                        day,
                        getRunningSecondsFor(dk, habit.id),
                      );
                      return (
                        <span
                          key={dk}
                          className={[
                            'mini-dot',
                            isDone ? 'mini-dot--done' : '',
                            isSkip ? 'mini-dot--skip' : '',
                            !scheduled ? 'mini-dot--off' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Last 7 days mood strip */}
      <section className="section-block" aria-label="Настроение за 7 дней">
        <div className="section-header">
          <h2 className="section-title">Настроение за неделю</h2>
        </div>
        <div className="card mood-card">
          <div className="mood-stats-row">
            {last7.map((dk) => {
              const moodVal = days[dk]?.mood;
              const opt = MOOD_OPTIONS.find((m) => m.value === moodVal);
              return (
                <button
                  key={dk}
                  type="button"
                  className="mood-stat-day"
                  onClick={() => onJumpToDate(dk)}
                  title={days[dk]?.note || formatShortDayMonth(dk)}
                >
                  <span className="mood-stat-emoji">{opt ? opt.emoji : '·'}</span>
                  <span className="mood-stat-date">{formatShortDayMonth(dk).split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
