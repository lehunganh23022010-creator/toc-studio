export type Language = 'vi' | 'en';
export type Theme = 'light' | 'dark';
export type NavTab = 'overview' | 'manuscript' | 'characters' | 'timeline';
export type ManuscriptViewMode = 'chapters' | 'tabs';
export type SceneStatus = 'idea' | 'drafting' | 'done' | 'editing';

export interface SceneComment {
  id: string;
  author: string;
  role: 'author' | 'editor' | 'beta';
  text: string;
  createdAt: string;
  resolved?: boolean;
}

export interface Scene {
  id: string;
  chapterId: string;
  tabId: string;
  tabName: string;
  parentTabName?: string;
  nestingLevel?: number;
  title: string;
  content: string;
  status: SceneStatus;
  order: number;
  location: string;
  timeframe: string;
  povCharacterId?: string;
  characterIds: string[];
  notes: string;
  comments: SceneComment[];
  updatedAt: string;
  syncedAt?: string;
  dirty?: boolean;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  targetWords: number;
  order: number;
}

export interface Faction {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  description: string;
  color: string;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  factionId: string;
  summary: string;
  arc: string;
  noteFromDoc?: string;
  isProtagonist?: boolean;
  isStarterFive?: boolean;
}

export interface TimelineEvent {
  id: string;
  dateLabel: string;
  location: string;
  title: string;
  description: string;
  sceneId?: string;
  order: number;
}

export interface BookProject {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  genre: string;
  coverUrl?: string;
  googleDocId: string;
  googleDocUrl: string;
  targetWords: number;
  dailyGoalWords: number;
  todayWords: number;
  streakDays: number;
  chapters: Chapter[];
  scenes: Scene[];
  factions: Faction[];
  characters: Character[];
  timeline: TimelineEvent[];
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  language: Language;
  theme: Theme;
  editorFontSize: number;
  googleClientId: string;
  readerModeDefault: boolean;
  authorName: string;
}
