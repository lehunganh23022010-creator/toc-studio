import { useState } from 'react';
import { BookOpen, Edit3, Plus, Sparkles, X } from 'lucide-react';
import type { BookProject, Character, Language } from '../types';
import { translations } from '../i18n';
import { makeId } from '../utils/wordCount';

interface CharactersViewProps {
  project: BookProject;
  lang: Language;
  betaMode: boolean;
  onSaveCharacter: (char: Character) => void;
  onOpenScene: (sceneId: string) => void;
}

export function CharactersView({
  project,
  lang,
  betaMode,
  onSaveCharacter,
  onOpenScene,
}: CharactersViewProps) {
  const t = translations[lang].characters;
  const [selectedFaction, setSelectedFaction] = useState<string>('all');
  const [editing, setEditing] = useState<Character | null>(null);

  const filtered = project.characters.filter(
    (c) => selectedFaction === 'all' || c.factionId === selectedFaction
  );

  const startNew = () => {
    setEditing({
      id: makeId('char'),
      name: '',
      role: '',
      factionId: project.factions[0]?.id ?? 'fac-4',
      summary: '',
      arc: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    onSaveCharacter({ ...editing, name: editing.name.trim() });
    setEditing(null);
  };

  return (
    <div>
      <div className="row-between" style={{ marginBottom: 4 }}>
        <h1 className="page-title" style={{ margin: 0 }}>{t.title}</h1>
        {!betaMode && (
          <button className="btn btn-primary btn-sm" onClick={startNew}>
            <Plus size={14} /> {t.addCharacter}
          </button>
        )}
      </div>
      <p className="page-subtitle">{t.subtitle}</p>

      {/* Faction Cards */}
      <div className="chip-row">
        <button
          className={`chip ${selectedFaction === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedFaction('all')}
        >
          {t.allFactions} ({project.characters.length})
        </button>
        {project.factions.map((fac) => {
          const count = project.characters.filter((c) => c.factionId === fac.id).length;
          return (
            <button
              key={fac.id}
              className={`chip ${selectedFaction === fac.id ? 'active' : ''}`}
              onClick={() => setSelectedFaction(fac.id)}
            >
              <span className="faction-dot" style={{ background: fac.color, marginRight: 6 }} />
              {fac.code}. {lang === 'vi' ? fac.name : fac.nameEn} ({count})
            </button>
          );
        })}
      </div>

      {/* Character Cards */}
      <div className="stack-md">
        {filtered.map((ch) => {
          const fac = project.factions.find((f) => f.id === ch.factionId);
          const scenes = project.scenes.filter((s) => s.characterIds.includes(ch.id));
          return (
            <article key={ch.id} className="card">
              <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 6 }}>
                <div>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                    <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 18, margin: 0 }}>
                      {ch.name}
                    </h3>
                    {ch.isProtagonist && (
                      <span className="status-pill status-editing">
                        <Sparkles size={11} /> {t.protagonist}
                      </span>
                    )}
                    {ch.isStarterFive && !ch.isProtagonist && (
                      <span className="status-pill status-done">{t.starterFive}</span>
                    )}
                  </div>
                  <div className="text-sm muted" style={{ marginTop: 2 }}>{ch.role}</div>
                </div>
                {!betaMode && (
                  <button
                    className="mini-icon-btn"
                    onClick={() => setEditing({ ...ch })}
                    title={t.edit}
                  >
                    <Edit3 size={15} />
                  </button>
                )}
              </div>

              {fac && (
                <div className="row" style={{ gap: 6, marginBottom: 8 }}>
                  <span className="faction-dot" style={{ background: fac.color }} />
                  <span className="text-xs" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {fac.code} · {lang === 'vi' ? fac.name : fac.nameEn}
                  </span>
                </div>
              )}

              {ch.summary && (
                <p className="text-sm" style={{ margin: '0 0 8px', lineHeight: 1.5 }}>
                  {ch.summary}
                </p>
              )}

              {ch.arc && (
                <p className="text-xs muted" style={{ margin: '0 0 8px', lineHeight: 1.45 }}>
                  <strong>{t.arc}:</strong> {ch.arc}
                </p>
              )}

              {ch.noteFromDoc && (
                <div className="tab-tag" style={{ marginBottom: 10 }}>
                  {t.docNote}: “{ch.noteFromDoc}”
                </div>
              )}

              <div className="divider" style={{ margin: '8px 0' }} />

              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                <span className="text-xs muted">
                  <BookOpen size={11} style={{ verticalAlign: -2, marginRight: 4 }} />
                  {scenes.length > 0 ? `${scenes.length} ${t.scenesAppeared}:` : t.noScenes}
                </span>
                {scenes.map((sc) => (
                  <button
                    key={sc.id}
                    className="empty-tab-pill"
                    style={{ fontSize: 11, padding: '3px 9px' }}
                    onClick={() => onOpenScene(sc.id)}
                  >
                    {sc.tabName}
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Add/Edit Character Sheet */}
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">{t.addCharacter}</h3>
              <button className="icon-btn" onClick={() => setEditing(null)}>
                <X size={18} />
              </button>
            </div>
            <form className="sheet-body" onSubmit={handleSubmit}>
              <div>
                <label className="field-label">{t.name}</label>
                <input
                  className="input"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="field-label">{t.role}</label>
                <input
                  className="input"
                  value={editing.role}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">{t.faction}</label>
                <select
                  className="select"
                  value={editing.factionId}
                  onChange={(e) => setEditing({ ...editing, factionId: e.target.value })}
                >
                  {project.factions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code}. {lang === 'vi' ? f.name : f.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">{t.summary}</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">{t.arc}</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={editing.arc}
                  onChange={(e) => setEditing({ ...editing, arc: e.target.value })}
                />
              </div>
              <button className="btn btn-primary btn-block" type="submit">
                {t.save}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
