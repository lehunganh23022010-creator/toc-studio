import {
  ArrowRight,
  BookOpen,
  Cloud,
  ExternalLink,
  FileWarning,
  Flame,
  PenLine,
  Share2,
  Target,
} from 'lucide-react';
import type { BookProject, Language, Scene } from '../types';
import { STATUS_LABELS, translations } from '../i18n';
import { countWords, formatNumber, formatRelativeDate } from '../utils/wordCount';

interface OverviewViewProps {
  project: BookProject;
  lang: Language;
  betaMode: boolean;
  onOpenScene: (sceneId: string) => void;
  onGoManuscript: () => void;
  onOpenSync: () => void;
  onOpenShare: () => void;
}

export function OverviewView({
  project,
  lang,
  betaMode,
  onOpenScene,
  onGoManuscript,
  onOpenSync,
  onOpenShare,
}: OverviewViewProps) {
  const t = translations[lang].overview;
  const totalWords = project.scenes.reduce((sum, s) => sum + countWords(s.content), 0);
  const progressPct = project.targetWords > 0
    ? Math.min(100, Math.round((totalWords / project.targetWords) * 100))
    : 0;
  const doneCount = project.scenes.filter((s) => s.status === 'done').length;
  const dirtyCount = project.scenes.filter((s) => s.dirty).length;
  const emptyScenes = project.scenes.filter((s) => countWords(s.content) === 0);
  const sortedChapters = [...project.chapters].sort((a, b) => a.order - b.order);

  const continueScene: Scene | undefined =
    [...project.scenes]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .find((s) => countWords(s.content) > 0) ?? project.scenes[0];

  const recentScenes = [...project.scenes]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  return (
    <div>
      {/* Hero Book Card */}
      <section className="book-hero">
        {project.coverUrl ? (
          <img src={project.coverUrl} alt={project.title} className="book-cover" />
        ) : (
          <div className="book-cover-placeholder">{project.title.slice(0, 1)}</div>
        )}
        <div className="book-hero-body">
          <div>
            <h1 className="book-hero-title">{project.title}</h1>
            <p className="book-hero-sub">{project.subtitle}</p>
            <div className="progress-meta">
              <span>
                <strong>{formatNumber(totalWords)}</strong> / {formatNumber(project.targetWords)}{' '}
                {t.words}
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.max(progressPct, totalWords > 0 ? 4 : 0)}%` }} />
            </div>
          </div>

          <div className="row" style={{ marginTop: 14, flexWrap: 'wrap' }}>
            {continueScene && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onOpenScene(continueScene.id)}
              >
                {betaMode ? <BookOpen size={14} /> : <PenLine size={14} />}
                {betaMode ? t.openManuscript : t.continueWriting}
              </button>
            )}
            {!betaMode && (
              <>
                <button className="btn btn-secondary btn-sm" onClick={onOpenSync}>
                  <Cloud size={14} />
                  {dirtyCount > 0 ? `${t.syncBtn} (${dirtyCount})` : t.syncBtn}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={onOpenShare}>
                  <Share2 size={14} />
                  {t.shareBtn}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Key Metrics */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">
            <Target size={12} /> {t.todayGoal}
          </div>
          <div className="metric-value">{formatNumber(project.todayWords)}</div>
          <div className="metric-sub">/ {formatNumber(project.dailyGoalWords)} {t.words}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">
            <Flame size={12} /> {t.streak}
          </div>
          <div className="metric-value">
            {project.streakDays} <span style={{ fontSize: 13, fontWeight: 500 }}>{t.days}</span>
          </div>
          <div className="metric-sub">{dirtyCount > 0 ? `${dirtyCount} ${t.unsyncedBadge.toLowerCase()}` : t.syncedBadge}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">
            <BookOpen size={12} /> {t.scenesDone}
          </div>
          <div className="metric-value">
            {doneCount}/{project.scenes.length}
          </div>
          <div className="metric-sub">{project.characters.length} {lang === 'vi' ? 'nhân vật' : 'chars'}</div>
        </div>
      </div>

      {/* Empty Google Doc Tabs Reminder */}
      {emptyScenes.length > 0 && !betaMode && (
        <section className="empty-callout">
          <div className="row" style={{ gap: 6 }}>
            <FileWarning size={16} color="var(--status-drafting)" />
            <strong style={{ fontSize: 13.5 }}>
              {t.emptyTabsTitle} ({emptyScenes.length})
            </strong>
          </div>
          <p className="text-sm muted" style={{ margin: '4px 0 0' }}>
            {t.emptyTabsSubtitle}
          </p>
          <div className="empty-tab-pills">
            {emptyScenes.map((sc) => (
              <button
                key={sc.id}
                className="empty-tab-pill"
                onClick={() => onOpenScene(sc.id)}
              >
                <PenLine size={12} />
                {sc.tabName}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Chapter Progress */}
      <section style={{ marginBottom: 20 }}>
        <div className="section-header">
          <h2 className="section-title">{t.chaptersTitle}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onGoManuscript}>
            {t.openManuscript} <ArrowRight size={14} />
          </button>
        </div>
        <div className="stack-sm">
          {sortedChapters.map((ch) => {
            const chScenes = project.scenes.filter((s) => s.chapterId === ch.id);
            const chWords = chScenes.reduce((sum, s) => sum + countWords(s.content), 0);
            const pct = ch.targetWords > 0
              ? Math.min(100, Math.round((chWords / ch.targetWords) * 100))
              : 0;
            return (
              <div
                key={ch.id}
                className="card card-interactive"
                onClick={onGoManuscript}
              >
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 15.5 }}>
                    {lang === 'vi' ? `Chương ${ch.number}` : `Chapter ${ch.number}`}: {ch.title}
                  </strong>
                  <span className="text-xs muted">
                    {formatNumber(chWords)} / {formatNumber(ch.targetWords)}
                  </span>
                </div>
                {ch.summary && (
                  <p className="text-sm muted" style={{ margin: '0 0 10px', lineHeight: 1.4 }}>
                    {ch.summary}
                  </p>
                )}
                <div className="progress-track">
                  <div
                    className={`progress-fill ${pct >= 100 ? 'done' : ''}`}
                    style={{ width: `${Math.max(pct, chWords > 0 ? 4 : 0)}%` }}
                  />
                </div>
                <div className="row-between" style={{ marginTop: 6 }}>
                  <span className="text-xs muted">
                    {chScenes.length} {lang === 'vi' ? 'cảnh / tab' : 'scenes / tabs'}
                  </span>
                  <span className="text-xs muted">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Updated Scenes */}
      <section style={{ marginBottom: 16 }}>
        <div className="section-header">
          <h2 className="section-title">{t.recentTitle}</h2>
          {project.googleDocUrl && (
            <a
              href={project.googleDocUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm"
            >
              {t.openDoc} <ExternalLink size={13} />
            </a>
          )}
        </div>
        <div className="stack-sm">
          {recentScenes.map((sc) => {
            const words = countWords(sc.content);
            return (
              <div
                key={sc.id}
                className="card card-interactive"
                style={{ padding: '12px 14px' }}
                onClick={() => onOpenScene(sc.id)}
              >
                <div className="row-between">
                  <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: 15 }}>
                    {sc.title}
                  </span>
                  <span className={`status-pill status-${sc.status}`}>
                    {STATUS_LABELS[lang][sc.status]}
                  </span>
                </div>
                <div className="row-between" style={{ marginTop: 6 }}>
                  <span className="text-xs muted">
                    {sc.tabName} · {formatNumber(words)} {t.words}
                  </span>
                  <span className="text-xs muted">
                    {sc.dirty ? '● ' : ''}
                    {formatRelativeDate(sc.updatedAt, lang)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
