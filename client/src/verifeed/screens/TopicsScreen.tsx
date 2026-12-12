import React, { useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { Topic } from '../types';
import { formatDateDDMMYYYY } from '../utils/date';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  InputField,
  ListSkeleton,
  ModalDialog,
  StatusBadge,
  TextareaField,
  ToggleSwitch,
} from '../components/ui';

interface TopicsScreenProps {
  topics: Topic[];
  previewLoading: boolean;
  previewError: boolean;
  onRetryError: () => void;
  onToggleActive: (id: string, active: boolean) => void;
  onSaveTopic: (topic: Omit<Topic, 'id' | 'storiesMatchedCount' | 'lastMatchedAt'>, editingId?: string) => void;
  onDeleteTopic: (id: string) => void;
}

interface TopicFormState {
  name: string;
  description: string;
  keywords: string;
  exclusions: string;
  languages: string;
  regions: string;
  priority: string;
  storiesPerRun: string;
  active: boolean;
}

const EMPTY_FORM: TopicFormState = {
  name: '',
  description: '',
  keywords: '',
  exclusions: '',
  languages: 'en',
  regions: 'EU, US',
  priority: '80',
  storiesPerRun: '1',
  active: true,
};

function splitCsv(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const TopicsScreen: React.FC<TopicsScreenProps> = ({
  topics,
  previewLoading,
  previewError,
  onRetryError,
  onToggleActive,
  onSaveTopic,
  onDeleteTopic,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [form, setForm] = useState<TopicFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof TopicFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<Topic | null>(null);

  const openAdd = () => {
    setEditingTopic(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (topic: Topic) => {
    setEditingTopic(topic);
    setForm({
      name: topic.name,
      description: topic.description,
      keywords: topic.keywords.join(', '),
      exclusions: topic.exclusions.join(', '),
      languages: topic.languages.join(', '),
      regions: topic.regions.join(', '),
      priority: String(topic.priority),
      storiesPerRun: String(topic.storiesPerRun),
      active: topic.active,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof TopicFormState, string>> = {};

    if (!form.name.trim()) nextErrors.name = 'Topic name is required.';
    if (!form.description.trim()) nextErrors.description = 'Provide a short description.';
    if (splitCsv(form.keywords).length === 0)
      nextErrors.keywords = 'Add at least one keyword (comma-separated).';
    if (splitCsv(form.languages).length === 0)
      nextErrors.languages = 'Specify at least one language code (e.g. en).';
    if (splitCsv(form.regions).length === 0)
      nextErrors.regions = 'Specify at least one target region.';

    const priorityNum = Number(form.priority);
    if (Number.isNaN(priorityNum) || priorityNum < 0 || priorityNum > 100) {
      nextErrors.priority = 'Priority must be a number between 0 and 100.';
    }

    const storiesNum = Number(form.storiesPerRun);
    if (Number.isNaN(storiesNum) || storiesNum < 1 || storiesNum > 10) {
      nextErrors.storiesPerRun = 'Stories per run must be between 1 and 10.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSaveTopic(
      {
        name: form.name.trim(),
        description: form.description.trim(),
        keywords: splitCsv(form.keywords),
        exclusions: splitCsv(form.exclusions),
        languages: splitCsv(form.languages),
        regions: splitCsv(form.regions),
        priority: Math.round(priorityNum),
        storiesPerRun: Math.round(storiesNum),
        active: form.active,
      },
      editingTopic?.id
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">
            Topics
          </h1>
          <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
            Define beat priorities, matching keywords, exclusions, and stories selected per run.
          </p>
        </div>

        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
          Add topic
        </Button>
      </header>

      {previewError ? (
        <ErrorState
          title="Could not load topics"
          message="Topic configuration failed to sync. Retry loading your topic rules."
          onRetry={onRetryError}
        />
      ) : previewLoading ? (
        <ListSkeleton rows={3} />
      ) : topics.length === 0 ? (
        <EmptyState
          icon={<Tags className="w-5 h-5" />}
          title="No topics configured"
          description="Add your first topic so VeriFeed knows which beats, keywords, and regions to verify during each run."
          action={
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
              Add topic
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F3F4F6]">
                      {topic.name}
                    </h2>
                    <StatusBadge kind={{ group: 'active', value: topic.active }} />
                  </div>
                  <p className="text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed max-w-3xl">
                    {topic.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-2 mr-1">
                    <span className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">
                      {topic.active ? 'Active' : 'Paused'}
                    </span>
                    <ToggleSwitch
                      checked={topic.active}
                      onChange={(next) => onToggleActive(topic.id, next)}
                      label={`Toggle ${topic.name}`}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Pencil className="w-3.5 h-3.5" />}
                    onClick={() => openEdit(topic)}
                    aria-label={`Edit ${topic.name}`}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />}
                    onClick={() => setDeleteTarget(topic)}
                    aria-label={`Delete ${topic.name}`}
                  />
                </div>
              </div>

              <dl className="mt-5 pt-4 border-t border-[#E6E4DF] dark:border-[#232730] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Keywords</dt>
                  <dd className="mt-1 font-medium text-[#141413] dark:text-[#E5E7EB]">
                    {topic.keywords.join(', ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Regions</dt>
                  <dd className="mt-1 font-medium text-[#141413] dark:text-[#E5E7EB]">
                    {topic.regions.join(', ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Priority / Stories per run</dt>
                  <dd className="mt-1 font-mono font-medium text-[#141413] dark:text-[#E5E7EB] tabular-nums">
                    {topic.priority} / 100 · {topic.storiesPerRun}{' '}
                    {topic.storiesPerRun === 1 ? 'story' : 'stories'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5E5C56] dark:text-[#9CA3AF]">Last matched</dt>
                  <dd className="mt-1 font-mono font-medium text-[#141413] dark:text-[#E5E7EB] tabular-nums">
                    {formatDateDDMMYYYY(topic.lastMatchedAt)}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Topic Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTopic ? 'Edit topic' : 'Add topic'}
        description="Configure matching rules and selection priority for daily runs."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <InputField
            label="Topic name"
            htmlFor="topic-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            placeholder="e.g. European Grid & Energy Policy"
          />

          <TextareaField
            label="Description"
            htmlFor="topic-desc"
            required
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={errors.description}
            placeholder="Brief editorial scope for this topic..."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Keywords"
              htmlFor="topic-keywords"
              required
              value={form.keywords}
              onChange={(e) => setForm({ ...form, keywords: e.target.value })}
              error={errors.keywords}
              hint="Comma-separated"
              placeholder="interconnector, grid capacity"
            />
            <InputField
              label="Exclusions"
              htmlFor="topic-exclusions"
              value={form.exclusions}
              onChange={(e) => setForm({ ...form, exclusions: e.target.value })}
              error={errors.exclusions}
              hint="Comma-separated terms to skip"
              placeholder="sponsored, stock pick"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Languages"
              htmlFor="topic-languages"
              required
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
              error={errors.languages}
              placeholder="en"
            />
            <InputField
              label="Regions"
              htmlFor="topic-regions"
              required
              value={form.regions}
              onChange={(e) => setForm({ ...form, regions: e.target.value })}
              error={errors.regions}
              placeholder="EU, UK, Nordics"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Priority (0–100)"
              htmlFor="topic-priority"
              type="number"
              min={0}
              max={100}
              required
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              error={errors.priority}
            />
            <InputField
              label="Stories per run"
              htmlFor="topic-stories-per-run"
              type="number"
              min={1}
              max={10}
              required
              value={form.storiesPerRun}
              onChange={(e) => setForm({ ...form, storiesPerRun: e.target.value })}
              error={errors.storiesPerRun}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm font-medium text-[#141413] dark:text-[#E5E7EB]">
              Topic active on scheduled runs
            </span>
            <ToggleSwitch
              checked={form.active}
              onChange={(active) => setForm({ ...form, active })}
              label="Topic active"
            />
          </div>

          <div className="pt-4 border-t border-[#E6E4DF] dark:border-[#232730] flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingTopic ? 'Save changes' : 'Create topic'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Confirm Delete Topic Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteTopic(deleteTarget.id);
        }}
        title="Delete topic"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Existing archived stories under this topic will remain readable.`}
        confirmLabel="Delete topic"
      />
    </div>
  );
};
