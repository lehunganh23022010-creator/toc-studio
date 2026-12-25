import { useState } from 'react';
import { BookPlus, Check, Trash2, X } from 'lucide-react';
import type { BookProject, Language } from '../types';
import { translations } from '../i18n';
import { countWords, extractGoogleDocId, formatNumber, makeId } from '../utils/wordCount';

interface ProjectSwitcherModalProps {
  projects: BookProject[];
  activeProjectId: string;
  lang: Language;
  authorName: string;
  onSelect: (projectId: string) => void;
  onCreate: (project: BookProject) => void;
  onDelete: (projectId: string) => void;
  onClose: () => void;
}

export function ProjectSwitcherModal({
  projects,
  activeProjectId,
  lang,
  authorName,
  onSelect,
  onCreate,
  onDelete,
  onClose,
}: ProjectSwitcherModalProps) {
  const t = translations[lang].projects;
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [targetWords, setTargetWords] = useState(50000);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const docId = extractGoogleDocId(docUrl);
    const chId = makeId('ch');
    const newProj: BookProject = {
      id: makeId('proj'),
      title: title.trim(),
      subtitle: subtitle.trim() || (lang === 'vi' ? 'Dự án sách mới' : 'New book project'),
      author: authorName || 'Author',
      genre: '',
      googleDocId: docId,
      googleDocUrl: docId ? `https://docs.google.com/document/d/${docId}/edit` : '',
      targetWords: Math.max(1000, Number(targetWords) || 50000),
      dailyGoalWords: 500,
      todayWords: 0,
      streakDays: 0,
      chapters: [
        {
          id: chId,
          number: 1,
          title: lang === 'vi' ? 'Mở đầu' : 'Opening',
          summary: '',
          targetWords: 10000,
          order: 0,
        },
      ],
      scenes: [
        {
          id: makeId('sc'),
          chapterId: chId,
          tabId: '',
          tabName: 'Opening',
          title: lang === 'vi' ? 'Cảnh 1: Mở đầu' : 'Scene 1: Opening',
          content: '',
          status: 'idea',
          order: 0,
          location: '',
          timeframe: '',
          characterIds: [],
          notes: '',
          comments: [],
          updatedAt: now,
          dirty: true,
        },
      ],
      factions: [
        {
          id: 'fac-main',
          code: '1',
          name: 'Tuyến chính',
          nameEn: 'Main Cast',
          description: '',
          color: '#8C4A32',
        },
      ],
      characters: [],
      timeline: [],
      createdAt: now,
      updatedAt: now,
    };
    onCreate(newProj);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div>
            <h3 className="sheet-title">{t.title}</h3>
            <p className="text-xs muted" style={{ margin: '2px 0 0' }}>{t.subtitle}</p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="sheet-body">
          {!creating ? (
            <>
              <div className="stack-sm">
                {projects.map((p) => {
                  const words = p.scenes.reduce((s, sc) => s + countWords(sc.content), 0);
                  const isActive = p.id === activeProjectId;
                  return (
                    <div
                      key={p.id}
                      className="card card-interactive"
                      style={{
                        borderColor: isActive ? 'var(--accent)' : undefined,
                        background: isActive ? 'var(--accent-soft)' : undefined,
                      }}
                      onClick={() => {
                        onSelect(p.id);
                        onClose();
                      }}
                    >
                      <div className="row-between">
                        <div className="row" style={{ gap: 10, minWidth: 0 }}>
                          {p.coverUrl ? (
                            <img src={p.coverUrl} alt={p.title} className="project-mini-dot" />
                          ) : (
                            <div className="project-mini-dot">{p.title.slice(0, 1)}</div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                              {p.title}
                            </strong>
                            <div className="text-xs muted">
                              {formatNumber(words)} / {formatNumber(p.targetWords)} · {p.scenes.length}{' '}
                              {lang === 'vi' ? 'cảnh' : 'scenes'}
                            </div>
                          </div>
                        </div>
                        <div className="row" style={{ gap: 4 }}>
                          {isActive && (
                            <span className="status-pill status-done">
                              <Check size={11} /> {t.active}
                            </span>
                          )}
                          {projects.length > 1 && (
                            <button
                              className="mini-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(t.confirmDelete)) onDelete(p.id);
                              }}
                              title={t.deleteProject}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button className="btn btn-primary btn-block" onClick={() => setCreating(true)}>
                <BookPlus size={16} /> {t.createNew}
              </button>
            </>
          ) : (
            <form className="stack-md" onSubmit={handleCreate}>
              <div>
                <label className="field-label">{t.bookTitle}</label>
                <input
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label">{t.bookSubtitle}</label>
                <input
                  className="input"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">{t.googleDocUrl}</label>
                <input
                  className="input"
                  placeholder="https://docs.google.com/document/d/..."
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">{t.targetWords}</label>
                <input
                  className="input"
                  type="number"
                  min={1000}
                  step={1000}
                  value={targetWords}
                  onChange={(e) => setTargetWords(Number(e.target.value))}
                />
              </div>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setCreating(false)}
                >
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {t.createBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
