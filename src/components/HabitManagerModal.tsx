import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Habit, HabitType } from '../types';

const EMOJI_PRESETS = [
  '💊',
  '🌅',
  '🌙',
  '🤖',
  '🏃',
  '💧',
  '📚',
  '🧘',
  '✍️',
  '🥗',
  '🎸',
  '🇬🇧',
  '🚶',
  '🧠',
  '✨',
];

interface HabitManagerModalProps {
  isOpen: boolean;
  habits: Habit[];
  onClose: () => void;
  onSaveHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
  onMoveHabit: (habitId: string, direction: -1 | 1) => void;
}

export function HabitManagerModal({
  isOpen,
  habits,
  onClose,
  onSaveHabit,
  onDeleteHabit,
  onMoveHabit,
}: HabitManagerModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [emoji, setEmoji] = useState('✨');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('каждый день');
  const [type, setType] = useState<HabitType>('check');
  const [minMinutes, setMinMinutes] = useState(30);
  const [maxMinutes, setMaxMinutes] = useState(60);

  if (!isOpen) return null;

  const openNewForm = () => {
    setEditingId(null);
    setEmoji('✨');
    setTitle('');
    setSubtitle('каждый день');
    setType('check');
    setMinMinutes(30);
    setMaxMinutes(60);
    setShowForm(true);
  };

  const openEditForm = (habit: Habit) => {
    setEditingId(habit.id);
    setEmoji(habit.emoji);
    setTitle(habit.title);
    setSubtitle(habit.subtitle);
    setType(habit.type);
    setMinMinutes(habit.minMinutes ?? 30);
    setMaxMinutes(habit.maxMinutes ?? 60);
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;

    const safeMin = Math.max(1, Number(minMinutes) || 15);
    const safeMax = Math.max(safeMin, Number(maxMinutes) || safeMin);

    const habit: Habit = {
      id: editingId ?? `habit-${Date.now()}`,
      title: cleanedTitle,
      subtitle: subtitle.trim(),
      emoji: emoji.trim() || '✨',
      type,
      ...(type === 'timer' ? { minMinutes: safeMin, maxMinutes: safeMax } : {}),
    };

    onSaveHabit(habit);
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="modal-header">
          <h3 className="modal-title">
            {showForm ? (editingId ? 'Редактировать' : 'Новая привычка') : 'Мои привычки'}
          </h3>
          <button
            type="button"
            className="modal-close"
            onClick={() => {
              if (showForm) {
                setShowForm(false);
              } else {
                onClose();
              }
            }}
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>

        {!showForm ? (
          <>
            <div className="settings-group">
              {habits.length === 0 ? (
                <div className="empty-state">Список привычек пуст</div>
              ) : (
                habits.map((h, idx) => (
                  <div key={h.id} className="manager-habit-row">
                    <div className="habit-icon-box" style={{ width: 38, height: 38, fontSize: 18 }}>
                      {h.emoji}
                    </div>
                    <div className="habit-info">
                      <div className="habit-name" style={{ fontSize: 14.5 }}>
                        {h.title}
                      </div>
                      <div className="habit-sub">
                        {h.type === 'timer'
                          ? `Таймер · цель ${h.minMinutes}–${h.maxMinutes} мин`
                          : h.subtitle || 'Чекбокс'}
                      </div>
                    </div>
                    <div className="manager-habit-actions">
                      <button
                        type="button"
                        className="small-icon-btn"
                        disabled={idx === 0}
                        onClick={() => onMoveHabit(h.id, -1)}
                        aria-label="Поднять выше"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="small-icon-btn"
                        disabled={idx === habits.length - 1}
                        onClick={() => onMoveHabit(h.id, 1)}
                        aria-label="Опустить ниже"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="small-icon-btn"
                        onClick={() => openEditForm(h)}
                        aria-label="Редактировать"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="small-icon-btn small-icon-btn--danger"
                        onClick={() => onDeleteHabit(h.id)}
                        aria-label="Удалить"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button type="button" className="primary-btn" onClick={openNewForm}>
              <Plus size={18} />
              Добавить привычку
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label">Тип привычки</label>
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${type === 'check' ? 'segmented-btn--active' : ''}`}
                  onClick={() => {
                    setType('check');
                    if (subtitle.startsWith('цель ')) setSubtitle('каждый день');
                  }}
                >
                  Обычная (галочка)
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${type === 'timer' ? 'segmented-btn--active' : ''}`}
                  onClick={() => {
                    setType('timer');
                    if (subtitle === 'каждый день') setSubtitle('цель 30 мин – 1 ч');
                  }}
                >
                  С таймером
                </button>
              </div>
            </div>

            <div className="field">
              <label className="field-label">Иконка</label>
              <div className="emoji-picker">
                {EMOJI_PRESETS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`emoji-chip ${emoji === em ? 'emoji-chip--active' : ''}`}
                    onClick={() => setEmoji(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="habit-title-input">
                Название
              </label>
              <input
                id="habit-title-input"
                className="field-input"
                type="text"
                placeholder="Например, Чтение книги"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="habit-sub-input">
                Подпись (расписание или цель)
              </label>
              <input
                id="habit-sub-input"
                className="field-input"
                type="text"
                placeholder={type === 'timer' ? 'цель 30 мин – 1 ч' : 'утром · каждый день'}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            {type === 'timer' && (
              <div className="field field-row">
                <div>
                  <label className="field-label" htmlFor="habit-min-input">
                    Минимум (мин)
                  </label>
                  <input
                    id="habit-min-input"
                    className="field-input"
                    type="number"
                    min={1}
                    max={480}
                    value={minMinutes}
                    onChange={(e) => setMinMinutes(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="habit-max-input">
                    Шкала макс. (мин)
                  </label>
                  <input
                    id="habit-max-input"
                    className="field-input"
                    type="number"
                    min={1}
                    max={480}
                    value={maxMinutes}
                    onChange={(e) => setMaxMinutes(Number(e.target.value))}
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Назад
              </button>
              <button type="submit" className="primary-btn" disabled={!title.trim()}>
                Сохранить
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
