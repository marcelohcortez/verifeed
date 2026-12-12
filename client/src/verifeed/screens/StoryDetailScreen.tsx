import React from 'react';
import { ArrowLeft, ExternalLink, Newspaper } from 'lucide-react';
import { Story } from '../types';
import { formatDateDDMMYYYY } from '../utils/date';
import { Button } from '../components/ui';
import { ShareMenu } from '../components/ShareMenu';

interface StoryDetailScreenProps {
  story: Story | undefined;
  // The publisher's full article as plain text, once loaded; otherwise the feed excerpt is shown.
  fullText: string | null;
  textState: 'loading' | 'ok' | 'paywalled' | 'unavailable';
  onBack: () => void;
}

export const StoryDetailScreen: React.FC<StoryDetailScreenProps> = ({ story, fullText, textState, onBack }) => {
  if (!story) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5E5C56] hover:text-[#141413] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to stories</span>
        </button>
        <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-8 text-center">
          <h1 className="font-serif text-2xl font-semibold text-[#141413] dark:text-[#F3F4F6]">
            Story not found
          </h1>
          <p className="mt-2 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
            This story may have been removed or the workspace was reset.
          </p>
          <div className="mt-5">
            <Button onClick={onBack}>Return to stories</Button>
          </div>
        </div>
      </div>
    );
  }

  const paragraphs = (fullText ?? story.body).split('\n\n').filter(Boolean);

  return (
    <article className="max-w-[740px] mx-auto space-y-8">
      {/* Back Navigation */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-[#5E5C56] hover:text-[#141413] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to stories</span>
        </button>
      </div>

      {/* Article Header */}
      <header className="space-y-4 pb-6 border-b border-[#E6E4DF] dark:border-[#232730]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#E6E4DF] dark:border-[#232730] bg-white dark:bg-[#14161B] text-xs font-semibold text-[#141413] dark:text-[#F3F4F6]">
            {story.originalSourceName}
          </span>
          <span className="font-mono text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
            {formatDateDDMMYYYY(story.publishedAt)}
          </span>
          <span aria-hidden="true" className="text-[#8C8982] dark:text-[#6B7280] text-xs">
            ·
          </span>
          <span className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
            {story.topicName}
          </span>
        </div>

        <h1 className="font-serif text-[28px] sm:text-[36px] lg:text-[40px] font-semibold leading-[1.18] tracking-tight text-[#141413] dark:text-[#F3F4F6] text-balance">
          {story.headline}
        </h1>
      </header>

      {/* Plain-Text Original Body (Zero Rewriting) */}
      <section aria-label="Original article text" className="space-y-5 max-w-[68ch]">
        {paragraphs.map((para, idx) => (
          <p
            key={idx}
            className="text-[16px] sm:text-[17px] leading-[1.75] text-[#1C1B19] dark:text-[#E5E7EB]"
          >
            {para}
          </p>
        ))}
      </section>

      {textState !== 'ok' && (
        <p role="status" className="text-sm text-[#5E5C56] dark:text-[#9CA3AF] border-l-2 border-[#E6E4DF] dark:border-[#232730] pl-3">
          {textState === 'loading'
            ? 'Loading the full story…'
            : textState === 'paywalled'
              ? `The full story is for ${story.originalSourceName} subscribers, so only the excerpt is shown.`
              : `The full story could not be loaded from ${story.originalSourceName}, so only the excerpt is shown.`}
        </p>
      )}

      {/* Prominent Read Original CTA */}
      <div className="pt-2 flex flex-wrap items-center gap-3">
        <a
          href={story.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:text-[#0C0D10] dark:hover:bg-[#60A5FA] text-sm font-semibold transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <span>Read the original on {story.originalSourceName}</span>
          <ExternalLink className="w-4 h-4 shrink-0" />
        </a>
        <ShareMenu story={story} />
      </div>

      {/* Footer Block: Also Reported By Other Sources */}
      <footer className="pt-8 border-t border-[#E6E4DF] dark:border-[#232730] space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-xl font-semibold text-[#141413] dark:text-[#F3F4F6]">
            Also reported by other sources
          </h2>
          {story.corroborations.length > 0 && (
            <span className="font-mono text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums">
              {story.corroborations.length} matched
            </span>
          )}
        </div>

        {story.corroborations.length === 0 ? (
          <div className="flex items-center gap-3 px-5 py-6 rounded-xl border border-dashed border-[#D6D3CB] dark:border-[#2A2E39] bg-white/60 dark:bg-[#14161B]/60 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
            <Newspaper className="w-4 h-4 shrink-0" />
            <span>No similar coverage found yet</span>
          </div>
        ) : (
          <ul className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl divide-y divide-[#E6E4DF] dark:divide-[#232730]">
            {story.corroborations.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-4 p-4 sm:p-5 hover:bg-[#FAF9F6] dark:hover:bg-[#1A1D24] transition-colors group min-h-[56px]"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm sm:text-[15px] font-medium text-[#141413] dark:text-[#F3F4F6] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] leading-snug">
                      {item.headline}
                    </p>
                    <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] flex items-center gap-2">
                      <span className="font-medium">{item.publisher}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateDDMMYYYY(item.publishedAt)}
                      </span>
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#8C8982] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] shrink-0 mt-1" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </footer>
    </article>
  );
};
