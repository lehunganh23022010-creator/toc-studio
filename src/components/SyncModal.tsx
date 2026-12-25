import { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Cloud,
  CloudCheck,
  Download,
  ExternalLink,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import type { BookProject, Language } from '../types';
import { translations } from '../i18n';
import { formatRelativeDate } from '../utils/wordCount';
import {
  clearGoogleToken,
  connectGoogleOAuth,
  downloadFile,
  exportProjectMarkdown,
  getSavedGoogleToken,
  pullFromGoogleDocs,
  pushToGoogleDocs,
} from '../services/googleDocsSync';

interface SyncModalProps {
  project: BookProject;
  lang: Language;
  clientId: string;
  onSaveClientId: (clientId: string) => void;
  onUpdateProject: (next: BookProject) => void;
  onImportProject: (imported: BookProject) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function SyncModal({
  project,
  lang,
  clientId,
  onSaveClientId,
  onUpdateProject,
  onImportProject,
  onToast,
  onClose,
}: SyncModalProps) {
  const t = translations[lang].sync;
  const [clientIdInput, setClientIdInput] = useState(clientId);
  const [token, setToken] = useState(() => getSavedGoogleToken());
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const dirtyCount = project.scenes.filter((s) => s.dirty).length;

  const handleConnect = async () => {
    setStatusError('');
    if (!clientIdInput.trim()) {
      setStatusError(t.oauthDemoNote);
      return;
    }
    setBusy(true);
    try {
      onSaveClientId(clientIdInput.trim());
      const tok = await connectGoogleOAuth(clientIdInput.trim());
      setToken(tok);
      onToast(t.statusConnected);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'OAuth error');
    } finally {
      setBusy(false);
    }
  };

  const handlePull = async () => {
    if (!token) return;
    setBusy(true);
    setStatusError('');
    try {
      const updated = await pullFromGoogleDocs(project, token.accessToken);
      onUpdateProject(updated);
      onToast(t.syncSimulatedOk);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Pull failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePush = async () => {
    if (!token) return;
    setBusy(true);
    setStatusError('');
    try {
      const { project: updated, pushedCount } = await pushToGoogleDocs(project, token.accessToken);
      onUpdateProject(updated);
      onToast(`${t.syncSimulatedOk} (${pushedCount})`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Push failed');
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BookProject;
        if (!parsed.id || !parsed.title || !Array.isArray(parsed.scenes)) {
          throw new Error('Invalid');
        }
        onImportProject(parsed);
        onToast(t.importedOk);
      } catch {
        setStatusError(t.importErr);
      }
    };
    reader.readAsText(file);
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
          {/* Status Card */}
          <div className="card" style={{ background: 'var(--bg-subtle)' }}>
            <div className="row" style={{ gap: 8, marginBottom: 6 }}>
              {token ? (
                <CloudCheck size={18} color="var(--status-done)" />
              ) : (
                <Cloud size={18} color="var(--accent)" />
              )}
              <strong className="text-sm">
                {token ? t.statusConnected : t.statusLocal}
              </strong>
            </div>
            <div className="text-xs muted">
              {dirtyCount > 0 ? `${dirtyCount} ${t.pendingChanges}` : t.allSynced} ·{' '}
              {t.lastSynced}:{' '}
              {project.lastSyncedAt ? formatRelativeDate(project.lastSyncedAt, lang) : t.never}
            </div>
          </div>

          {statusError && (
            <div
              className="text-xs"
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--status-editing-bg)',
                color: 'var(--accent)',
                lineHeight: 1.45,
              }}
            >
              {statusError}
            </div>
          )}

          {/* OAuth Controls */}
          {token ? (
            <div className="stack-sm">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="btn btn-secondary" disabled={busy} onClick={handlePull}>
                  <ArrowDownToLine size={15} /> {t.pullBtn}
                </button>
                <button className="btn btn-primary" disabled={busy} onClick={handlePush}>
                  <ArrowUpFromLine size={15} /> {t.pushBtn} ({dirtyCount})
                </button>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  clearGoogleToken();
                  setToken(null);
                }}
              >
                {t.disconnect}
              </button>
            </div>
          ) : (
            <div className="stack-sm">
              <div>
                <label className="field-label">{t.clientIdLabel}</label>
                <input
                  className="input"
                  placeholder="xxxxx.apps.googleusercontent.com"
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                />
                <p className="text-xs muted" style={{ margin: '6px 0 0', lineHeight: 1.45 }}>
                  {t.clientIdHint}
                </p>
              </div>
              <button className="btn btn-primary btn-block" disabled={busy} onClick={handleConnect}>
                <Cloud size={15} /> {t.connectBtn}
              </button>
            </div>
          )}

          {project.googleDocUrl && (
            <a
              href={project.googleDocUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-block"
            >
              <ExternalLink size={15} /> {t.openInDocs}
            </a>
          )}

          <div className="divider" />

          {/* Export / Backup */}
          <div>
            <div className="field-label">{t.backupTitle}</div>
            <div className="stack-sm">
              <button
                className="btn btn-secondary btn-block"
                onClick={() => {
                  const md = exportProjectMarkdown(project);
                  downloadFile(`${project.title}.md`, md, 'text/markdown;charset=utf-8');
                }}
              >
                <FileText size={15} /> {t.exportMd}
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadFile(
                      `${project.title}-backup.json`,
                      JSON.stringify(project, null, 2),
                      'application/json'
                    )
                  }
                >
                  <Download size={14} /> {t.exportJson}
                </button>
                <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
                  <Upload size={14} /> {t.importJson}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  style={{ display: 'none' }}
                  onChange={handleImportFile}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
