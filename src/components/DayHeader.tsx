import { formatHeaderDate, formatRemainingPhrase } from '../utils/dates';

interface DayHeaderProps {
  selectedDate: string;
  completedCount: number;
  totalCount: number;
}

export function DayHeader({ selectedDate, completedCount, totalCount }: DayHeaderProps) {
  const remaining = Math.max(0, totalCount - completedCount);
  const progress = totalCount > 0 ? Math.min(1, completedCount / totalCount) : 0;
  const isComplete = totalCount > 0 && remaining === 0;

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <header className="day-header">
      <div className="day-header-text">
        <div className="day-date-label">{formatHeaderDate(selectedDate)}</div>
        <h1 className="day-title">Мой день</h1>
        <p className={`day-subtitle ${isComplete ? 'day-subtitle--done' : ''}`}>
          {formatRemainingPhrase(remaining, totalCount)}
        </p>
      </div>

      <div
        className="progress-ring-wrap"
        aria-label={`Выполнено ${completedCount} из ${totalCount}`}
      >
        <svg className="progress-ring-svg" viewBox="0 0 78 78">
          <defs>
            <linearGradient id="iosRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#007AFF" />
              <stop offset="100%" stopColor="#32ADE6" />
            </linearGradient>
            <linearGradient id="iosRingDoneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34C759" />
              <stop offset="100%" stopColor="#5CE07F" />
            </linearGradient>
          </defs>
          <circle className="progress-ring-bg" cx="39" cy="39" r={radius} />
          <circle
            className={`progress-ring-fill ${isComplete ? 'progress-ring-fill--complete' : ''}`}
            cx="39"
            cy="39"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="progress-ring-center">
          <span className="progress-ring-value">
            {completedCount}/{totalCount}
          </span>
          <span className="progress-ring-caption">сделано</span>
        </div>
      </div>
    </header>
  );
}
