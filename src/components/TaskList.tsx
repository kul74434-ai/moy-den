import { ArrowRight, Check, X } from 'lucide-react';
import { TaskItem } from '../types';
import { getTodayKey } from '../utils/dates';

interface TaskListProps {
  selectedDate: string;
  tasks: TaskItem[];
  yesterdayUnfinishedCount: number;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onCarryToTomorrow: () => void;
  onPullFromYesterday: () => void;
}

export function TaskList({
  selectedDate,
  tasks,
  yesterdayUnfinishedCount,
  onToggleTask,
  onDeleteTask,
  onCarryToTomorrow,
  onPullFromYesterday,
}: TaskListProps) {
  const isToday = selectedDate === getTodayKey();
  const completedCount = tasks.filter((t) => t.done).length;
  const unfinishedCount = tasks.length - completedCount;

  return (
    <section className="section-block" aria-label="Задачи">
      <div className="section-header">
        <h2 className="section-title">
          {isToday ? 'Задачи на сегодня' : 'Задачи на этот день'}
        </h2>
        <span className="section-counter">
          {completedCount} из {tasks.length}
        </span>
      </div>

      <div className="card tasks-card">
        {tasks.length === 0 ? (
          <div className="empty-state">
            Задач пока нет — нажми кнопку «+ Задача» внизу, чтобы запланировать дела.
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="task-item">
              <button
                type="button"
                className={`task-check-btn ${task.done ? 'task-check-btn--done' : ''}`}
                onClick={() => onToggleTask(task.id)}
                aria-label={task.done ? 'Вернуть задачу в работу' : 'Выполнить задачу'}
                aria-pressed={task.done}
              >
                {task.done && <Check size={14} strokeWidth={2.8} />}
              </button>

              <button
                type="button"
                className={`task-text-btn ${task.done ? 'task-text-btn--done' : ''}`}
                onClick={() => onToggleTask(task.id)}
              >
                {task.title}
              </button>

              <button
                type="button"
                className="task-delete-btn"
                onClick={() => onDeleteTask(task.id)}
                aria-label={`Удалить задачу: ${task.title}`}
              >
                <X size={15} />
              </button>
            </div>
          ))
        )}
      </div>

      {isToday && yesterdayUnfinishedCount > 0 && (
        <div className="carry-banner">
          <span>Со вчера осталось задач: {yesterdayUnfinishedCount}</span>
          <button type="button" className="carry-btn" onClick={onPullFromYesterday}>
            Перенести сюда
          </button>
        </div>
      )}

      {unfinishedCount > 0 && (
        <div className="carry-banner">
          <span>Невыполненные ({unfinishedCount}) можно перенести на следующий день</span>
          <button type="button" className="carry-btn" onClick={onCarryToTomorrow}>
            На завтра
            <ArrowRight size={13} />
          </button>
        </div>
      )}
    </section>
  );
}
