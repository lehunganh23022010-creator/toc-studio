import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  MessageSquare,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { BookProject, Language, Scene, SceneComment, SceneStatus } from '../types';
import { STATUS_LABELS, translations } from '../i18n';
import {
  countWords,
  estimateReadMinutes,
  formatNumber,
  formatRelativeDate,
  makeId,
} from '../utils/wordCount';

interface SceneEditorModalProps {
  project: BookProject;
  scene: Scene;
  lang: Language;
  betaMode: boolean;
  editorFontSize: number;
  authorName: string;
  onChangeFontSize: (size: number) => void;
  onUpdateScene: (updated: Scene, countsAsWriting?: boolean) => void;
  onDeleteScene: (sceneId: string) => void;
  onSelectScene: (sceneId: string) => void;
  onClose: () => void;
}

export function SceneEditorModal({
  project,
  scene,
  lang,
  betaMode,
  editorFontSize,
  authorName,
  onChangeFontSize,
  onUpdateScene,
  onDeleteScene,
  onSelectScene,
  onClose,
}: SceneEditorModalProps) {
  const t = translations[lang].editor;
  const [mode, setMode] = useState<'write' | 'read'>(betaMode ? 'read' : 'write');
  const [sideSheet, setSideSheet] = useState<'details' | 'comments' | null>(null);
  const [newComment, setNewComment] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 32}px`;
  }, []);

  useEffect(() => {
    if (mode !== 'write' || betaMode) return;
    resizeTextarea();
    const id = requestAnimationFrame(resizeTextarea);
    window.addEventListener('resize', resizeTextarea);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', resizeTextarea);
    };
  }, [mode, betaMode, scene.id, scene.content, editorFontSize, resizeTextarea]);

  const sortedScenes = [...project.scenes].sort((a, b) => a.order - b.order);
  const currentIdx = sortedScenes.findIndex((s) => s.id === scene.id);
  const prevScene = currentIdx > 0 ? sortedScenes[currentIdx - 1] : null;
  const nextScene = currentIdx < sortedScenes.length - 1 ? sortedScenes[currentIdx + 1] : null;

  const words = countWords(scene.content);
  const readMins = estimateReadMinutes(words);

  const handleToggleCharacter = (charId: string) => {
    const exists = scene.characterIds.includes(charId);
    const nextIds = exists
      ? scene.characterIds.filter((id) => id !== charId)
      : [...scene.characterIds, charId];
    onUpdateScene({ ...scene, characterIds: nextIds, updatedAt: new Date().toISOString() });
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const cmt: SceneComment = {
      id: makeId('cmt'),
      author: authorName || (betaMode ? 'Beta Reader' : 'Author'),
      role: betaMode ? 'beta' : 'author',
      text: newComment.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdateScene({
      ...scene,
      comments: [...scene.comments, cmt],
      updatedAt: new Date().toISOString(),
    });
    setNewComment('');
  };

  const handleToggleResolve = (commentId: string) => {
    onUpdateScene({
      ...scene,
      comments: scene.comments.map((c) =>
        c.id === commentId ? { ...c, resolved: !c.resolved } : c
      ),
    });
  };

  return (
    <div className="editor-overlay">
      {/* Top Bar */}
      <header className="editor-topbar">
        <button className="btn btn-ghost btn-sm" onClick={onClose}>
          <ArrowLeft size={16} />
          <span className="text-sm">{t.back}</span>
        </button>

        {!betaMode && (
          <div className="segmented">
            <button
              className={mode === 'write' ? 'active' : ''}
              onClick={() => setMode('write')}
            >
              {t.editMode}
            </button>
            <button
              className={mode === 'read' ? 'active' : ''}
              onClick={() => setMode('read')}
            >
              {t.readMode}
            </button>
          </div>
        )}

        <div className="row" style={{ gap: 2 }}>
          <button
            className="icon-btn"
            onClick={() => setSideSheet('comments')}
            title={t.comments}
          >
            <MessageSquare size={18} />
            {scene.comments.length > 0 && <span className="icon-badge-dot" />}
          </button>
          <button
            className="icon-btn"
            onClick={() => setSideSheet('details')}
            title={t.details}
          >
            <Info size={18} />
          </button>
        </div>
      </header>

      {/* Main Writing / Reading Canvas */}
      <div className="editor-scroll">
        <div className="editor-inner">
          {mode === 'write' && !betaMode ? (
            <input
              className="editor-title-input"
              value={scene.title}
              placeholder={t.sceneTitle}
              onChange={(e) =>
                onUpdateScene({
                  ...scene,
                  title: e.target.value,
                  updatedAt: new Date().toISOString(),
                  dirty: true,
                })
              }
            />
          ) : (
            <h1 className="editor-title-input" style={{ marginBottom: 10 }}>
              {scene.title}
            </h1>
          )}

          <div className="editor-meta-line">
            <span className="tab-tag">{scene.tabName}</span>
            <span className={`status-pill status-${scene.status}`}>
              {STATUS_LABELS[lang][scene.status]}
            </span>
            {scene.location && <span>{scene.location}</span>}
            {scene.dirty && (
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>● {t.dirtyHint}</span>
            )}
          </div>

          {mode === 'write' && !betaMode ? (
            <textarea
              ref={textareaRef}
              className="editor-textarea"
              style={{ fontSize: editorFontSize, overflow: 'hidden' }}
              value={scene.content}
              placeholder={t.placeholder}
              onChange={(e) => {
                onUpdateScene(
                  {
                    ...scene,
                    content: e.target.value,
                    updatedAt: new Date().toISOString(),
                    dirty: true,
                  },
                  true
                );
              }}
            />
          ) : (
            <div className="editor-reader" style={{ fontSize: editorFontSize }}>
              {scene.content.trim() ? (
                scene.content
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
              ) : (
                <p className="muted" style={{ fontStyle: 'italic' }}>
                  {t.placeholder}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer Status Bar */}
      <footer className="editor-footer">
        <div className="row" style={{ gap: 10 }}>
          <span>
            <strong>{formatNumber(words)}</strong> {t.words}
          </span>
          {readMins > 0 && (
            <span>
              · {readMins} {t.minRead}
            </span>
          )}
          <div className="row" style={{ gap: 2, marginLeft: 4 }}>
            <button
              className="mini-icon-btn"
              onClick={() => onChangeFontSize(Math.max(14, editorFontSize - 1))}
              title={t.fontSmaller}
            >
              <span className="text-xs">A-</span>
            </button>
            <button
              className="mini-icon-btn"
              onClick={() => onChangeFontSize(Math.min(24, editorFontSize + 1))}
              title={t.fontLarger}
            >
              <span className="text-xs" style={{ fontWeight: 700 }}>A+</span>
            </button>
          </div>
        </div>

        <div className="row" style={{ gap: 4 }}>
          <button
            className="mini-icon-btn"
            disabled={!prevScene}
            style={{ opacity: prevScene ? 1 : 0.3 }}
            onClick={() => prevScene && onSelectScene(prevScene.id)}
            title={t.prevScene}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="mini-icon-btn"
            disabled={!nextScene}
            style={{ opacity: nextScene ? 1 : 0.3 }}
            onClick={() => nextScene && onSelectScene(nextScene.id)}
            title={t.nextScene}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </footer>

      {/* Details Sheet */}
      {sideSheet === 'details' && (
        <div className="modal-backdrop" onClick={() => setSideSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">{t.details}</h3>
              <button className="icon-btn" onClick={() => setSideSheet(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="sheet-body">
              <div>
                <label className="field-label">{t.tabName}</label>
                <input
                  className="input"
                  value={scene.tabName}
                  disabled={betaMode}
                  onChange={(e) =>
                    onUpdateScene({ ...scene, tabName: e.target.value, dirty: true })
                  }
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label">{t.chapter}</label>
                  <select
                    className="select"
                    value={scene.chapterId}
                    disabled={betaMode}
                    onChange={(e) =>
                      onUpdateScene({ ...scene, chapterId: e.target.value })
                    }
                  >
                    {project.chapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {lang === 'vi' ? `Chương ${ch.number}` : `Ch. ${ch.number}`}: {ch.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">{t.status}</label>
                  <select
                    className="select"
                    value={scene.status}
                    disabled={betaMode}
                    onChange={(e) =>
                      onUpdateScene({ ...scene, status: e.target.value as SceneStatus })
                    }
                  >
                    {(['idea', 'drafting', 'editing', 'done'] as SceneStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[lang][st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label">{t.location}</label>
                  <input
                    className="input"
                    value={scene.location}
                    disabled={betaMode}
                    onChange={(e) =>
                      onUpdateScene({ ...scene, location: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">{t.timeframe}</label>
                  <input
                    className="input"
                    value={scene.timeframe}
                    disabled={betaMode}
                    onChange={(e) =>
                      onUpdateScene({ ...scene, timeframe: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="field-label">{t.characters}</label>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {project.characters.map((ch) => {
                    const active = scene.characterIds.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={betaMode}
                        className={`chip ${active ? 'active' : ''}`}
                        onClick={() => handleToggleCharacter(ch.id)}
                      >
                        {ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="field-label">{t.authorNotes}</label>
                <textarea
                  className="textarea"
                  rows={3}
                  disabled={betaMode}
                  placeholder={t.notesPlaceholder}
                  value={scene.notes}
                  onChange={(e) => onUpdateScene({ ...scene, notes: e.target.value })}
                />
              </div>

              {!betaMode && (
                <button
                  className="btn btn-danger btn-block"
                  onClick={() => {
                    if (window.confirm(t.confirmDelete)) {
                      onDeleteScene(scene.id);
                      onClose();
                    }
                  }}
                >
                  <Trash2 size={15} /> {t.deleteScene}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Comments Sheet */}
      {sideSheet === 'comments' && (
        <div className="modal-backdrop" onClick={() => setSideSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">
                {t.comments} ({scene.comments.length})
              </h3>
              <button className="icon-btn" onClick={() => setSideSheet(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="sheet-body">
              {scene.comments.length === 0 ? (
                <p className="muted text-sm" style={{ textAlign: 'center', margin: '12px 0' }}>
                  {t.noComments}
                </p>
              ) : (
                <div className="stack-sm">
                  {scene.comments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className="card"
                      style={{
                        padding: 12,
                        opacity: cmt.resolved ? 0.6 : 1,
                      }}
                    >
                      <div className="row-between" style={{ marginBottom: 4 }}>
                        <div className="row" style={{ gap: 6 }}>
                          <strong className="text-sm">{cmt.author}</strong>
                          <span className={`status-pill status-${cmt.role === 'beta' ? 'done' : 'idea'}`}>
                            {cmt.role === 'beta'
                              ? t.roleBeta
                              : cmt.role === 'editor'
                                ? t.roleEditor
                                : t.roleAuthor}
                          </span>
                        </div>
                        <span className="text-xs muted">
                          {formatRelativeDate(cmt.createdAt, lang)}
                        </span>
                      </div>
                      <p className="text-sm" style={{ margin: '0 0 8px', lineHeight: 1.45 }}>
                        {cmt.text}
                      </p>
                      {!betaMode && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 8px' }}
                          onClick={() => handleToggleResolve(cmt.id)}
                        >
                          <Check size={13} /> {cmt.resolved ? t.reopen : t.resolve}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddComment} className="stack-sm" style={{ marginTop: 6 }}>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder={t.addCommentPlaceholder}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <button className="btn btn-primary btn-block" type="submit">
                  <Send size={14} /> {t.sendComment}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
