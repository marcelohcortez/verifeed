import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Newspaper,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { RunRecord, Source, Story, Topic } from '../types';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/date';
import { Button, EmptyState, ListSkeleton, StatusBadge } from '../components/ui';

// Matches the cron in vercel.json ("0 6 * * *"): every day at 06:00 UTC.
function nextScheduledRun(now = new Date()) {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 6, 0, 0));
  if (next.getTime() <= now.getTime()) next.setUTCDate(next.getUTCDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(next.getUTCDate())}/${pad(next.getUTCMonth() + 1)}/${next.getUTCFullYear()} · 06:00 UTC`;
}

interface OverviewScreenProps {
  stories: Story[];
  topics: Topic[];
  sources: Source[];
  runs: RunRecord[];
  isRunningUpdate: boolean;
  runAlreadyInProgressNotice: boolean;
  lastRunSuccessNotice: string | null;
  previewLoading: boolean;
  onUpdateNow: () => void;
  onOpenStory: (storyId: string) => void;
  onNavigateStories: () => void;
  onNavigateTopics: () => void;
  onNavigateRuns: () => void;
  onReseedWorkspace: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  stories,
  topics,
  sources,
  runs,
  isRunningUpdate,
  runAlreadyInProgressNotice,
  lastRunSuccessNotice,
  previewLoading,
  onUpdateNow,
  onOpenStory,
  onNavigateStories,
  onNavigateTopics,
  onNavigateRuns,
  onReseedWorkspace,
}) => {
  const activeTopicsCount = topics.filter((t) => t.active).length;
  const healthySourcesCount = sources.filter((s) => s.active && s.health === 'healthy').length;
  const latestRun = runs[0] ?? null;
  const latestStories = stories.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Hero / Header Block */}
      <section className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider uppercase text-[#5E5C56] dark:text-[#9CA3AF]">
              Daily verification desk
            </p>
            <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6] text-balance">
              Original reporting cross-checked against independent coverage.
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
              Each run collects every new article from your sources. Reports of the same news are
              linked under the first one published.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="primary"
              size="lg"
              loading={isRunningUpdate}
              onClick={onUpdateNow}
              icon={<RefreshCw className="w-4 h-4" />}
            >
              {isRunningUpdate ? 'Running update...' : 'Update now'}
            </Button>
          </div>
        </div>

        {/* Run state banners: already in progress & success */}
        {runAlreadyInProgressNotice && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2.5 px-4 py-3 rounded-lg border border-[#FDE68A] dark:border-[#92400E]/60 bg-[#FFFBEB] dark:bg-[#451A03]/40 text-sm text-[#B45309] dark:text-[#FBBF24]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              A run is already in progress. Wait for the active verification pass to finish before
              starting another.
            </span>
          </div>
        )}

        {lastRunSuccessNotice && !runAlreadyInProgressNotice && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2.5 px-4 py-3 rounded-lg border border-[#BBF7D0] dark:border-[#166534]/60 bg-[#ECFDF5] dark:bg-[#052E16]/40 text-sm text-[#15803D] dark:text-[#4ADE80]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{lastRunSuccessNotice}</span>
          </div>
        )}

        {/* Schedule & Last Run Status Strip */}
        <div className="mt-6 pt-5 border-t border-[#E6E4DF] dark:border-[#232730] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-start gap-3">
            <CalendarClock className="w-4 h-4 text-[#5E5C56] dark:text-[#9CA3AF] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">Next scheduled run (daily)</p>
              <p className="mt-0.5 font-mono text-xs sm:text-sm font-medium text-[#141413] dark:text-[#F3F4F6] tabular-nums">
                {nextScheduledRun()}
              </p>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">Last run result</p>
              {latestRun ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge kind={{ group: 'run', value: latestRun.status }} />
                  <span className="font-mono text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
                    {formatDateTimeDDMMYYYY(latestRun.finishedAt ?? latestRun.startedAt)}
                  </span>
                  <span className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
                    · {latestRun.storiesCreated} {latestRun.storiesCreated === 1 ? 'story' : 'stories'} created
                  </span>
                </div>
              ) : (
                <p className="mt-0.5 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">No runs recorded</p>
              )}
            </div>
            {latestRun && (
              <button
                type="button"
                onClick={onNavigateRuns}
                className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
              >
                Run log
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section aria-label="Workspace summary metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF]">Active topics</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F3F4F6] tabular-nums">
              {activeTopicsCount}
            </p>
            <p className="mt-1 text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
              of {topics.length} configured
            </p>
          </div>

          <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF]">Healthy sources</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F3F4F6] tabular-nums">
              {healthySourcesCount}
            </p>
            <p className="mt-1 text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
              of {sources.length} tracked
            </p>
          </div>

          <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF]">Stories</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F3F4F6] tabular-nums">
              {stories.length}
            </p>
            <p className="mt-1 text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
              Archived originals
            </p>
          </div>

          <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF]">Last run status</p>
            <div className="mt-2.5">
              {latestRun ? (
                <StatusBadge kind={{ group: 'run', value: latestRun.status }} />
              ) : (
                <span className="text-sm font-medium text-[#5E5C56] dark:text-[#9CA3AF]">None</span>
              )}
            </div>
            <p className="mt-2 text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
              {latestRun ? formatDateDDMMYYYY(latestRun.startedAt) : 'Waiting for first run'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Split: Latest Stories & Topic Pulse */}
      {previewLoading ? (
        <ListSkeleton rows={3} />
      ) : stories.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="w-5 h-5" />}
          title="No stories yet, run an update"
          description="Your workspace has no archived stories yet. Run an update to fetch one matching article and check independent sources, or re-seed sample workspace data."
          action={
            <Button
              variant="primary"
              loading={isRunningUpdate}
              onClick={onUpdateNow}
              icon={<RefreshCw className="w-4 h-4" />}
            >
              Update now
            </Button>
          }
          secondaryAction={
            <Button
              variant="outline"
              onClick={onReseedWorkspace}
              icon={<RotateCcw className="w-4 h-4" />}
            >
              Re-seed workspace
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Latest Stories (8 cols) */}
          <section className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#141413] dark:text-[#F3F4F6]">
                Latest stories
              </h2>
              <button
                type="button"
                onClick={onNavigateStories}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl divide-y divide-[#E6E4DF] dark:divide-[#232730]">
              {latestStories.map((story) => (
                <article key={story.id} className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
                    <span className="font-medium text-[#141413] dark:text-[#E5E7EB]">
                      {story.topicName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{story.originalSourceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateDDMMYYYY(story.publishedAt)}
                    </span>
                  </div>

                  <h3 className="mt-2 font-serif text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F3F4F6] leading-snug text-balance">
                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id)}
                      className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      {story.headline}
                    </button>
                  </h3>

                  <p className="mt-2 text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed line-clamp-2">
                    {story.excerpt}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
                      {story.corroborations.length === 0
                        ? 'No other sources matched yet'
                        : `${story.corroborations.length} other ${
                            story.corroborations.length === 1 ? 'source' : 'sources'
                          } also reported this`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenStory(story.id)}
                      className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Read story
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Topic Pulse (4 cols) */}
          <section className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#141413] dark:text-[#F3F4F6]">
                Topic pulse
              </h2>
              <button
                type="button"
                onClick={onNavigateTopics}
                className="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl divide-y divide-[#E6E4DF] dark:divide-[#232730]">
              {topics.length === 0 ? (
                <div className="p-5 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
                  No topics configured yet.
                </div>
              ) : (
                topics.map((topic) => (
                  <div key={topic.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#141413] dark:text-[#F3F4F6] leading-snug">
                        {topic.name}
                      </p>
                      <StatusBadge kind={{ group: 'active', value: topic.active }} />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
                      <span>Priority {topic.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span>{topic.storiesMatchedCount} stories</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateDDMMYYYY(topic.lastMatchedAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* Secondary Admin Footer Action: Re-seed workspace */}
      <section className="pt-4 border-t border-[#E6E4DF] dark:border-[#232730] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
          Admin workspace utilities — restore the baseline sample stories, topics, sources, and run
          logs at any time.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onReseedWorkspace}
          icon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Re-seed workspace
        </Button>
      </section>
    </div>
  );
};
