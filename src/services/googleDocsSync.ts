import type { BookProject, Scene } from '../types';
import { countWords, makeId } from '../utils/wordCount';

const TOKEN_KEY = 'toc_studio_google_token';
const EXPIRY_BUFFER_MS = 60_000;

export interface GoogleTokenState {
  accessToken: string;
  expiresAt: number;
}

export interface PullResult {
  project: BookProject;
  updatedCount: number;
  addedCount: number;
  skippedDirtyCount: number;
}

export interface PushResult {
  project: BookProject;
  pushedCount: number;
  skippedNoTabCount: number;
}

export class GoogleSyncError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = 'GoogleSyncError';
    this.code = code;
  }
}

export function getSavedGoogleToken(): GoogleTokenState | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GoogleTokenState;
    if (!parsed.accessToken || Date.now() + EXPIRY_BUFFER_MS > parsed.expiresAt) {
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

interface GisWindow {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (resp: {
            access_token?: string;
            expires_in?: number;
            error?: string;
            error_description?: string;
          }) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
      };
    };
  };
}

/**
 * Triggers a Google Identity Services OAuth 2.0 implicit token flow in the browser.
 * Includes error_callback so closing or blocking the popup never freezes the UI.
 */
export async function connectGoogleOAuth(clientId: string): Promise<GoogleTokenState> {
  const trimmed = clientId.trim();
  if (!trimmed) {
    throw new GoogleSyncError('MISSING_CLIENT_ID');
  }
  await loadGisScript();
  const oauth2 = (window as unknown as GisWindow).google?.accounts?.oauth2;

  if (!oauth2) {
    throw new GoogleSyncError('GIS_UNAVAILABLE');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finishErr = (err: GoogleSyncError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    const client = oauth2.initTokenClient({
      client_id: trimmed,
      scope:
        'https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.readonly',
      callback: (resp) => {
        if (settled) return;
        if (resp.error || !resp.access_token) {
          finishErr(
            new GoogleSyncError(resp.error ?? 'OAUTH_CANCELLED', resp.error_description ?? resp.error)
          );
          return;
        }
        settled = true;
        const tokenState: GoogleTokenState = {
          accessToken: resp.access_token,
          expiresAt: Date.now() + (resp.expires_in ?? 3600) * 1000,
        };
        localStorage.setItem(TOKEN_KEY, JSON.stringify(tokenState));
        resolve(tokenState);
      },
      error_callback: (err) => {
        const type = err?.type ?? 'popup_closed';
        finishErr(new GoogleSyncError(type, err?.message ?? type));
      },
    });
    client.requestAccessToken({ prompt: '' });
  });
}

let gisLoadPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if ((window as unknown as GisWindow).google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('gis-client-script') as HTMLScriptElement | null;
    if (existing) {
      existing.remove();
    }
    const script = document.createElement('script');
    script.id = 'gis-client-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if ((window as unknown as GisWindow).google?.accounts?.oauth2) {
        resolve();
      } else {
        gisLoadPromise = null;
        reject(new GoogleSyncError('GIS_UNAVAILABLE'));
      }
    };
    script.onerror = () => {
      gisLoadPromise = null;
      script.remove();
      reject(new GoogleSyncError('FAILED_TO_LOAD_GIS'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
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

interface FlattenedTab {
  tab: DocsApiTab;
  nestingLevel: number;
  parentTabName?: string;
  rootTabId?: string;
}

function flattenTabs(
  tabs: DocsApiTab[],
  nestingLevel = 0,
  parentTabName?: string,
  rootTabId?: string
): FlattenedTab[] {
  const result: FlattenedTab[] = [];
  for (const t of tabs) {
    const thisId = t.tabProperties?.tabId;
    const thisTitle = t.tabProperties?.title;
    const effectiveRoot = rootTabId ?? thisId;
    result.push({
      tab: t,
      nestingLevel,
      parentTabName,
      rootTabId: effectiveRoot,
    });
    if (t.childTabs?.length) {
      result.push(...flattenTabs(t.childTabs, nestingLevel + 1, thisTitle, effectiveRoot));
    }
  }
  return result;
}

function extractTabText(tab: DocsApiTab): string {
  const raw = (tab.documentTab?.body?.content ?? [])
    .map((el) =>
      (el.paragraph?.elements ?? [])
        .map((run) => run.textRun?.content ?? '')
        .join('')
    )
    .join('');
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function throwForHttpStatus(status: number, prefix = ''): never {
  if (status === 401) {
    clearGoogleToken();
    throw new GoogleSyncError('TOKEN_EXPIRED', `${prefix}HTTP_401`);
  }
  if (status === 403) {
    throw new GoogleSyncError('FORBIDDEN', `${prefix}HTTP_403`);
  }
  if (status === 404) {
    throw new GoogleSyncError('DOC_NOT_FOUND', `${prefix}HTTP_404`);
  }
  throw new GoogleSyncError(`${prefix}HTTP_${status}`, `${prefix}HTTP_${status}`);
}

const CHARACTER_SYSTEM_ROOT_TAB_ID = 't.tr3p6t4xn829';

/**
 * Pulls live tab text (including nested child tabs) from Google Docs API v1.
 * Discovers new scene tabs added in Google Docs and skips overwriting dirty local edits.
 */
export async function pullFromGoogleDocs(
  project: BookProject,
  accessToken: string
): Promise<PullResult> {
  if (!project.googleDocId) throw new GoogleSyncError('NO_DOC_ID');
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${project.googleDocId}?includeTabsContent=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throwForHttpStatus(res.status, 'PULL_');
  }
  const doc = (await res.json()) as { tabs?: DocsApiTab[] };

  const now = new Date().toISOString();
  const flatTabs = flattenTabs(doc.tabs ?? []);
  if (flatTabs.length === 0) {
    return {
      project: { ...project, lastSyncedAt: now, updatedAt: now },
      updatedCount: 0,
      addedCount: 0,
      skippedDirtyCount: 0,
    };
  }

  let updatedCount = 0;
  let skippedDirtyCount = 0;
  const matchedTabIds = new Set<string>();

  const updatedScenes = project.scenes.map((scene) => {
    const matched = flatTabs.find((ft) => ft.tab.tabProperties?.tabId === scene.tabId);
    if (!matched) return scene;
    if (scene.tabId) matchedTabIds.add(scene.tabId);

    const text = extractTabText(matched.tab);
    const nextTabName = matched.tab.tabProperties?.title ?? scene.tabName;

    if (scene.dirty) {
      if (text !== scene.content.trim()) {
        skippedDirtyCount += 1;
      }
      return scene;
    }

    if (
      text !== scene.content.trim() ||
      nextTabName !== scene.tabName ||
      matched.nestingLevel !== (scene.nestingLevel ?? 0) ||
      matched.parentTabName !== scene.parentTabName
    ) {
      updatedCount += 1;
      return {
        ...scene,
        tabName: nextTabName,
        parentTabName: matched.parentTabName,
        nestingLevel: matched.nestingLevel,
        content: text,
        syncedAt: now,
        dirty: false,
      };
    }

    return {
      ...scene,
      syncedAt: now,
    };
  });

  // Discover new scene tabs added in Google Docs (ignore character system subtree)
  const newScenes: Scene[] = [];
  const defaultChapterId =
    project.chapters[project.chapters.length - 1]?.id ?? project.chapters[0]?.id ?? 'ch-1';

  for (const ft of flatTabs) {
    const tid = ft.tab.tabProperties?.tabId;
    if (!tid || matchedTabIds.has(tid)) continue;
    if (ft.rootTabId === CHARACTER_SYSTEM_ROOT_TAB_ID) continue;
    const title = ft.tab.tabProperties?.title ?? tid;
    const text = extractTabText(ft.tab);
    newScenes.push({
      id: `sc-${tid}` || makeId('sc'),
      chapterId: defaultChapterId,
      tabId: tid,
      tabName: title,
      parentTabName: ft.parentTabName,
      nestingLevel: ft.nestingLevel,
      title,
      content: text,
      status: text ? 'drafting' : 'idea',
      order: updatedScenes.length + newScenes.length,
      location: '',
      timeframe: '',
      characterIds: [],
      notes: '',
      comments: [],
      updatedAt: now,
      syncedAt: now,
      dirty: false,
    });
  }

  return {
    project: {
      ...project,
      scenes: [...updatedScenes, ...newScenes],
      lastSyncedAt: now,
      updatedAt: now,
    },
    updatedCount,
    addedCount: newScenes.length,
    skippedDirtyCount,
  };
}

/**
 * Pushes dirty local edits back to matching Google Docs tabs using batchUpdate replace.
 * Only clears `dirty` on scenes that were actually pushed (never drops unsynced flags).
 */
export async function pushToGoogleDocs(
  project: BookProject,
  accessToken: string
): Promise<PushResult> {
  if (!project.googleDocId) throw new GoogleSyncError('NO_DOC_ID');
  const dirtyScenes = project.scenes.filter((s) => s.dirty);
  if (dirtyScenes.length === 0) {
    return { project, pushedCount: 0, skippedNoTabCount: 0 };
  }

  const pushableScenes = dirtyScenes.filter((s) => Boolean(s.tabId));
  const skippedNoTabCount = dirtyScenes.length - pushableScenes.length;

  if (pushableScenes.length === 0) {
    return { project, pushedCount: 0, skippedNoTabCount };
  }

  // Fetch doc end indices per tab
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${project.googleDocId}?includeTabsContent=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throwForHttpStatus(res.status, 'PUSH_FETCH_');
  }
  const doc = (await res.json()) as { tabs?: DocsApiTab[] };
  const flatTabs = flattenTabs(doc.tabs ?? []);

  const requests: Array<Record<string, unknown>> = [];
  const pushedSceneIds = new Set<string>();
  let missingTabCount = 0;

  for (const scene of pushableScenes) {
    const entry = flatTabs.find((ft) => ft.tab.tabProperties?.tabId === scene.tabId);
    if (!entry) {
      missingTabCount += 1;
      continue;
    }
    const contentArr = entry.tab.documentTab?.body?.content ?? [];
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
    pushedSceneIds.add(scene.id);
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
    if (!updateRes.ok) {
      throwForHttpStatus(updateRes.status, 'PUSH_');
    }
  }

  const now = new Date().toISOString();
  const nextProject: BookProject = {
    ...project,
    lastSyncedAt: pushedSceneIds.size > 0 ? now : project.lastSyncedAt,
    updatedAt: now,
    scenes: project.scenes.map((s) =>
      pushedSceneIds.has(s.id) ? { ...s, dirty: false, syncedAt: now } : s
    ),
  };

  return {
    project: nextProject,
    pushedCount: pushedSceneIds.size,
    skippedNoTabCount: skippedNoTabCount + missingTabCount,
  };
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
