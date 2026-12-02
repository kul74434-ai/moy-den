export const MOOD_OPTIONS = [
  { value: 1, emoji: '😫', label: 'Тяжёлый день' },
  { value: 2, emoji: '😕', label: 'Так себе' },
  { value: 3, emoji: '😐', label: 'Спокойно' },
  { value: 4, emoji: '🙂', label: 'Хорошо' },
  { value: 5, emoji: '🤩', label: 'Отлично!' },
];

interface MoodCheckInProps {
  mood?: number;
  note?: string;
  onChangeMood: (mood: number | undefined) => void;
  onChangeNote: (note: string) => void;
}

export function MoodCheckIn({ mood, note, onChangeMood, onChangeNote }: MoodCheckInProps) {
  const activeOption = MOOD_OPTIONS.find((m) => m.value === mood);

  return (
    <section className="section-block" aria-label="Настроение и заметка дня">
      <div className="card mood-card">
        <div className="mood-header">
          <span className="mood-title">Как прошёл день?</span>
          {activeOption && <span className="mood-selected-label">{activeOption.label}</span>}
        </div>

        <div className="mood-row">
          {MOOD_OPTIONS.map((opt) => {
            const isSelected = mood === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`mood-btn ${isSelected ? 'mood-btn--active' : ''}`}
                onClick={() => onChangeMood(isSelected ? undefined : opt.value)}
                title={opt.label}
                aria-label={opt.label}
                aria-pressed={isSelected}
              >
                {opt.emoji}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          className="mood-note-input"
          placeholder="Короткая заметка о дне (необязательно)..."
          value={note ?? ''}
          onChange={(e) => onChangeNote(e.target.value)}
          maxLength={220}
        />
      </div>
    </section>
  );
}
