import React, { useMemo, useRef, useState } from 'react';
import {
  EyeOff,
  FileText,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  anonymiseFilename,
  DEFAULT_SETTINGS,
  formatBytes,
  PRESET_ATTACHMENTS,
} from '../engine/anonymiser';
import {
  AnonymiseMethod,
  AnonymiserSettings,
  SimulatedAttachment,
} from '../types/plugin';

interface SimulatorViewProps {
  settings: AnonymiserSettings;
  onChangeSettings: (next: AnonymiserSettings) => void;
  attachments: SimulatedAttachment[];
  onChangeAttachments: (next: SimulatedAttachment[]) => void;
  selectedId: string;
  onSelectId: (id: string) => void;
  timestampTick: number;
  onRegenerateRandom: () => void;
}

const METHOD_OPTIONS: { id: AnonymiseMethod; label: string; hint: string }[] = [
  { id: 'random', label: 'Random', hint: 'Cryptographic alphanumeric stem' },
  { id: 'consistent', label: 'Consistent', hint: 'Uniform static filename' },
  { id: 'timestamp', label: 'Timestamp', hint: 'Epoch millisecond value' },
];

export function SimulatorView({
  settings,
  onChangeSettings,
  attachments,
  onChangeAttachments,
  selectedId,
  onSelectId,
  timestampTick,
  onRegenerateRandom,
}: SimulatorViewProps) {
  const [customFilename, setCustomFilename] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const computedRows = useMemo(() => {
    return attachments.map((item) => {
      const result = anonymiseFilename(item.originalName, settings, {
        enabledForUpload: item.enabledForUpload,
        seedSalt: `${item.id}:${item.nonce}:${item.originalName}:${settings.randomisedLength}`,
        timestampMs: timestampTick + item.nonce,
      });
      return { item, result };
    });
  }, [attachments, settings, timestampTick]);

  const activeRow =
    computedRows.find((r) => r.item.id === selectedId) ?? computedRows[0] ?? null;

  const addLocalFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: SimulatedAttachment[] = Array.from(files).map((file, index) => ({
      id: `local-${Date.now()}-${index}`,
      originalName: file.name,
      sizeBytes: file.size || 1024,
      mimeType: file.type || 'application/octet-stream',
      enabledForUpload: true,
      nonce: Math.floor(Math.random() * 10000),
    }));
    const next = [...added, ...attachments];
    onChangeAttachments(next);
    onSelectId(added[0].id);
  };

  const handleAddCustomFilename = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customFilename.trim();
    if (!trimmed) return;
    const item: SimulatedAttachment = {
      id: `custom-${Date.now()}`,
      originalName: trimmed,
      sizeBytes: 32768,
      mimeType: 'application/octet-stream',
      enabledForUpload: true,
      nonce: Math.floor(Math.random() * 10000),
    };
    onChangeAttachments([item, ...attachments]);
    onSelectId(item.id);
    setCustomFilename('');
  };

  const handleToggleItem = (id: string) => {
    onChangeAttachments(
      attachments.map((item) =>
        item.id === id ? { ...item, enabledForUpload: !item.enabledForUpload } : item
      )
    );
  };

  const handleDeleteItem = (id: string) => {
    const remaining = attachments.filter((item) => item.id !== id);
    onChangeAttachments(remaining);
    if (selectedId === id && remaining.length > 0) {
      onSelectId(remaining[0].id);
    }
  };

  const handleRestorePresets = () => {
    onChangeAttachments(PRESET_ATTACHMENTS);
    onSelectId(PRESET_ATTACHMENTS[0].id);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Equicord src/plugins/anonymiseFileNames · Aliucord Kotlin Target v126.21
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Filename Anonymisation Simulator
          </h1>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRegenerateRandom}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Regenerate Random</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSettings(DEFAULT_SETTINGS)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Settings</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Aliucord PluginSettings configuration"
          className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Plugin Settings</h2>
            <p className="mt-1 text-xs text-slate-500">
              Mirrors Aliucord SettingsAPI keys and PluginSettings UI controls.
            </p>
          </div>

          <div className="mt-5 space-y-5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-slate-900">
                  Anonymise by default
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Rewrite attachment filenames automatically on upload.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.anonymiseByDefault}
                onChange={(e) =>
                  onChangeSettings({ ...settings, anonymiseByDefault: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
            </label>

            <div className="border-t border-slate-100 pt-5">
              <span className="block text-sm font-medium text-slate-900">
                Renaming method
              </span>
              <div
                role="radiogroup"
                aria-label="Renaming method"
                className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
              >
                {METHOD_OPTIONS.map((option) => {
                  const active = settings.method === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeSettings({ ...settings, method: option.id })}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {METHOD_OPTIONS.find((m) => m.id === settings.method)?.hint}
              </p>
            </div>

            {settings.method === 'random' && (
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="randomised-length"
                    className="text-sm font-medium text-slate-900"
                  >
                    Randomised length
                  </label>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {settings.randomisedLength} chars
                  </span>
                </div>
                <input
                  id="randomised-length"
                  type="range"
                  min={1}
                  max={32}
                  value={settings.randomisedLength}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      randomisedLength: Number(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-indigo-600"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>1</span>
                  <span>7 (default)</span>
                  <span>32</span>
                </div>
              </div>
            )}

            {settings.method === 'consistent' && (
              <div className="border-t border-slate-100 pt-5">
                <label
                  htmlFor="consistent-name"
                  className="block text-sm font-medium text-slate-900"
                >
                  Consistent filename stem
                </label>
                <input
                  id="consistent-name"
                  type="text"
                  value={settings.consistentName}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, consistentName: e.target.value })
                  }
                  placeholder="image"
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Illegal path characters are stripped automatically. Empty falls back to &ldquo;image&rdquo;.
                </p>
              </div>
            )}

            {settings.method === 'timestamp' && (
              <div className="border-t border-slate-100 pt-5">
                <span className="block text-sm font-medium text-slate-900">
                  Timestamp format
                </span>
                <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                  System.currentTimeMillis() · e.g. {timestampTick}
                </p>
              </div>
            )}

            <div className="space-y-4 border-t border-slate-100 pt-5">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <div>
                  <span className="block text-sm font-medium text-slate-900">
                    Preserve SPOILER_ prefix
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Keeps Discord spoiler blurring intact on upload.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.preserveSpoilerPrefix}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      preserveSpoilerPrefix: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4">
                <div>
                  <span className="block text-sm font-medium text-slate-900">
                    Preserve compound extensions
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Keeps multi-part suffixes like .tar.gz and .user.js.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.preserveCompoundExtensions}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      preserveCompoundExtensions: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
              </label>
            </div>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-8">
          <section
            aria-label="Test file input and Android attachment staging"
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Attachment Staging Bench
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Drop local files (processed entirely in-memory) or enter any test filename.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestorePresets}
                className="text-xs font-medium text-indigo-600 hover:underline whitespace-nowrap shrink-0"
              >
                Restore sample presets
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addLocalFiles(e.dataTransfer.files);
                }}
                className={`flex items-center justify-between gap-3 rounded-lg border border-dashed px-4 py-3 transition-colors ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/60'
                    : 'border-slate-300 bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Upload className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <span className="truncate text-xs text-slate-600">
                    Drop files here to inspect names
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => addLocalFiles(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Browse
                </button>
              </div>

              <form onSubmit={handleAddCustomFilename} className="flex gap-2">
                <input
                  type="text"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="e.g. SPOILER_secret_archive.tar.gz"
                  aria-label="Custom test filename"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {computedRows.length > 0 && (
              <div className="mt-5 rounded-lg bg-slate-900 p-4 text-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Aliucord FlexInput Staging Bar Preview</span>
                  <span className="font-mono tabular-nums">
                    {computedRows.length} staged
                  </span>
                </div>
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {computedRows.map(({ item, result }) => {
                    const isSelected = activeRow?.item.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectId(item.id)}
                        className={`flex w-48 shrink-0 flex-col rounded-lg border p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-indigo-400 bg-slate-800'
                            : 'border-slate-700 bg-slate-800/60 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-slate-300">
                          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {result.hasSpoilerPrefix && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                              <EyeOff className="h-3 w-3" aria-hidden="true" />
                              Spoiler
                            </span>
                          )}
                        </div>
                        <span className="mt-2 truncate font-mono text-xs font-medium text-white">
                          {result.finalName}
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                          {formatBytes(item.sizeBytes)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {computedRows.length === 0 ? (
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
                <p className="text-sm font-medium text-slate-900">
                  No test attachments queued
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Drop local files or restore the built-in sample suite to verify output.
                </p>
                <button
                  type="button"
                  onClick={handleRestorePresets}
                  className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Restore Sample Attachments
                </button>
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3 font-medium">Active</th>
                      <th className="py-2.5 pr-3 font-medium">Original Filename</th>
                      <th className="py-2.5 pr-3 font-medium">Outgoing Upload Name</th>
                      <th className="py-2.5 pr-3 text-right font-medium">Size</th>
                      <th className="py-2.5 text-right font-medium">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {computedRows.map(({ item, result }) => {
                      const isSelected = activeRow?.item.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => onSelectId(item.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-indigo-50/50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td
                            className="py-2.5 pr-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Toggle anonymisation for ${item.originalName}`}
                              checked={item.enabledForUpload}
                              onChange={() => handleToggleItem(item.id)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                            />
                          </td>
                          <td className="max-w-[210px] truncate py-2.5 pr-3 font-mono text-slate-600">
                            {item.originalName}
                          </td>
                          <td className="max-w-[230px] truncate py-2.5 pr-3 font-mono font-medium text-slate-900">
                            {result.finalName}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                            {formatBytes(item.sizeBytes)}
                          </td>
                          <td
                            className="py-2.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={`Remove ${item.originalName}`}
                              onClick={() => handleDeleteItem(item.id)}
                              className="inline-flex rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {activeRow && (
            <section
              aria-label="Kotlin FilenameAnonymiser execution trace"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Kotlin Pipeline Trace
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Step-by-step execution inside FilenameAnonymiser.anonymise() for the selected attachment.
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-600">
                  {activeRow.result.wasAnonymised ? 'Status: Rewritten' : 'Status: Bypassed'}
                </span>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                {activeRow.result.steps.map((step) => (
                  <div
                    key={step.stage}
                    className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-12 sm:items-baseline"
                  >
                    <div className="text-xs font-semibold text-slate-900 sm:col-span-4">
                      {step.stage}
                    </div>
                    <div className="sm:col-span-8">
                      <div className="font-mono text-xs text-indigo-700 break-all">
                        {step.output}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{step.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
