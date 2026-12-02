import { ChangeEvent, useRef } from 'react';
import { Download, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { AppSettings, Habit } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  habits: Habit[];
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onResetDemo: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  habits,
  onClose,
  onUpdateSettings,
  onExport,
  onImport,
  onResetDemo,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
    }
    e.target.value = '';
  };

  const handleHabitLinkChange = (habitId: string) => {
    const found = habits.find((h) => h.id === habitId);
    onUpdateSettings({
      ...settings,
      weeklyGoal: {
        ...settings.weeklyGoal,
        habitId,
        emoji: found?.emoji ?? settings.weeklyGoal.emoji,
        label: found ? `${found.title} на неделе` : settings.weeklyGoal.label,
      },
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="modal-header">
          <h3 className="modal-title">Настройки</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть">
            <X size={18} />
          </button>
        </div>

        <div className="settings-group">
          <h4 className="settings-group-title">Оформление iOS</h4>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${settings.theme === 'light' ? 'segmented-btn--active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
            >
              ☀️ Светлая
            </button>
            <button
              type="button"
              className={`segmented-btn ${settings.theme === 'dark' ? 'segmented-btn--active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
            >
              🌙 Тёмная
            </button>
          </div>
        </div>

        <div className="settings-group">
          <h4 className="settings-group-title">Недельная цель в календаре</h4>
          <div className="field">
            <label className="field-label" htmlFor="weekly-habit-select">
              Отслеживаемая привычка
            </label>
            <select
              id="weekly-habit-select"
              className="field-input"
              value={settings.weeklyGoal.habitId}
              onChange={(e) => handleHabitLinkChange(e.target.value)}
            >
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.emoji} {h.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field field-row">
            <div>
              <label className="field-label" htmlFor="weekly-label-input">
                Подпись
              </label>
              <input
                id="weekly-label-input"
                className="field-input"
                type="text"
                value={settings.weeklyGoal.label}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    weeklyGoal: { ...settings.weeklyGoal, label: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="field-label" htmlFor="weekly-target-input">
                Дней в неделю (0 — скрыть)
              </label>
              <input
                id="weekly-target-input"
                className="field-input"
                type="number"
                min={0}
                max={7}
                value={settings.weeklyGoal.targetDays}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    weeklyGoal: {
                      ...settings.weeklyGoal,
                      targetDays: Math.min(7, Math.max(0, Number(e.target.value) || 0)),
                    },
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="settings-group">
          <h4 className="settings-group-title">Звуки и отклик</h4>
          <div className="toggle-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <div>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>Звуковые сигналы</div>
                <div className="habit-sub">При закрытии дня, галочках и цели таймера</div>
              </div>
            </div>
            <button
              type="button"
              className={`switch ${settings.soundEnabled ? 'switch--on' : ''}`}
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  soundEnabled: !settings.soundEnabled,
                })
              }
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>

        <div className="settings-group">
          <h4 className="settings-group-title">Резервная копия (JSON)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            <button type="button" className="secondary-btn" onClick={onExport}>
              <Download size={16} />
              Экспорт
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              Импорт
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>

          <button
            type="button"
            className="secondary-btn danger-btn"
            onClick={() => {
              if (window.confirm('Сбросить все данные к стартовым примерам?')) {
                onResetDemo();
                onClose();
              }
            }}
          >
            <RotateCcw size={15} />
            Сбросить к примерам
          </button>
        </div>
      </div>
    </div>
  );
}
