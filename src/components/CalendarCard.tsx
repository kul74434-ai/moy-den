import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  WEEKDAYS_SHORT,
  addDays,
  addMonths,
  formatMonthTitle,
  formatWeekRange,
  getMonthGrid,
  getTodayKey,
  getWeekDays,
  parseDateKey,
} from '../utils/dates';
import { WeeklyGoal } from '../types';

export interface DaySummary {
  hasProgress: boolean;
  isComplete: boolean;
  hasDot: boolean;
}

interface CalendarCardProps {
  selectedDate: string;
  viewAnchorDate: string;
  mode: 'week' | 'month';
  onModeChange: (mode: 'week' | 'month') => void;
  onSelectDate: (dateKey: string) => void;
  onShiftAnchor: (nextAnchorKey: string) => void;
  getDaySummary: (dateKey: string) => DaySummary;
  weeklyGoal: WeeklyGoal;
  weeklyGoalDone: number;
}

export function CalendarCard({
  selectedDate,
  viewAnchorDate,
  mode,
  onModeChange,
  onSelectDate,
  onShiftAnchor,
  getDaySummary,
  weeklyGoal,
  weeklyGoalDone,
}: CalendarCardProps) {
  const todayKey = getTodayKey();
  const weekKeys = getWeekDays(viewAnchorDate);
  const monthCells = mode === 'month' ? getMonthGrid(viewAnchorDate) : [];

  const handlePrev = () => {
    onShiftAnchor(mode === 'week' ? addDays(viewAnchorDate, -7) : addMonths(viewAnchorDate, -1));
  };

  const handleNext = () => {
    onShiftAnchor(mode === 'week' ? addDays(viewAnchorDate, 7) : addMonths(viewAnchorDate, 1));
  };

  const rangeLabel =
    mode === 'week' ? formatWeekRange(weekKeys) : formatMonthTitle(viewAnchorDate);

  const weeklyGoalComplete =
    weeklyGoal.targetDays > 0 && weeklyGoalDone >= weeklyGoal.targetDays;

  return (
    <section className="card calendar-card" aria-label="Календарь">
      <div className="calendar-nav">
        <div className="calendar-nav-group">
          <button
            type="button"
            className="calendar-arrow"
            onClick={handlePrev}
            aria-label={mode === 'week' ? 'Предыдущая неделя' : 'Предыдущий месяц'}
          >
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>

          <span className="calendar-range-label">{rangeLabel}</span>

          <button
            type="button"
            className="calendar-arrow"
            onClick={handleNext}
            aria-label={mode === 'week' ? 'Следующая неделя' : 'Следующий месяц'}
          >
            <ChevronRight size={18} strokeWidth={2.2} />
          </button>
        </div>

        <div className="ios-segmented" role="tablist" aria-label="Режим календаря">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'week'}
            className={`ios-segmented-btn ${mode === 'week' ? 'ios-segmented-btn--active' : ''}`}
            onClick={() => onModeChange('week')}
          >
            Неделя
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'month'}
            className={`ios-segmented-btn ${mode === 'month' ? 'ios-segmented-btn--active' : ''}`}
            onClick={() => onModeChange('month')}
          >
            Месяц
          </button>
        </div>
      </div>

      <div className="calendar-weekdays">
        {WEEKDAYS_SHORT.map((wd) => (
          <span key={wd} className="calendar-weekday">
            {wd}
          </span>
        ))}
      </div>

      <div className="calendar-grid">
        {mode === 'week'
          ? weekKeys.map((key) => {
              const dt = parseDateKey(key);
              const summary = getDaySummary(key);
              const isSelected = key === selectedDate;
              const isToday = key === todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  className="calendar-day-btn"
                  onClick={() => onSelectDate(key)}
                  aria-pressed={isSelected}
                >
                  <span
                    className={[
                      'calendar-day-circle',
                      summary.hasProgress ? 'calendar-day-circle--has-progress' : '',
                      summary.isComplete ? 'calendar-day-circle--complete' : '',
                      isToday ? 'calendar-day-circle--today' : '',
                      isSelected ? 'calendar-day-circle--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {dt.getDate()}
                  </span>
                  <span
                    className={`calendar-day-dot ${summary.hasDot ? 'calendar-day-dot--active' : ''}`}
                  />
                </button>
              );
            })
          : monthCells.map((cell) => {
              const summary = getDaySummary(cell.key);
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === todayKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`calendar-day-btn ${cell.inCurrentMonth ? '' : 'calendar-day-btn--outside'}`}
                  onClick={() => onSelectDate(cell.key)}
                  aria-pressed={isSelected}
                >
                  <span
                    className={[
                      'calendar-day-circle',
                      summary.hasProgress ? 'calendar-day-circle--has-progress' : '',
                      summary.isComplete ? 'calendar-day-circle--complete' : '',
                      isToday ? 'calendar-day-circle--today' : '',
                      isSelected ? 'calendar-day-circle--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {cell.dayNumber}
                  </span>
                  <span
                    className={`calendar-day-dot ${summary.hasDot ? 'calendar-day-dot--active' : ''}`}
                  />
                </button>
              );
            })}
      </div>

      {weeklyGoal.targetDays > 0 && (
        <div className="weekly-goal-row">
          <div className="weekly-goal-left">
            <span className="weekly-goal-emoji">{weeklyGoal.emoji}</span>
            <span>{weeklyGoal.label}</span>
          </div>
          <span
            className={`weekly-goal-pill ${weeklyGoalComplete ? 'weekly-goal-pill--done' : ''}`}
          >
            {weeklyGoalDone} из {weeklyGoal.targetDays}
          </span>
        </div>
      )}
    </section>
  );
}
