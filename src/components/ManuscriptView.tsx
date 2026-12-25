import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  FolderPlus,
  MessageSquare,
  Plus,
  Search,
} from 'lucide-react';
import type { BookProject, Language, ManuscriptViewMode, Scene, SceneStatus } from '../types';
import { STATUS_LABELS, translations } from '../i18n';
import { countWords, formatNumber } from '../utils/wordCount';

interface ManuscriptViewProps {
  project: BookProject;
  lang: Language;
  betaMode: boolean;
  onOpenScene: (sceneId: string) => void;
  onCycleStatus: (sceneId: string) => void;
  onMoveScene: (sceneId: string, direction: 'up' | 'down') => void;
  onAddScene: (chapterId: string) => void;
  onAddChapter: () => void;
}

type StatusFilter = 'all' | 'empty' | SceneStatus;

export function ManuscriptView({
  project,
  lang,
  betaMode,
  onOpenScene,
  onCycleStatus,
  onMoveScene,
  onAddScene,
  onAddChapter,
}: ManuscriptViewProps) {
  const t = translations[lang].manuscript;
  const [viewMode, setViewMode] = useState<ManuscriptViewMode>('chapters');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();
  const filteredScenes = [...project.scenes]
    .sort((a, b) => a.order - b.order)
    .filter((sc) => {
      if (statusFilter === 'empty' && countWords(sc.content) > 0) return false;
      if (statusFilter !== 'all' && statusFilter !== 'empty' && sc.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const charMatch = sc.characterIds.some((cid) =>
        project.characters.find((c) => c.id === cid)?.name.toLowerCase().includes(q)
      );
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.tabName.toLowerCase().includes(q) ||
        sc.location.toLowerCase().includes(q) ||
        sc.content.toLowerCase().includes(q) ||
        charMatch
      );
    });

  const sortedChapters = [...project.chapters].sort((a, b) => a.order - b.order);

  const renderSceneCard = (sc: Scene, index: number, total: number) => {
    const words = countWords(sc.content);
    const excerpt = sc.content
      .replace(/[*_#`>]/g, '')
      .trim()
      .slice(0, 140);
    const commentCount = sc.comments.length;

    return (
      <div
        key={sc.id}
        className="scene-card"
        style={
          sc.nestingLevel && sc.nestingLevel > 0
            ? { marginLeft: 18, borderLeft: '2px solid var(--accent)' }
            : undefined
        }
        onClick={() => onOpenScene(sc.id)}
      >
        <div className="scene-card-top">
          <div style={{ minWidth: 0 }}>
            <h3 className="scene-card-title">
              {sc.nestingLevel && sc.nestingLevel > 0 && (
                <span style={{ color: 'var(--text-muted)', marginRight: 5 }}>↳</span>
              )}
              {sc.dirty && (
                <span
                  title={lang === 'vi' ? 'Chưa đồng bộ' : 'Unsynced'}
                  style={{ color: 'var(--accent)', marginRight: 5 }}
                >
                  ●
                </span>
              )}
              {sc.title}
            </h3>
          </div>
          <button
            className={`status-pill status-${sc.status}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!betaMode) onCycleStatus(sc.id);
            }}
            title={betaMode ? undefined : lang === 'vi' ? 'Chạm để đổi trạng thái' : 'Tap to cycle status'}
          >
            {STATUS_LABELS[lang][sc.status]}
          </button>
        </div>

        <p className="scene-card-excerpt" style={{ fontStyle: words === 0 ? 'italic' : 'normal' }}>
          {words === 0 ? t.emptyDraft : excerpt}
        </p>

        <div className="scene-card-footer">
          <div className="scene-meta-group">
            <span className="tab-tag">
              <FileText size={11} />{' '}
              {sc.parentTabName ? `${sc.parentTabName} / ${sc.tabName}` : sc.tabName}
            </span>
            <span>
              {formatNumber(words)} {t.wordsCount}
            </span>
            {commentCount > 0 && (
              <span className="row" style={{ gap: 3 }}>
                <MessageSquare size={11} /> {commentCount}
              </span>
            )}
          </div>

          {!betaMode && (
            <div
              className="scene-reorder-btns"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="mini-icon-btn"
                disabled={index === 0}
                style={{ opacity: index === 0 ? 0.3 : 1 }}
                onClick={() => onMoveScene(sc.id, 'up')}
                title={t.moveUp}
              >
                <ChevronUp size={15} />
              </button>
              <button
                className="mini-icon-btn"
                disabled={index === total - 1}
                style={{ opacity: index === total - 1 ? 0.3 : 1 }}
                onClick={() => onMoveScene(sc.id, 'down')}
                title={t.moveDown}
              >
                <ChevronDown size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="row-between" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <h1 className="page-title" style={{ margin: 0 }}>{t.title}</h1>
        <div className="segmented" role="tablist">
          <button
            className={viewMode === 'chapters' ? 'active' : ''}
            onClick={() => setViewMode('chapters')}
          >
            {t.viewChapters}
          </button>
          <button
            className={viewMode === 'tabs' ? 'active' : ''}
            onClick={() => setViewMode('tabs')}
          >
            {t.viewTabs}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="search-wrap">
        <Search size={16} />
        <input
          type="text"
          className="input search-input"
          placeholder={t.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Status Filter Chips */}
      <div className="chip-row">
        {(['all', 'empty', 'idea', 'drafting', 'editing', 'done'] as StatusFilter[]).map((st) => (
          <button
            key={st}
            className={`chip ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'all'
              ? `${t.all} (${project.scenes.length})`
              : st === 'empty'
                ? `${t.empty} (${project.scenes.filter((s) => countWords(s.content) === 0).length})`
                : STATUS_LABELS[lang][st]}
          </button>
        ))}
      </div>

      {/* Actions */}
      {!betaMode && (
        <div className="row" style={{ marginBottom: 16 }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onAddScene(sortedChapters[sortedChapters.length - 1]?.id ?? 'ch-1')}
          >
            <Plus size={14} /> {t.newScene}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onAddChapter}>
            <FolderPlus size={14} /> {t.newChapter}
          </button>
        </div>
      )}

      {/* Scene List */}
      {filteredScenes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="muted" style={{ margin: 0 }}>{t.noResults}</p>
        </div>
      ) : viewMode === 'tabs' ? (
        <div className="scene-list">
          {filteredScenes.map((sc, i) => renderSceneCard(sc, i, filteredScenes.length))}
        </div>
      ) : (
        <div>
          {sortedChapters.map((ch) => {
            const chScenes = filteredScenes.filter((s) => s.chapterId === ch.id);
            if (chScenes.length === 0 && (q || statusFilter !== 'all')) return null;
            const chWords = chScenes.reduce((sum, s) => sum + countWords(s.content), 0);
            return (
              <section key={ch.id} className="chapter-group">
                <div className="chapter-header">
                  <div>
                    <h2 className="chapter-heading">
                      {lang === 'vi' ? `Chương ${ch.number}` : `Chapter ${ch.number}`}: {ch.title}
                    </h2>
                    <div className="chapter-stats">
                      {chScenes.length} {t.scenesCount} · {formatNumber(chWords)} {t.wordsCount}
                    </div>
                  </div>
                  {!betaMode && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onAddScene(ch.id)}
                    >
                      <Plus size={14} /> {t.newScene}
                    </button>
                  )}
                </div>
                <div className="scene-list">
                  {chScenes.map((sc, i) => renderSceneCard(sc, i, chScenes.length))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
