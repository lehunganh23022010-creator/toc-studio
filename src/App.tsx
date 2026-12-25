import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  ChevronDown,
  Cloud,
  LayoutDashboard,
  Settings,
  Share2,
  Users,
} from 'lucide-react';
import type {
  AppSettings,
  BookProject,
  Character,
  NavTab,
  Scene,
  SceneStatus,
  TimelineEvent,
} from './types';
import { createSeedProjects } from './data/seedProjects';
import { translations } from './i18n';
import { countWords, makeId } from './utils/wordCount';
import { OverviewView } from './components/OverviewView';
import { ManuscriptView } from './components/ManuscriptView';
import { CharactersView } from './components/CharactersView';
import { TimelineView } from './components/TimelineView';
import { SceneEditorModal } from './components/SceneEditorModal';
import { ProjectSwitcherModal } from './components/ProjectSwitcherModal';
import { SyncModal } from './components/SyncModal';
import { ShareModal } from './components/ShareModal';
import { SettingsModal } from './components/SettingsModal';

const PROJECTS_KEY = 'toc_studio_projects_v2';
const ACTIVE_ID_KEY = 'toc_studio_active_project_v1';
const SETTINGS_KEY = 'toc_studio_settings_v1';

const DEFAULT_GOOGLE_CLIENT_ID =
  '465436887142-d6v3jd98r4ga3pnu7ugpb3vdpogbuedq.apps.googleusercontent.com';

const DEFAULT_SETTINGS: AppSettings = {
  language: 'vi',
  theme: 'light',
  editorFontSize: 17,
  googleClientId: DEFAULT_GOOGLE_CLIENT_ID,
  readerModeDefault: false,
  authorName: 'hung anh le',
};

const STATUS_CYCLE: SceneStatus[] = ['idea', 'drafting', 'editing', 'done'];

function loadProjects(): BookProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return createSeedProjects();
    const parsed = JSON.parse(raw) as BookProject[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createSeedProjects();
  } catch {
    return createSeedProjects();
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      googleClientId: parsed.googleClientId?.trim() || DEFAULT_GOOGLE_CLIENT_ID,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [projects, setProjects] = useState<BookProject[]>(loadProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const saved = localStorage.getItem(ACTIVE_ID_KEY);
    return saved || loadProjects()[0]?.id || 'proj-toc';
  });
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [openSceneId, setOpenSceneId] = useState<string | null>(null);
  const [modal, setModal] = useState<'projects' | 'sync' | 'share' | 'settings' | null>(null);
  const [betaMode, setBetaMode] = useState<boolean>(() => window.location.hash === '#beta');
  const [toast, setToast] = useState<string | null>(null);

  const project = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const t = translations[settings.language];
  const dirtyCount = project.scenes.filter((s) => s.dirty).length;
  const openScene = openSceneId ? project.scenes.find((s) => s.id === openSceneId) ?? null : null;

  useEffect(() => {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_ID_KEY, activeProjectId);
  }, [activeProjectId]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#1A1714' : '#FAF6F0');
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const updateActiveProject = (updater: (p: BookProject) => BookProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? updater(p) : p))
    );
  };

  const handleUpdateScene = (updated: Scene, countsAsWriting?: boolean) => {
    updateActiveProject((p) => {
      const old = p.scenes.find((s) => s.id === updated.id);
      const delta =
        countsAsWriting && old
          ? Math.max(0, countWords(updated.content) - countWords(old.content))
          : 0;
      return {
        ...p,
        todayWords: p.todayWords + delta,
        updatedAt: new Date().toISOString(),
        scenes: p.scenes.map((s) => (s.id === updated.id ? updated : s)),
      };
    });
  };

  const handleCycleStatus = (sceneId: string) => {
    updateActiveProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) => {
        if (s.id !== sceneId) return s;
        const nextStatus = STATUS_CYCLE[(STATUS_CYCLE.indexOf(s.status) + 1) % STATUS_CYCLE.length];
        return { ...s, status: nextStatus, updatedAt: new Date().toISOString() };
      }),
    }));
  };

  const handleMoveScene = (sceneId: string, direction: 'up' | 'down') => {
    updateActiveProject((p) => {
      const sorted = [...p.scenes].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === sceneId);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return p;
      const copy = [...sorted];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      const reindexed = copy.map((s, i) => ({ ...s, order: i }));
      return { ...p, scenes: reindexed };
    });
  };

  const handleAddScene = (chapterId: string) => {
    const now = new Date().toISOString();
    const num = project.scenes.length + 1;
    const newScene: Scene = {
      id: makeId('sc'),
      chapterId,
      tabId: '',
      tabName: `${settings.language === 'vi' ? 'Thẻ' : 'Tab'} ${num}`,
      title: settings.language === 'vi' ? `Cảnh mới ${num}` : `New scene ${num}`,
      content: '',
      status: 'idea',
      order: project.scenes.length,
      location: '',
      timeframe: '',
      characterIds: [],
      notes: '',
      comments: [],
      updatedAt: now,
      dirty: true,
    };
    updateActiveProject((p) => ({
      ...p,
      updatedAt: now,
      scenes: [...p.scenes, newScene],
    }));
    setOpenSceneId(newScene.id);
  };

  const handleAddChapter = () => {
    const nextNum = project.chapters.length + 1;
    const title = window.prompt(
      settings.language === 'vi'
        ? `Nhập tên Chương ${nextNum}:`
        : `Enter title for Chapter ${nextNum}:`
    );
    if (!title?.trim()) return;
    updateActiveProject((p) => ({
      ...p,
      chapters: [
        ...p.chapters,
        {
          id: makeId('ch'),
          number: nextNum,
          title: title.trim(),
          summary: '',
          targetWords: 15000,
          order: p.chapters.length,
        },
      ],
    }));
  };

  const handleDeleteScene = (sceneId: string) => {
    updateActiveProject((p) => ({
      ...p,
      scenes: p.scenes.filter((s) => s.id !== sceneId),
    }));
    showToast(settings.language === 'vi' ? 'Đã xóa cảnh' : 'Scene deleted');
  };

  const handleSaveCharacter = (char: Character) => {
    updateActiveProject((p) => {
      const exists = p.characters.some((c) => c.id === char.id);
      return {
        ...p,
        characters: exists
          ? p.characters.map((c) => (c.id === char.id ? char : c))
          : [...p.characters, char],
      };
    });
    showToast(settings.language === 'vi' ? 'Đã lưu nhân vật' : 'Character saved');
  };

  const handleSaveTimelineEvent = (ev: TimelineEvent) => {
    updateActiveProject((p) => {
      const exists = p.timeline.some((e) => e.id === ev.id);
      return {
        ...p,
        timeline: exists
          ? p.timeline.map((e) => (e.id === ev.id ? ev : e))
          : [...p.timeline, ev],
      };
    });
    showToast(settings.language === 'vi' ? 'Đã lưu mốc thời gian' : 'Event saved');
  };

  const handleResetSeed = () => {
    const seed = createSeedProjects();
    setProjects(seed);
    setActiveProjectId(seed[0].id);
    showToast(settings.language === 'vi' ? 'Đã khôi phục dữ liệu "Tóc"' : 'Reset to "Tóc" seed data');
  };

  return (
    <div className="app-shell">
      {betaMode && (
        <div className="beta-banner">
          <span>{t.betaBanner}</span>
          <button
            className="beta-exit-btn"
            onClick={() => {
              setBetaMode(false);
              if (window.location.hash === '#beta') {
                history.replaceState(null, '', window.location.pathname);
              }
            }}
          >
            {t.exitBeta}
          </button>
        </div>
      )}

      {/* Top Bar */}
      <header className="top-bar">
        <button
          className="project-switcher-btn"
          onClick={() => !betaMode && setModal('projects')}
        >
          {project.coverUrl ? (
            <img src={project.coverUrl} alt={project.title} className="project-mini-dot" />
          ) : (
            <div className="project-mini-dot">{project.title.slice(0, 1)}</div>
          )}
          <div className="project-switcher-text">
            <span className="project-switcher-title">{project.title}</span>
            <span className="project-switcher-sub">
              {t.appName}
              {!betaMode && <ChevronDown size={11} />}
            </span>
          </div>
        </button>

        <div className="top-actions">
          {!betaMode && (
            <>
              <button
                className="icon-btn"
                onClick={() => setModal('sync')}
                title={t.sync.title}
              >
                <Cloud size={19} />
                {dirtyCount > 0 && <span className="icon-badge-dot" />}
              </button>
              <button
                className="icon-btn"
                onClick={() => setModal('share')}
                title={t.share.title}
              >
                <Share2 size={18} />
              </button>
            </>
          )}
          <button
            className="icon-btn"
            onClick={() => setModal('settings')}
            title={t.settings.title}
          >
            <Settings size={19} />
          </button>
        </div>
      </header>

      {/* Main View */}
      <main className="main-content">
        {activeTab === 'overview' && (
          <OverviewView
            project={project}
            lang={settings.language}
            betaMode={betaMode}
            onOpenScene={setOpenSceneId}
            onGoManuscript={() => setActiveTab('manuscript')}
            onOpenSync={() => setModal('sync')}
            onOpenShare={() => setModal('share')}
          />
        )}
        {activeTab === 'manuscript' && (
          <ManuscriptView
            project={project}
            lang={settings.language}
            betaMode={betaMode}
            onOpenScene={setOpenSceneId}
            onCycleStatus={handleCycleStatus}
            onMoveScene={handleMoveScene}
            onAddScene={handleAddScene}
            onAddChapter={handleAddChapter}
          />
        )}
        {activeTab === 'characters' && (
          <CharactersView
            project={project}
            lang={settings.language}
            betaMode={betaMode}
            onSaveCharacter={handleSaveCharacter}
            onOpenScene={setOpenSceneId}
          />
        )}
        {activeTab === 'timeline' && (
          <TimelineView
            project={project}
            lang={settings.language}
            betaMode={betaMode}
            onSaveEvent={handleSaveTimelineEvent}
            onOpenScene={setOpenSceneId}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Primary navigation">
        {(
          [
            { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
            { id: 'manuscript', label: t.nav.manuscript, icon: BookOpen },
            { id: 'characters', label: t.nav.characters, icon: Users },
            { id: 'timeline', label: t.nav.timeline, icon: CalendarClock },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            >
              <span className="nav-item-icon-wrap">
                <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Distraction-Free Scene Editor */}
      {openScene && (
        <SceneEditorModal
          project={project}
          scene={openScene}
          lang={settings.language}
          betaMode={betaMode}
          editorFontSize={settings.editorFontSize}
          authorName={settings.authorName}
          onChangeFontSize={(size) =>
            setSettings((prev) => ({ ...prev, editorFontSize: size }))
          }
          onUpdateScene={handleUpdateScene}
          onDeleteScene={handleDeleteScene}
          onSelectScene={setOpenSceneId}
          onClose={() => setOpenSceneId(null)}
        />
      )}

      {/* Modals */}
      {modal === 'projects' && (
        <ProjectSwitcherModal
          projects={projects}
          activeProjectId={project.id}
          lang={settings.language}
          authorName={settings.authorName}
          onSelect={setActiveProjectId}
          onCreate={(proj) => {
            setProjects((prev) => [...prev, proj]);
            setActiveProjectId(proj.id);
            showToast(`${proj.title}`);
          }}
          onDelete={(id) => {
            setProjects((prev) => {
              const next = prev.filter((p) => p.id !== id);
              if (activeProjectId === id && next[0]) setActiveProjectId(next[0].id);
              return next;
            });
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'sync' && (
        <SyncModal
          project={project}
          lang={settings.language}
          clientId={settings.googleClientId}
          onSaveClientId={(id) => setSettings((prev) => ({ ...prev, googleClientId: id }))}
          onUpdateProject={(next) =>
            setProjects((prev) => prev.map((p) => (p.id === next.id ? next : p)))
          }
          onImportProject={(imported) => {
            setProjects((prev) => {
              const exists = prev.some((p) => p.id === imported.id);
              return exists
                ? prev.map((p) => (p.id === imported.id ? imported : p))
                : [...prev, imported];
            });
            setActiveProjectId(imported.id);
          }}
          onToast={showToast}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'share' && (
        <ShareModal
          project={project}
          lang={settings.language}
          onEnterBetaPreview={() => setBetaMode(true)}
          onToast={showToast}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          project={project}
          onUpdateSettings={setSettings}
          onUpdateGoals={(targetWords, dailyGoalWords) =>
            updateActiveProject((p) => ({ ...p, targetWords, dailyGoalWords }))
          }
          onResetSeed={handleResetSeed}
          onClose={() => setModal(null)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
