import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui';

interface NotFoundScreenProps {
  onGoHome: () => void;
  onGoStories: () => void;
}

export const NotFoundScreen: React.FC<NotFoundScreenProps> = ({ onGoHome, onGoStories }) => (
  <div className="min-h-[65vh] flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-8 text-center space-y-4">
      <div className="w-12 h-12 rounded-xl bg-[#F2F0EB] dark:bg-[#1E2128] text-[#5E5C56] dark:text-[#9CA3AF] flex items-center justify-center mx-auto">
        <Compass className="w-6 h-6" />
      </div>
      <p className="font-mono text-xs font-semibold tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
        404 · PAGE NOT FOUND
      </p>
      <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F3F4F6] text-balance">
        This page is not in the archive.
      </h1>
      <p className="text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
        The requested route or story link does not exist. Return to your verification desk or
        browse archived stories.
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <Button variant="primary" icon={<ArrowLeft className="w-4 h-4" />} onClick={onGoHome}>
          Back to overview
        </Button>
        <Button variant="outline" onClick={onGoStories}>
          Browse stories
        </Button>
      </div>
    </div>
  </div>
);
