import React, { useMemo, useState } from 'react';
import { Newspaper, Search, X } from 'lucide-react';
import { Story, Topic } from '../types';
import { formatDateDDMMYYYY } from '../utils/date';
import { Button, EmptyState, ErrorState, ListSkeleton } from '../components/ui';
import { ShareMenu } from '../components/ShareMenu';

interface StoriesScreenProps {
  stories: Story[];
  topics: Topic[];
  previewLoading: boolean;
  previewError: boolean;
  onRetryError: () => void;
  onOpenStory: (storyId: string) => void;
  onUpdateNow: () => void;
}

export const StoriesScreen: React.FC<StoriesScreenProps> = ({
  stories,
  topics,
  previewLoading,
  previewError,
  onRetryError,
  onOpenStory,
  onUpdateNow,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((story) => {
      const matchesTopic = selectedTopicId === 'all' || story.topicId === selectedTopicId;
      if (!matchesTopic) return false;
      if (!q) return true;
      return (
        story.headline.toLowerCase().includes(q) ||
        story.excerpt.toLowerCase().includes(q) ||
        story.originalSourceName.toLowerCase().includes(q) ||
        story.topicName.toLowerCase().includes(q)
      );
    });
  }, [stories, searchQuery, selectedTopicId]);

  const hasActiveFilter = searchQuery.trim() !== '' || selectedTopicId !== 'all';

  return (
    <div className="space-y-6">
      {/* Page Header + Search */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">
            Stories
          </h1>
          <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
            Original articles archived with corroborating coverage links across outlets.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8C8982] dark:text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headlines, sources, topics..."
            aria-label="Search stories"
            className="w-full min-h-[44px] md:min-h-[40px] pl-9 pr-9 py-2 text-sm rounded-lg bg-white dark:bg-[#14161B] text-[#141413] dark:text-[#F3F4F6] placeholder:text-[#8C8982] dark:placeholder:text-[#6B7280] border border-[#E6E4DF] dark:border-[#232730] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#8C8982] hover:text-[#141413] dark:hover:text-[#F3F4F6] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Interactive Topic Filter Bar */}
      {stories.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter stories by topic"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTopicId === 'all'}
            onClick={() => setSelectedTopicId('all')}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedTopicId === 'all'
                ? 'bg-[#141413] text-white dark:bg-[#F3F4F6] dark:text-[#0C0D10]'
                : 'bg-white dark:bg-[#14161B] text-[#5E5C56] dark:text-[#9CA3AF] border border-[#E6E4DF] dark:border-[#232730] hover:text-[#141413] dark:hover:text-[#F3F4F6]'
            }`}
          >
            All topics ({stories.length})
          </button>
          {topics.map((topic) => {
            const count = stories.filter((s) => s.topicId === topic.id).length;
            const active = selectedTopicId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTopicId(topic.id)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-white dark:bg-[#F3F4F6] dark:text-[#0C0D10]'
                    : 'bg-white dark:bg-[#14161B] text-[#5E5C56] dark:text-[#9CA3AF] border border-[#E6E4DF] dark:border-[#232730] hover:text-[#141413] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {topic.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Content States */}
      {previewError ? (
        <ErrorState
          title="Could not load stories"
          message="The story archive query timed out. Check database connectivity or try again."
          onRetry={onRetryError}
        />
      ) : previewLoading ? (
        <ListSkeleton rows={4} />
      ) : stories.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="w-5 h-5" />}
          title="No stories archived yet"
          description="Run an update from Overview to pull your first original article and match corroborating outlets."
          action={
            <Button variant="primary" onClick={onUpdateNow}>
              Update now
            </Button>
          }
        />
      ) : filteredStories.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="No matching stories"
          description="No archived stories match your current search terms or selected topic filter."
          action={
            hasActiveFilter ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedTopicId('all');
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredStories.map((story) => (
            <article
              key={story.id}
              className="group flex flex-col justify-between bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] hover:border-[#C9C5BC] dark:hover:border-[#363B48] rounded-xl p-5 sm:p-6 transition-colors"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
                  <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                    {story.topicName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{story.originalSourceName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDateDDMMYYYY(story.publishedAt)}
                  </span>
                </div>

                <h2 className="mt-2.5 font-serif text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F3F4F6] leading-snug text-balance">
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    className="text-left hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    {story.headline}
                  </button>
                </h2>

                <p className="mt-2.5 text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed line-clamp-3">
                  {story.excerpt}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E6E4DF] dark:border-[#232730] flex items-center justify-between gap-3 text-xs">
                <span className="text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
                  {story.corroborations.length === 0
                    ? '0 other sources'
                    : `${story.corroborations.length} other ${
                        story.corroborations.length === 1 ? 'source' : 'sources'
                      }`}
                </span>
                <div className="flex items-center gap-3">
                  <ShareMenu story={story} compact />
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    className="font-medium text-[#141413] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    Open story →
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
