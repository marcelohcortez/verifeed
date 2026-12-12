import React from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import { Story } from '../types';

// The single place that decides WHAT gets shared. For now it is the publisher's original link.
// Later: return a VeriFeed link with a temporary access code instead.
export function shareUrlFor(story: Story): string {
  return story.originalUrl;
}

export function shareLinks(title: string, url: string) {
  return {
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n\n${url}`)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
  };
}

const linkClass =
  'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#E6E4DF] dark:border-[#232730] bg-white dark:bg-[#14161B] text-xs font-medium text-[#141413] dark:text-[#F3F4F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]';

export const ShareMenu: React.FC<{ story: Story; compact?: boolean }> = ({ story, compact = false }) => {
  const url = shareUrlFor(story);
  if (!/^https?:\/\//i.test(url)) return null;
  const links = shareLinks(story.headline, url);
  return (
    <div className="inline-flex items-center gap-2" role="group" aria-label="Share this story">
      {!compact && <span className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">Share:</span>}
      <a href={links.email} className={linkClass} aria-label="Share by email" title="Share by email">
        <Mail className="w-4 h-4 shrink-0" />
        {!compact && <span>Email</span>}
      </a>
      <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={linkClass} aria-label="Share on WhatsApp" title="Share on WhatsApp">
        <MessageCircle className="w-4 h-4 shrink-0" />
        {!compact && <span>WhatsApp</span>}
      </a>
    </div>
  );
};
