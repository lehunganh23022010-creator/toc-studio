import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import type { AppSettings, BookProject } from '../types';
import { translations } from '../i18n';

interface SettingsModalProps {
  settings: AppSettings;
  project: BookProject;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateGoals: (targetWords: number, dailyGoalWords: number) => void;
  onResetSeed: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  project,
  onUpdateSettings,
  onUpdateGoals,
  onResetSeed,
  onClose,
}: SettingsModalProps) {
  const t = translations[settings.language].settings;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h3 className="sheet-title">{t.title}</h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          {/* Language */}
          <div>
            <label className="field-label">{t.language}</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className={`btn ${settings.language === 'vi' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpdateSettings({ ...settings, language: 'vi' })}
              >
                Tiếng Việt
              </button>
              <button
                className={`btn ${settings.language === 'en' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
              >
                English
              </button>
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className="field-label">{t.theme}</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className={`btn ${settings.theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
              >
                <Sun size={15} /> {t.light}
              </button>
              <button
                className={`btn ${settings.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
              >
                <Moon size={15} /> {t.dark}
              </button>
            </div>
          </div>

          {/* Author Name */}
          <div>
            <label className="field-label">{t.authorName}</label>
            <input
              className="input"
              value={settings.authorName}
              onChange={(e) => onUpdateSettings({ ...settings, authorName: e.target.value })}
            />
          </div>

          {/* Word Goals */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="field-label">{t.targetWords}</label>
              <input
                className="input"
                type="number"
                min={1000}
                step={1000}
                value={project.targetWords}
                onChange={(e) =>
                  onUpdateGoals(Math.max(1000, Number(e.target.value) || 60000), project.dailyGoalWords)
                }
              />
            </div>
            <div>
              <label className="field-label">{t.dailyGoal}</label>
              <input
                className="input"
                type="number"
                min={50}
                step={50}
                value={project.dailyGoalWords}
                onChange={(e) =>
                  onUpdateGoals(project.targetWords, Math.max(50, Number(e.target.value) || 500))
                }
              />
            </div>
          </div>

          {/* Editor font size */}
          <div>
            <label className="field-label">
              {t.editorFontSize}: {settings.editorFontSize}px
            </label>
            <input
              type="range"
              min={14}
              max={24}
              value={settings.editorFontSize}
              onChange={(e) =>
                onUpdateSettings({ ...settings, editorFontSize: Number(e.target.value) })
              }
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>

          <div className="divider" />

          <button
            className="btn btn-danger btn-block"
            onClick={() => {
              if (window.confirm(t.resetConfirm)) {
                onResetSeed();
                onClose();
              }
            }}
          >
            <RotateCcw size={15} /> {t.resetData}
          </button>
        </div>
      </div>
    </div>
  );
}
