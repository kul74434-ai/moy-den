import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Habit, HabitType } from '../types';
import { formatScheduleLabel } from '../utils/storage';

const EMOJI_PRESETS = [
  '💊',
  '💧',
  '🌅',
  '🌙',
  '🤖',
  '🏃',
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

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];
const DAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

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
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(ALL_DAYS);
  const [minMinutes, setMinMinutes] = useState(30);
  const [maxMinutes, setMaxMinutes] = useState(60);
  const [targetCount, setTargetCount] = useState(8);
  const [unit, setUnit] = useState('стак.');

  if (!isOpen) return null;

  const openNewForm = () => {
    setEditingId(null);
    setEmoji('💧');
    setTitle('');
    setSubtitle('каждый день');
    setType('check');
    setDaysOfWeek(ALL_DAYS);
    setMinMinutes(30);
    setMaxMinutes(60);
    setTargetCount(8);
    setUnit('стак.');
    setShowForm(true);
  };

  const openEditForm = (habit: Habit) => {
    setEditingId(habit.id);
    setEmoji(habit.emoji);
    setTitle(habit.title);
    setSubtitle(habit.subtitle);
    setType(habit.type);
    setDaysOfWeek(
      habit.daysOfWeek && habit.daysOfWeek.length > 0 ? [...habit.daysOfWeek] : ALL_DAYS,
    );
    setMinMinutes(habit.minMinutes ?? 30);
    setMaxMinutes(habit.maxMinutes ?? 60);
    setTargetCount(habit.targetCount ?? 8);
    setUnit(habit.unit ?? 'раз');
    setShowForm(true);
  };

  const toggleDay = (dayIso: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(dayIso)) {
        if (prev.length === 1) return prev; // keep at least 1 day
        return prev.filter((d) => d !== dayIso);
      }
      return [...prev, dayIso].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;

    const safeMin = Math.max(1, Number(minMinutes) || 15);
    const safeMax = Math.max(safeMin, Number(maxMinutes) || safeMin);
    const safeTarget = Math.max(1, Number(targetCount) || 1);
    const normalizedDays = daysOfWeek.length === 7 ? undefined : [...daysOfWeek].sort((a, b) => a - b);

    const habit: Habit = {
      id: editingId ?? `habit-${Date.now()}`,
      title: cleanedTitle,
      subtitle: subtitle.trim(),
      emoji: emoji.trim() || '✨',
      type,
      ...(normalizedDays ? { daysOfWeek: normalizedDays } : {}),
      ...(type === 'timer' ? { minMinutes: safeMin, maxMinutes: safeMax } : {}),
      ...(type === 'counter' ? { targetCount: safeTarget, unit: unit.trim() || 'раз' } : {}),
    };

    onSaveHabit(habit);
    setShowForm(false);
    setEditingId(null);
  };

  const describeHabit = (h: Habit) => {
    const sched = formatScheduleLabel(h.daysOfWeek);
    if (h.type === 'timer') {
      return `Таймер ${h.minMinutes}–${h.maxMinutes} мин · ${sched}`;
    }
    if (h.type === 'counter') {
      return `Счётчик ${h.targetCount ?? 8} ${h.unit ?? ''} · ${sched}`.trim();
    }
    return `Галочка · ${sched}`;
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
                      <div className="habit-sub">{describeHabit(h)}</div>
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
              <div className="segmented segmented--3">
                <button
                  type="button"
                  className={`segmented-btn ${type === 'check' ? 'segmented-btn--active' : ''}`}
                  onClick={() => setType('check')}
                >
                  Галочка
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${type === 'counter' ? 'segmented-btn--active' : ''}`}
                  onClick={() => {
                    setType('counter');
                    if (subtitle === 'каждый день') setSubtitle('цель 8 стаканов');
                  }}
                >
                  Счётчик
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${type === 'timer' ? 'segmented-btn--active' : ''}`}
                  onClick={() => {
                    setType('timer');
                    if (subtitle === 'каждый день') setSubtitle('цель 30 мин – 1 ч');
                  }}
                >
                  Таймер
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
                placeholder="Например, Вода или Чтение"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="habit-sub-input">
                Подпись
              </label>
              <input
                id="habit-sub-input"
                className="field-input"
                type="text"
                placeholder={
                  type === 'timer'
                    ? 'цель 30 мин – 1 ч'
                    : type === 'counter'
                      ? 'цель 8 стаканов'
                      : 'утром · каждый день'
                }
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            {type === 'counter' && (
              <div className="field field-row">
                <div>
                  <label className="field-label" htmlFor="habit-target-input">
                    Цель за день
                  </label>
                  <input
                    id="habit-target-input"
                    className="field-input"
                    type="number"
                    min={1}
                    max={999}
                    value={targetCount}
                    onChange={(e) => setTargetCount(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="habit-unit-input">
                    Единица
                  </label>
                  <input
                    id="habit-unit-input"
                    className="field-input"
                    type="text"
                    placeholder="стак., стр., раз"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </div>
              </div>
            )}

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

            <div className="field">
              <label className="field-label">Расписание по дням недели</label>
              <div className="weekday-picker">
                {ALL_DAYS.map((dayIso, idx) => {
                  const active = daysOfWeek.includes(dayIso);
                  return (
                    <button
                      key={dayIso}
                      type="button"
                      className={`weekday-pill ${active ? 'weekday-pill--active' : ''}`}
                      onClick={() => toggleDay(dayIso)}
                      aria-pressed={active}
                    >
                      {DAY_LABELS[idx]}
                    </button>
                  );
                })}
              </div>
              <div className="schedule-presets">
                <button
                  type="button"
                  className="timer-mini-btn"
                  onClick={() => setDaysOfWeek(ALL_DAYS)}
                >
                  Каждый день
                </button>
                <button
                  type="button"
                  className="timer-mini-btn"
                  onClick={() => setDaysOfWeek([1, 2, 3, 4, 5])}
                >
                  Будни
                </button>
                <button
                  type="button"
                  className="timer-mini-btn"
                  onClick={() => setDaysOfWeek([1, 3, 5])}
                >
                  Пн / Ср / Пт
                </button>
              </div>
            </div>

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
