import React, { useMemo, useState } from 'react';
import { ExternalLink, Pencil, Plus, Rss, Trash2 } from 'lucide-react';
import { Source, SourceHealth, SourceType } from '../types';
import { formatDateTimeDDMMYYYY } from '../utils/date';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  InputField,
  ListSkeleton,
  ModalDialog,
  SelectField,
  StatusBadge,
  ToggleSwitch,
} from '../components/ui';

const SOURCE_TYPES: SourceType[] = [
  'RSS',
  'Atom',
  'official',
  'specialist',
  'local',
  'scraped page',
];

interface SourcesScreenProps {
  sources: Source[];
  previewLoading: boolean;
  previewError: boolean;
  onRetryError: () => void;
  onToggleActive: (id: string, active: boolean) => void;
  onSaveSource: (
    payload: Omit<Source, 'id' | 'health' | 'lastRetrievedAt' | 'failureCount'>,
    editingId?: string
  ) => void;
  onDeleteSource: (id: string) => void;
}

interface SourceFormState {
  name: string;
  url: string;
  type: SourceType;
  country: string;
  language: string;
  active: boolean;
}

const EMPTY_SOURCE_FORM: SourceFormState = {
  name: '',
  url: '',
  type: 'RSS',
  country: 'UK',
  language: 'en',
  active: true,
};

export const SourcesScreen: React.FC<SourcesScreenProps> = ({
  sources,
  previewLoading,
  previewError,
  onRetryError,
  onToggleActive,
  onSaveSource,
  onDeleteSource,
}) => {
  const [healthFilter, setHealthFilter] = useState<'all' | SourceHealth>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<Source | null>(null);
  const [form, setForm] = useState<SourceFormState>(EMPTY_SOURCE_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof SourceFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<Source | null>(null);

  const filteredSources = useMemo(() => {
    if (healthFilter === 'all') return sources;
    return sources.filter((s) => s.health === healthFilter);
  }, [sources, healthFilter]);

  const healthCounts = useMemo(() => {
    return {
      healthy: sources.filter((s) => s.health === 'healthy').length,
      degraded: sources.filter((s) => s.health === 'degraded').length,
      offline: sources.filter((s) => s.health === 'offline').length,
      untested: sources.filter((s) => s.health === 'untested').length,
    };
  }, [sources]);

  const openAdd = () => {
    setEditingSource(null);
    setForm(EMPTY_SOURCE_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (source: Source) => {
    setEditingSource(source);
    setForm({
      name: source.name,
      url: source.url,
      type: source.type,
      country: source.country,
      language: source.language,
      active: source.active,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof SourceFormState, string>> = {};

    if (!form.name.trim()) nextErrors.name = 'Source name is required.';
    if (!form.url.trim()) {
      nextErrors.url = 'Feed or page URL is required.';
    } else if (!/^https?:\/\/.+/i.test(form.url.trim())) {
      nextErrors.url = 'URL must begin with http:// or https://';
    }
    if (!form.country.trim()) nextErrors.country = 'Country code is required.';
    if (!form.language.trim()) nextErrors.language = 'Language code is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSaveSource(
      {
        name: form.name.trim(),
        url: form.url.trim(),
        type: form.type,
        country: form.country.trim().toUpperCase(),
        language: form.language.trim().toLowerCase(),
        active: form.active,
      },
      editingSource?.id
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">
            Sources
          </h1>
          <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
            Monitor feed availability, retrieval timestamps, failure counts, and outlet metadata.
          </p>
        </div>

        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
          Add source
        </Button>
      </header>

      {/* Health Filter Bar */}
      {sources.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter sources by health status"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {(
            [
              { id: 'all', label: `All (${sources.length})` },
              { id: 'healthy', label: `Healthy (${healthCounts.healthy})` },
              { id: 'degraded', label: `Degraded (${healthCounts.degraded})` },
              { id: 'offline', label: `Offline (${healthCounts.offline})` },
              { id: 'untested', label: `Untested (${healthCounts.untested})` },
            ] as const
          ).map((tab) => {
            const active = healthFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setHealthFilter(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-white dark:bg-[#F3F4F6] dark:text-[#0C0D10]'
                    : 'bg-white dark:bg-[#14161B] text-[#5E5C56] dark:text-[#9CA3AF] border border-[#E6E4DF] dark:border-[#232730] hover:text-[#141413] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {previewError ? (
        <ErrorState
          title="Could not load sources"
          message="Source health records could not be retrieved."
          onRetry={onRetryError}
        />
      ) : previewLoading ? (
        <ListSkeleton rows={4} />
      ) : sources.length === 0 ? (
        <EmptyState
          icon={<Rss className="w-5 h-5" />}
          title="No news sources configured"
          description="Add RSS feeds, Atom feeds, official pressrooms, or scraped pages to begin collecting coverage."
          action={
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
              Add source
            </Button>
          }
        />
      ) : filteredSources.length === 0 ? (
        <EmptyState
          icon={<Rss className="w-5 h-5" />}
          title="No sources in this health state"
          description="No configured sources currently match the selected health filter."
          action={
            <Button variant="outline" onClick={() => setHealthFilter('all')}>
              Show all sources
            </Button>
          }
        />
      ) : (
        <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl divide-y divide-[#E6E4DF] dark:divide-[#232730]">
          {filteredSources.map((source) => (
            <div key={source.id} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">
                      {source.name}
                    </h2>
                    <StatusBadge kind={{ group: 'health', value: source.health }} />
                  </div>

                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-[#5E5C56] hover:text-[#1D4ED8] dark:text-[#9CA3AF] dark:hover:text-[#60A5FA] break-all"
                  >
                    <span>{source.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-2 mr-1">
                    <span className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
                      {source.active ? 'Enabled' : 'Disabled'}
                    </span>
                    <ToggleSwitch
                      checked={source.active}
                      onChange={(next) => onToggleActive(source.id, next)}
                      label={`Toggle ${source.name}`}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Pencil className="w-3.5 h-3.5" />}
                    onClick={() => openEdit(source)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />}
                    onClick={() => setDeleteTarget(source)}
                    aria-label={`Delete ${source.name}`}
                  />
                </div>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E6E4DF]/70 dark:border-[#232730]/70 text-xs">
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Type</dt>
                  <dd className="mt-0.5 font-medium text-[#141413] dark:text-[#E5E7EB]">
                    {source.type}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Country / Language</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#141413] dark:text-[#E5E7EB]">
                    {source.country} · {source.language}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Last retrieval</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#141413] dark:text-[#E5E7EB] tabular-nums">
                    {formatDateTimeDDMMYYYY(source.lastRetrievedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Failure count</dt>
                  <dd
                    className={`mt-0.5 font-mono font-semibold tabular-nums ${
                      source.failureCount > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#141413] dark:text-[#E5E7EB]'
                    }`}
                  >
                    {source.failureCount}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Source Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSource ? 'Edit source' : 'Add source'}
        description="Configure feed URL, ingestion type, and regional metadata."
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <InputField
            label="Source name"
            htmlFor="source-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            placeholder="e.g. Reuters Energy & Commodities"
          />

          <InputField
            label="URL"
            htmlFor="source-url"
            type="url"
            required
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            error={errors.url}
            placeholder="https://example.com/rss"
          />

          <SelectField
            label="Source type"
            htmlFor="source-type"
            required
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as SourceType })}
          >
            {SOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </SelectField>

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="Country"
              htmlFor="source-country"
              required
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              error={errors.country}
              placeholder="UK"
            />
            <InputField
              label="Language"
              htmlFor="source-language"
              required
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              error={errors.language}
              placeholder="en"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm font-medium text-[#141413] dark:text-[#E5E7EB]">
              Include source in runs
            </span>
            <ToggleSwitch
              checked={form.active}
              onChange={(active) => setForm({ ...form, active })}
              label="Enable source"
            />
          </div>

          <div className="pt-4 border-t border-[#E6E4DF] dark:border-[#232730] flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingSource ? 'Save source' : 'Add source'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteSource(deleteTarget.id);
        }}
        title="Remove source"
        message={`Remove "${deleteTarget?.name}" from VeriFeed? Existing stories originally fetched from this outlet remain in your archive.`}
        confirmLabel="Remove source"
      />
    </div>
  );
};
