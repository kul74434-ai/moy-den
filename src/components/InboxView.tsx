import { FormEvent, useState } from 'react';
import { CalendarPlus, Check, Plus, Sunrise, X } from 'lucide-react';
import { TaskItem } from '../types';

interface InboxViewProps {
  tasks: TaskItem[];
  onQuickAdd: (title: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveToToday: (taskId: string) => void;
  onMoveToTomorrow: (taskId: string) => void;
}

export function InboxView({
  tasks,
  onQuickAdd,
  onToggleTask,
  onDeleteTask,
  onMoveToToday,
  onMoveToTomorrow,
}: InboxViewProps) {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onQuickAdd(cleaned);
    setDraft('');
  };

  const openCount = tasks.filter((t) => !t.done).length;

  return (
    <div>
      <header className="view-header">
        <div className="day-date-label">Задачи без даты</div>
        <h1 className="day-title">Входящие</h1>
        <p className="day-subtitle">
          {openCount === 0
            ? 'Пусто — все мысли разобраны'
            : `В очереди ${openCount} — перенеси в план, когда будешь готов`}
        </p>
      </header>

      <form className="inbox-quick-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="inbox-quick-input"
          placeholder="Быстро записать идею или задачу..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          className="inbox-quick-submit"
          disabled={!draft.trim()}
          aria-label="Добавить во входящие"
        >
          <Plus size={20} strokeWidth={2.6} />
        </button>
      </form>

      <div className="card tasks-card">
        {tasks.length === 0 ? (
          <div className="empty-state">
            Сюда удобно скидывать всё, что пришло в голову, без привязки к дате.
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="inbox-item">
              <div className="inbox-item-top">
                <button
                  type="button"
                  className={`task-check-btn ${task.done ? 'task-check-btn--done' : ''}`}
                  onClick={() => onToggleTask(task.id)}
                  aria-label={task.done ? 'Вернуть задачу' : 'Выполнить задачу'}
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
                  aria-label={`Удалить: ${task.title}`}
                >
                  <X size={15} />
                </button>
              </div>

              {!task.done && (
                <div className="inbox-item-actions">
                  <button
                    type="button"
                    className="inbox-move-btn"
                    onClick={() => onMoveToToday(task.id)}
                  >
                    <CalendarPlus size={12} />
                    На сегодня
                  </button>
                  <button
                    type="button"
                    className="inbox-move-btn inbox-move-btn--secondary"
                    onClick={() => onMoveToTomorrow(task.id)}
                  >
                    <Sunrise size={12} />
                    На завтра
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
