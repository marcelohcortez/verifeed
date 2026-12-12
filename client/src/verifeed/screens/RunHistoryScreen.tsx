import React, { useState } from 'react';
import { ChevronDown, ChevronRight, History } from 'lucide-react';
import { RunRecord } from '../types';
import { formatDateTimeDDMMYYYY } from '../utils/date';
import { Button, EmptyState, ErrorState, ListSkeleton, StatusBadge } from '../components/ui';

interface RunHistoryScreenProps {
  runs: RunRecord[];
  previewLoading: boolean;
  previewError: boolean;
  onRetryError: () => void;
  onUpdateNow: () => void;
}

export const RunHistoryScreen: React.FC<RunHistoryScreenProps> = ({
  runs,
  previewLoading,
  previewError,
  onRetryError,
  onUpdateNow,
}) => {
  const [expandedRunId, setExpandedRunId] = useState<string | null>(
    runs.find((r) => r.errorMessage)?.id ?? null
  );

  const toggleExpand = (id: string) => {
    setExpandedRunId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">
          Run history
        </h1>
        <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
          Audit manual and automatic daily runs, article counts, and error logs.
        </p>
      </header>

      {previewError ? (
        <ErrorState
          title="Could not load run history"
          message="Execution log records failed to load."
          onRetry={onRetryError}
        />
      ) : previewLoading ? (
        <ListSkeleton rows={4} />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5" />}
          title="No runs recorded yet"
          description="Trigger a manual update or wait for the scheduled daily job to record your first run."
          action={
            <Button variant="primary" onClick={onUpdateNow}>
              Update now
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E4DF] dark:border-[#232730] bg-[#FAF9F6] dark:bg-[#101217] text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF]">
                  <th className="py-3 px-4 w-9" aria-label="Expand details" />
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Started</th>
                  <th className="py-3 px-4">Finished</th>
                  <th className="py-3 px-4 text-right">Fetched</th>
                  <th className="py-3 px-4 text-right">Stories</th>
                  <th className="py-3 px-4 text-right">Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF] dark:divide-[#232730] text-sm">
                {runs.map((run) => {
                  const hasDetail = !!run.errorMessage;
                  const isExpanded = expandedRunId === run.id;
                  return (
                    <React.Fragment key={run.id}>
                      <tr className="hover:bg-[#FAF9F6]/70 dark:hover:bg-[#1A1D24]/70 transition-colors">
                        <td className="py-3.5 px-4">
                          {hasDetail ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(run.id)}
                              aria-expanded={isExpanded}
                              aria-label={isExpanded ? 'Hide error details' : 'Show error details'}
                              className="p-1 rounded text-[#5E5C56] hover:text-[#141413] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <span className="inline-block w-4" />
                          )}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-medium text-[#141413] dark:text-[#F3F4F6]">
                          {run.type}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge kind={{ group: 'run', value: run.status }} />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          {formatDateTimeDDMMYYYY(run.startedAt)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#5E5C56] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          {run.finishedAt ? formatDateTimeDDMMYYYY(run.finishedAt) : 'In progress'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {run.articlesFetched}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {run.storiesCreated}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-medium tabular-nums ${
                            run.errorCount > 0
                              ? 'text-[#B91C1C] dark:text-[#F87171]'
                              : 'text-[#5E5C56] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {run.errorCount}
                        </td>
                      </tr>
                      {hasDetail && isExpanded && (
                        <tr className="bg-[#FAF9F6] dark:bg-[#0F1115]">
                          <td colSpan={8} className="px-6 py-4">
                            <div className="rounded-lg border border-[#FECACA] dark:border-[#991B1B]/60 bg-[#FEF2F2]/70 dark:bg-[#450A0A]/25 p-4">
                              <p className="text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                                Run error log ({run.id})
                              </p>
                              <pre className="mt-2 font-mono text-xs text-[#7F1D1D] dark:text-[#FECACA] whitespace-pre-wrap leading-relaxed">
                                {run.errorMessage}
                              </pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet List Cards */}
          <div className="lg:hidden space-y-3">
            {runs.map((run) => {
              const hasDetail = !!run.errorMessage;
              const isExpanded = expandedRunId === run.id;
              return (
                <div
                  key={run.id}
                  className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge kind={{ group: 'run', value: run.status }} />
                      <span className="text-xs font-medium capitalize text-[#5E5C56] dark:text-[#9CA3AF]">
                        {run.type}
                      </span>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Started</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#141413] dark:text-[#E5E7EB]">
                        {formatDateTimeDDMMYYYY(run.startedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Finished</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#141413] dark:text-[#E5E7EB]">
                        {run.finishedAt ? formatDateTimeDDMMYYYY(run.finishedAt) : 'In progress'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Fetched / Stories</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#141413] dark:text-[#E5E7EB]">
                        {run.articlesFetched} fetched · {run.storiesCreated} created
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Errors</dt>
                      <dd
                        className={`mt-0.5 font-mono font-medium tabular-nums ${
                          run.errorCount > 0
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#141413] dark:text-[#E5E7EB]'
                        }`}
                      >
                        {run.errorCount}
                      </dd>
                    </div>
                  </dl>

                  {hasDetail && (
                    <div className="pt-2 border-t border-[#E6E4DF] dark:border-[#232730]">
                      <button
                        type="button"
                        onClick={() => toggleExpand(run.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <span>{isExpanded ? 'Hide error message' : 'View error message'}</span>
                      </button>
                      {isExpanded && (
                        <pre className="mt-2 p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#450A0A]/30 border border-[#FECACA] dark:border-[#991B1B]/60 font-mono text-xs text-[#7F1D1D] dark:text-[#FECACA] whitespace-pre-wrap leading-relaxed">
                          {run.errorMessage}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
