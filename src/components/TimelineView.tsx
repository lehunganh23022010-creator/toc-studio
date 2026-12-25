import { useState } from 'react';
import { BookOpen, Calendar, MapPin, Plus, X } from 'lucide-react';
import type { BookProject, Language, TimelineEvent } from '../types';
import { translations } from '../i18n';
import { makeId } from '../utils/wordCount';

interface TimelineViewProps {
  project: BookProject;
  lang: Language;
  betaMode: boolean;
  onSaveEvent: (ev: TimelineEvent) => void;
  onOpenScene: (sceneId: string) => void;
}

export function TimelineView({
  project,
  lang,
  betaMode,
  onSaveEvent,
  onOpenScene,
}: TimelineViewProps) {
  const t = translations[lang].timeline;
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [editing, setEditing] = useState<TimelineEvent | null>(null);

  const locations = Array.from(
    new Set(project.timeline.map((e) => e.location).filter(Boolean))
  );

  const events = [...project.timeline]
    .sort((a, b) => a.order - b.order)
    .filter((e) => selectedLocation === 'all' || e.location === selectedLocation);

  const startNew = () => {
    setEditing({
      id: makeId('tl'),
      dateLabel: '',
      location: 'Sài Gòn',
      title: '',
      description: '',
      sceneId: project.scenes[0]?.id,
      order: project.timeline.length,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    onSaveEvent({ ...editing, title: editing.title.trim() });
    setEditing(null);
  };

  return (
    <div>
      <div className="row-between" style={{ marginBottom: 4 }}>
        <h1 className="page-title" style={{ margin: 0 }}>{t.title}</h1>
        {!betaMode && (
          <button className="btn btn-primary btn-sm" onClick={startNew}>
            <Plus size={14} /> {t.addEvent}
          </button>
        )}
      </div>
      <p className="page-subtitle">{t.subtitle}</p>

      {/* Location Filter Chips */}
      <div className="chip-row">
        <button
          className={`chip ${selectedLocation === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedLocation('all')}
        >
          {t.allLocations} ({project.timeline.length})
        </button>
        {locations.map((loc) => (
          <button
            key={loc}
            className={`chip ${selectedLocation === loc ? 'active' : ''}`}
            onClick={() => setSelectedLocation(loc)}
          >
            <MapPin size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            {loc}
          </button>
        ))}
      </div>

      {/* Timeline */}
      {events.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <p className="muted" style={{ margin: 0 }}>{t.noEvents}</p>
        </div>
      ) : (
        <div className="timeline-list">
          {events.map((ev) => {
            const scene = project.scenes.find((s) => s.id === ev.sceneId);
            return (
              <div key={ev.id} className="timeline-item card">
                <div className="row-between" style={{ marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className="status-pill status-drafting">
                    <Calendar size={11} /> {ev.dateLabel || '—'}
                  </span>
                  <span className="text-xs muted row" style={{ gap: 4 }}>
                    <MapPin size={11} /> {ev.location}
                  </span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 17, margin: '0 0 6px' }}>
                  {ev.title}
                </h3>
                <p className="text-sm" style={{ margin: '0 0 10px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                  {ev.description}
                </p>
                {scene && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenScene(scene.id)}
                  >
                    <BookOpen size={13} /> {t.linkedScene}: {scene.tabName}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Event Modal */}
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">{t.addEvent}</h3>
              <button className="icon-btn" onClick={() => setEditing(null)}>
                <X size={18} />
              </button>
            </div>
            <form className="sheet-body" onSubmit={handleSubmit}>
              <div>
                <label className="field-label">{t.dateLabel}</label>
                <input
                  className="input"
                  placeholder="VD: Mùa thu 1968"
                  value={editing.dateLabel}
                  onChange={(e) => setEditing({ ...editing, dateLabel: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">{t.location}</label>
                <input
                  className="input"
                  value={editing.location}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">{t.eventTitle}</label>
                <input
                  className="input"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="field-label">{t.description}</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">{t.scene}</label>
                <select
                  className="select"
                  value={editing.sceneId ?? ''}
                  onChange={(e) => setEditing({ ...editing, sceneId: e.target.value || undefined })}
                >
                  <option value="">—</option>
                  {project.scenes.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.title} ({sc.tabName})
                    </option>
                  ))}
                </select>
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
