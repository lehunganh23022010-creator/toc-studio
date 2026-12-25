import type { BookProject } from '../types';
import { countWords } from '../utils/wordCount';

const TOKEN_KEY = 'toc_studio_google_token';

export interface GoogleTokenState {
  accessToken: string;
  expiresAt: number;
}

export function getSavedGoogleToken(): GoogleTokenState | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GoogleTokenState;
    if (Date.now() > parsed.expiresAt) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearGoogleToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Triggers a Google Identity Services OAuth 2.0 implicit token flow in the browser
 * when the user configures their Web OAuth Client ID.
 */
export async function connectGoogleOAuth(clientId: string): Promise<GoogleTokenState> {
  if (!clientId.trim()) {
    throw new Error('MISSING_CLIENT_ID');
  }
  await loadGisScript();
  const google = (window as unknown as {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; expires_in?: number; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }).google;

  if (!google?.accounts?.oauth2) {
    throw new Error('GIS_UNAVAILABLE');
  }

  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope:
        'https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.readonly',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error ?? 'OAUTH_CANCELLED'));
          return;
        }
        const tokenState: GoogleTokenState = {
          accessToken: resp.access_token,
          expiresAt: Date.now() + (resp.expires_in ?? 3600) * 1000,
        };
        localStorage.setItem(TOKEN_KEY, JSON.stringify(tokenState));
        resolve(tokenState);
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

function loadGisScript(): Promise<void> {
  if (document.getElementById('gis-client-script')) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.id = 'gis-client-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('FAILED_TO_LOAD_GIS'));
    document.head.appendChild(script);
  });
}

interface DocsApiTab {
  tabProperties?: { tabId?: string; title?: string };
  childTabs?: DocsApiTab[];
  documentTab?: {
    body?: {
      content?: Array<{
        endIndex?: number;
        paragraph?: {
          elements?: Array<{ textRun?: { content?: string } }>;
        };
      }>;
    };
  };
}

function flattenTabs(tabs: DocsApiTab[]): DocsApiTab[] {
  const result: DocsApiTab[] = [];
  for (const t of tabs) {
    result.push(t);
    if (t.childTabs?.length) {
      result.push(...flattenTabs(t.childTabs));
    }
  }
  return result;
}

/**
 * Pulls live tab text from Google Docs API v1 when authenticated.
 */
export async function pullFromGoogleDocs(
  project: BookProject,
  accessToken: string
): Promise<BookProject> {
  if (!project.googleDocId) throw new Error('NO_DOC_ID');
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${project.googleDocId}?includeTabsContent=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  const doc = (await res.json()) as { tabs?: DocsApiTab[] };

  const now = new Date().toISOString();
  const tabs = flattenTabs(doc.tabs ?? []);
  if (tabs.length === 0) {
    return { ...project, lastSyncedAt: now, updatedAt: now };
  }

  const updatedScenes = project.scenes.map((scene) => {
    const matched = tabs.find((t) => t.tabProperties?.tabId === scene.tabId);
    if (!matched) return scene;
    const text = (matched.documentTab?.body?.content ?? [])
      .map((el) =>
        (el.paragraph?.elements ?? [])
          .map((run) => run.textRun?.content ?? '')
          .join('')
      )
      .join('')
      .trim();
    if (!scene.dirty && text) {
      return {
        ...scene,
        tabName: matched.tabProperties?.title ?? scene.tabName,
        content: text,
        syncedAt: now,
        dirty: false,
      };
    }
    return scene;
  });

  return {
    ...project,
    scenes: updatedScenes,
    lastSyncedAt: now,
    updatedAt: now,
  };
}

/**
 * Pushes dirty local edits back to Google Docs tabs using batchUpdate replace.
 */
export async function pushToGoogleDocs(
  project: BookProject,
  accessToken: string
): Promise<{ project: BookProject; pushedCount: number }> {
  const dirtyScenes = project.scenes.filter((s) => s.dirty && s.tabId);
  if (dirtyScenes.length === 0) {
    return { project, pushedCount: 0 };
  }
  // Fetch doc end indices per tab
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${project.googleDocId}?includeTabsContent=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`HTTP_${res.status}`);
  const doc = (await res.json()) as { tabs?: DocsApiTab[] };
  const flatTabs = flattenTabs(doc.tabs ?? []);

  const requests: Array<Record<string, unknown>> = [];
  for (const scene of dirtyScenes) {
    const tab = flatTabs.find((t) => t.tabProperties?.tabId === scene.tabId);
    if (!tab) continue;
    const contentArr = tab.documentTab?.body?.content ?? [];
    const lastEnd = contentArr[contentArr.length - 1]?.endIndex ?? 1;
    if (lastEnd > 2) {
      requests.push({
        deleteContentRange: {
          range: { startIndex: 1, endIndex: lastEnd - 1, tabId: scene.tabId },
        },
      });
    }
    if (scene.content) {
      requests.push({
        insertText: {
          location: { index: 1, tabId: scene.tabId },
          text: scene.content,
        },
      });
    }
  }

  if (requests.length > 0) {
    const updateRes = await fetch(
      `https://docs.googleapis.com/v1/documents/${project.googleDocId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      }
    );
    if (!updateRes.ok) throw new Error(`PUSH_HTTP_${updateRes.status}`);
  }

  const now = new Date().toISOString();
  const nextProject: BookProject = {
    ...project,
    lastSyncedAt: now,
    updatedAt: now,
    scenes: project.scenes.map((s) =>
      s.dirty ? { ...s, dirty: false, syncedAt: now } : s
    ),
  };
  return { project: nextProject, pushedCount: dirtyScenes.length };
}

export function exportProjectMarkdown(project: BookProject): string {
  const lines: string[] = [
    `# ${project.title}`,
    `_${project.subtitle}_`,
    ``,
    `Tác giả: ${project.author}`,
    `Tổng số từ: ${project.scenes.reduce((s, sc) => s + countWords(sc.content), 0)}`,
    ``,
  ];

  const sortedChapters = [...project.chapters].sort((a, b) => a.order - b.order);
  for (const ch of sortedChapters) {
    lines.push(`---`, ``, `## Chương ${ch.number}: ${ch.title}`, ``);
    if (ch.summary) lines.push(`> ${ch.summary}`, ``);
    const chScenes = project.scenes
      .filter((s) => s.chapterId === ch.id)
      .sort((a, b) => a.order - b.order);
    for (const sc of chScenes) {
      lines.push(`### ${sc.title} (${sc.tabName})`, ``);
      lines.push(sc.content.trim() || '_[Tab trống]_', ``);
    }
  }
  return lines.join('\n');
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
