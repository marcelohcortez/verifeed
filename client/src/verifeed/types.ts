export type ThemeMode = 'light' | 'dark';

export type RouteKey =
  | 'overview'
  | 'topics'
  | 'stories'
  | 'story-detail'
  | 'sources'
  | 'run-history'
  | 'settings'
  | 'admin'
  | 'not-found';

export type SourceType =
  | 'RSS'
  | 'Atom'
  | 'official'
  | 'specialist'
  | 'local'
  | 'scraped page';

export type SourceHealth = 'healthy' | 'degraded' | 'offline' | 'untested';

export type RunType = 'manual' | 'automatic';

export type RunStatus = 'queued' | 'running' | 'completed' | 'partial' | 'failed';

export interface CorroboratingArticle {
  id: string;
  headline: string;
  publisher: string;
  url: string;
  publishedAt: string; // ISO date string
}

export interface Story {
  id: string;
  topicId: string;
  topicName: string;
  originalSourceId: string;
  originalSourceName: string;
  originalUrl: string;
  headline: string;
  excerpt: string;
  body: string;
  publishedAt: string; // ISO date string
  createdAt: string; // ISO date string
  corroborations: CorroboratingArticle[];
}

export interface Topic {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  exclusions: string[];
  languages: string[];
  regions: string[];
  priority: number; // 0-100
  storiesPerRun: number;
  active: boolean;
  storiesMatchedCount: number;
  lastMatchedAt: string | null;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: SourceType;
  country: string;
  language: string;
  active: boolean;
  health: SourceHealth;
  lastRetrievedAt: string | null;
  failureCount: number;
}

export interface RunRecord {
  id: string;
  type: RunType;
  status: RunStatus;
  startedAt: string;
  finishedAt: string | null;
  articlesFetched: number;
  storiesCreated: number;
  errorCount: number;
  errorMessage?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  done: boolean;
}

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}
