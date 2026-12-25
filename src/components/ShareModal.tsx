import { useState } from 'react';
import { Check, Copy, ExternalLink, Eye, Link2, X } from 'lucide-react';
import type { BookProject, Language } from '../types';
import { translations } from '../i18n';

interface ShareModalProps {
  project: BookProject;
  lang: Language;
  onEnterBetaPreview: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function ShareModal({
  project,
  lang,
  onEnterBetaPreview,
  onToast,
  onClose,
}: ShareModalProps) {
  const t = translations[lang].share;
  const [copiedType, setCopiedType] = useState<'link' | 'invite' | null>(null);

  const betaUrl = `${window.location.origin}${window.location.pathname}#beta`;

  const inviteText =
    lang === 'vi'
      ? `Mình mời bạn đọc thử bản thảo cuốn "${project.title}" và để lại góp ý trực tiếp dưới từng cảnh:\n${betaUrl}\n\n(Nếu bạn là biên tập viên có quyền chỉnh sửa, mở Google Doc gốc tại: ${project.googleDocUrl})`
      : `I'd love your feedback on my book draft "${project.title}". Open the beta reader view here:\n${betaUrl}\n\n(Editors with Doc access can edit the source Google Doc directly: ${project.googleDocUrl})`;

  const copyText = async (value: string, type: 'link' | 'invite') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      onToast(t.copied);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      onToast(value);
    }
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
          <div className="card">
            <strong className="text-sm">{lang === 'vi' ? 'Bạn bè / Beta Reader' : 'Friends / Beta Readers'}</strong>
            <p className="text-xs muted" style={{ margin: '6px 0 12px', lineHeight: 1.5 }}>
              {t.betaDesc}
            </p>
            <div className="stack-sm">
              <button
                className="btn btn-primary btn-block"
                onClick={() => {
                  onEnterBetaPreview();
                  onClose();
                }}
              >
                <Eye size={15} /> {t.previewBeta}
              </button>
              <button
                className="btn btn-secondary btn-block"
                onClick={() => copyText(betaUrl, 'link')}
              >
                {copiedType === 'link' ? <Check size={15} /> : <Link2 size={15} />}
                {copiedType === 'link' ? t.copied : t.copyBetaLink}
              </button>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => copyText(inviteText, 'invite')}
              >
                {copiedType === 'invite' ? <Check size={15} /> : <Copy size={15} />}
                {copiedType === 'invite' ? t.copied : t.copyInvite}
              </button>
            </div>
          </div>

          {project.googleDocUrl && (
            <div className="card">
              <strong className="text-sm">{lang === 'vi' ? 'Biên tập viên (Google Docs)' : 'Editors (Google Docs)'}</strong>
              <p className="text-xs muted" style={{ margin: '6px 0 12px', lineHeight: 1.5 }}>
                {t.editorDesc}
              </p>
              <a
                href={project.googleDocUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-block"
              >
                <ExternalLink size={15} /> {t.openGoogleDoc}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
