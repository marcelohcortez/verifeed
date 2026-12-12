import React from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { ChecklistItem, ThemeMode } from '../types';
import { BrandMark, Button, PWAInstallButton } from '../components/ui';
import { AboutCard } from '../components/AppUpdates';

interface SettingsScreenProps {
  checklist: ChecklistItem[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  checklistLoading?: boolean;
  onReseedWorkspace: () => void;
}

const RUN_PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Fetch',
    detail: 'Polls enabled RSS, Atom, official, specialist, local, and scraped sources.',
  },
  {
    step: '02',
    title: 'Take every new article',
    detail: 'Each one is assigned a topic by keyword match and priority.',
  },
  {
    step: '03',
    title: 'Match similar articles',
    detail: 'Searches independent outlets for overlapping reporting on the same event.',
  },
  {
    step: '04',
    title: 'Save stories',
    detail: 'Every article appears, with or without other sources. Each keeps the original text and its link.',
  },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  checklist,
  checklistLoading = false,
  theme,
  onToggleTheme,
  onReseedWorkspace,
}) => {
  const completedCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-8 max-w-4xl">
      <header>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
          Deployment readiness, pipeline overview, PWA installation, and workspace utilities.
        </p>
      </header>

      {/* Deployment Checklist */}
      <section className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-[#E6E4DF] dark:border-[#232730] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
              Deployment checklist
            </h2>
            <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] mt-0.5">
              Verify infrastructure dependencies required for automated daily runs.
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-[#141413] dark:text-[#E5E7EB] tabular-nums">
            {checklistLoading ? '…' : `${completedCount} / ${checklist.length} done`}
          </span>
        </div>

        <ul className="divide-y divide-[#E6E4DF] dark:divide-[#232730]">
          {checklist.map((item) => (
            <li key={item.id}>
              <div className="w-full flex items-start justify-between gap-4 px-5 py-4 sm:px-6 text-left">
                <div className="flex items-start gap-3">
                  {item.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                  ) : (
                    <CircleDashed className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-[#141413] dark:text-[#F3F4F6]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
                      {item.description}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 mt-0.5 ${
                    item.done
                      ? 'text-[#15803D] dark:text-[#4ADE80]'
                      : 'text-[#B45309] dark:text-[#FBBF24]'
                  }`}
                >
                  {item.done ? 'Done' : 'Not done'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* How a Run Works */}
      <section className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
            How a run works
          </h2>
          <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] mt-0.5">
            VeriFeed preserves original reporting verbatim and surfaces corroborating links.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {RUN_PIPELINE_STEPS.map((s) => (
            <li
              key={s.step}
              className="p-3.5 rounded-lg bg-[#FAF9F6] dark:bg-[#0F1115] border border-[#E6E4DF] dark:border-[#232730] space-y-1.5"
            >
              <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                {s.step}
              </span>
              <p className="text-sm font-semibold text-[#141413] dark:text-[#F3F4F6]">{s.title}</p>
              <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
                {s.detail}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Appearance & PWA Install */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
                Appearance
              </h2>
              <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] mt-0.5">
                Switch between light newsprint and dark obsidian ink.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onToggleTheme}
              icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </Button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <BrandMark size={40} />
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
                Install as PWA
              </h2>
              <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] mt-0.5">
                Standalone window mode on desktop and home-screen app on iOS & Android.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex-1 min-w-[140px]">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </section>

      <AboutCard />

      {/* Workspace utilities */}
      <section className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
            Workspace
          </h2>
          <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF] mt-0.5">
            Re-seeding adds any missing starter topics and sources and retires dead or non-English feeds. Existing stories and your edits are kept.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onReseedWorkspace}
          >
            Re-seed workspace
          </Button>
        </div>
      </section>
    </div>
  );
};
