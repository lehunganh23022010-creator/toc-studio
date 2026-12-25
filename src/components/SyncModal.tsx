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
  GoogleSyncError,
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

function formatSyncError(err: unknown, lang: Language): string {
  const code = err instanceof GoogleSyncError ? err.code : err instanceof Error ? err.message : '';
  const vi = lang === 'vi';
  switch (code) {
    case 'TOKEN_EXPIRED':
      return vi
        ? 'Phiên đăng nhập Google đã hết hạn. Vui lòng bấm “Kết nối Google OAuth” lại.'
        : 'Google session expired. Please reconnect Google OAuth.';
    case 'FORBIDDEN':
      return vi
        ? 'Không đủ quyền truy cập Google Doc (403). Hãy kiểm tra đã Enable Google Docs API & Drive API, thêm email vào Test users, và tài khoản có quyền sửa Doc.'
        : 'Access denied (403). Ensure Docs & Drive APIs are enabled, your email is in Test users, and you have edit access to the Doc.';
    case 'DOC_NOT_FOUND':
    case 'NO_DOC_ID':
      return vi
        ? 'Không tìm thấy Google Doc (404). Hãy kiểm tra lại đường dẫn/ID của tài liệu.'
        : 'Google Doc not found (404). Please verify the document ID.';
    case 'popup_closed':
      return vi ? 'Bạn đã đóng cửa sổ đăng nhập Google.' : 'Google sign-in popup was closed.';
    case 'popup_failed_to_open':
      return vi
        ? 'Trình duyệt đã chặn cửa sổ bật lên (popup). Hãy cho phép popup cho trang này rồi thử lại.'
        : 'Browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'FAILED_TO_LOAD_GIS':
    case 'GIS_UNAVAILABLE':
      return vi
        ? 'Không tải được dịch vụ đăng nhập Google (kiểm tra kết nối mạng hoặc trình chặn quảng cáo).'
        : 'Could not load Google Sign-In script (check your connection or ad blocker).';
    default:
      return err instanceof Error ? err.message : vi ? 'Lỗi đồng bộ Google Docs.' : 'Google Docs sync error.';
  }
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
  const [statusInfo, setStatusInfo] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const dirtyCount = project.scenes.filter((s) => s.dirty).length;
  const pushableCount = project.scenes.filter((s) => s.dirty && s.tabId).length;
  const vi = lang === 'vi';

  const handleSyncError = (err: unknown) => {
    if (err instanceof GoogleSyncError && err.code === 'TOKEN_EXPIRED') {
      clearGoogleToken();
      setToken(null);
    }
    setStatusError(formatSyncError(err, lang));
  };

  const handleConnect = async () => {
    setStatusError('');
    setStatusInfo('');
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
      handleSyncError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePull = async () => {
    if (!token) return;
    setBusy(true);
    setStatusError('');
    setStatusInfo('');
    try {
      const result = await pullFromGoogleDocs(project, token.accessToken);
      onUpdateProject(result.project);
      const parts: string[] = [];
      parts.push(
        vi
          ? `Cập nhật ${result.updatedCount} thẻ`
          : `Updated ${result.updatedCount} tabs`
      );
      if (result.addedCount > 0) {
        parts.push(vi ? `thêm ${result.addedCount} thẻ mới` : `added ${result.addedCount} new`);
      }
      if (result.skippedDirtyCount > 0) {
        parts.push(
          vi
            ? `giữ nguyên ${result.skippedDirtyCount} thẻ đang sửa trên máy`
            : `kept ${result.skippedDirtyCount} local edits`
        );
      }
      const msg = parts.join(' · ');
      setStatusInfo(msg);
      onToast(msg);
    } catch (err) {
      handleSyncError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePush = async () => {
    if (!token) return;
    setBusy(true);
    setStatusError('');
    setStatusInfo('');
    try {
      const result = await pushToGoogleDocs(project, token.accessToken);
      onUpdateProject(result.project);
      const msg =
        result.skippedNoTabCount > 0
          ? vi
            ? `Đã đẩy ${result.pushedCount} thẻ · Bỏ qua ${result.skippedNoTabCount} cảnh mới chưa gắn tab Google Doc`
            : `Pushed ${result.pushedCount} tabs · Skipped ${result.skippedNoTabCount} unlinked local scenes`
          : vi
            ? `Đã đẩy ${result.pushedCount} thẻ lên Google Docs!`
            : `Pushed ${result.pushedCount} tabs to Google Docs!`;
      setStatusInfo(msg);
      onToast(msg);
    } catch (err) {
      handleSyncError(err);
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
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t.title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div>
            <h3 className="sheet-title">{t.title}</h3>
            <p className="text-xs muted" style={{ margin: '2px 0 0' }}>{t.subtitle}</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={lang === 'vi' ? 'Đóng' : 'Close'}>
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

          {statusInfo && !statusError && (
            <div
              className="text-xs"
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--status-done-bg)',
                color: 'var(--status-done)',
                lineHeight: 1.45,
              }}
            >
              {statusInfo}
            </div>
          )}

          {/* OAuth Controls */}
          {token ? (
            <div className="stack-sm">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="btn btn-secondary" disabled={busy} onClick={handlePull}>
                  <ArrowDownToLine size={15} /> {t.pullBtn}
                </button>
                <button
                  className="btn btn-primary"
                  disabled={busy || pushableCount === 0}
                  onClick={handlePush}
                >
                  <ArrowUpFromLine size={15} /> {t.pushBtn} ({pushableCount})
                </button>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  clearGoogleToken();
                  setToken(null);
                  setStatusInfo('');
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
                <Cloud size={15} /> {busy ? (vi ? 'Đang mở Google...' : 'Opening Google...') : t.connectBtn}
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
