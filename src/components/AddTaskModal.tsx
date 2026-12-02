import { FormEvent, useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { addDays, formatHeaderDate, getTodayKey } from '../utils/dates';

interface AddTaskModalProps {
  isOpen: boolean;
  defaultDate: string;
  defaultToInbox?: boolean;
  onClose: () => void;
  onAddTask: (title: string, dateKey: string | null) => void;
}

export function AddTaskModal({
  isOpen,
  defaultDate,
  defaultToInbox = false,
  onClose,
  onAddTask,
}: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [toInbox, setToInbox] = useState(defaultToInbox);
  const [dateKey, setDateKey] = useState(defaultDate);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDateKey(defaultDate);
      setToInbox(defaultToInbox);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, defaultDate, defaultToInbox]);

  if (!isOpen) return null;

  const today = getTodayKey();
  const tomorrow = addDays(today, 1);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    onAddTask(cleaned, toInbox ? null : dateKey);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="modal-header">
          <h3 className="modal-title">Новая задача</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="field-label" htmlFor="task-title-input">
              Что нужно сделать?
            </label>
            <input
              ref={inputRef}
              id="task-title-input"
              className="field-input"
              type="text"
              placeholder="Например, записать видео или купить продукты"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-date-input">
              {toInbox ? 'Без даты — попадёт во «Входящие»' : `Дата (${formatHeaderDate(dateKey)})`}
            </label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`quick-chip-btn ${!toInbox && dateKey === today ? 'quick-chip-btn--active' : ''}`}
                onClick={() => {
                  setToInbox(false);
                  setDateKey(today);
                }}
              >
                Сегодня
              </button>
              <button
                type="button"
                className={`quick-chip-btn ${!toInbox && dateKey === tomorrow ? 'quick-chip-btn--active' : ''}`}
                onClick={() => {
                  setToInbox(false);
                  setDateKey(tomorrow);
                }}
              >
                Завтра
              </button>
              <button
                type="button"
                className={`quick-chip-btn ${toInbox ? 'quick-chip-btn--active' : ''}`}
                onClick={() => setToInbox(true)}
              >
                Входящие
              </button>
            </div>
            {!toInbox && (
              <input
                id="task-date-input"
                className="field-input"
                type="date"
                value={dateKey}
                onChange={(e) => {
                  if (e.target.value) setDateKey(e.target.value);
                }}
              />
            )}
          </div>

          <button type="submit" className="primary-btn" disabled={!title.trim()}>
            <Plus size={18} />
            {toInbox ? 'Сохранить во «Входящие»' : 'Добавить задачу'}
          </button>
        </form>
      </div>
    </div>
  );
}
