import { Check, Copy, Download, FileCode2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEFAULT_METADATA } from '../engine/anonymiser';
import {
  buildDownloadFileUrl,
  buildDownloadZipUrl,
  generateAliucordProjectFiles,
} from '../engine/gradleGenerator';
import { AnonymiserSettings, PluginMetadata } from '../types/plugin';

interface ProjectExplorerViewProps {
  metadata: PluginMetadata;
  onChangeMetadata: (next: PluginMetadata) => void;
  settings: AnonymiserSettings;
  onDownloadTriggered: () => void;
}

export function ProjectExplorerView({
  metadata,
  onChangeMetadata,
  settings,
  onDownloadTriggered,
}: ProjectExplorerViewProps) {
  const files = useMemo(
    () => generateAliucordProjectFiles(metadata, settings),
    [metadata, settings]
  );

  const [selectedPath, setSelectedPath] = useState<string>('AnonymiseFileNames.kt');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile =
    files.find((f) => f.path === selectedPath || f.name === selectedPath) ?? files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked by permissions
    }
  };

  const downloadZipUrl = useMemo(
    () => buildDownloadZipUrl(metadata, settings),
    [metadata, settings]
  );

  const safeZipName = `${(metadata.pluginName || 'AnonymiseFileNames').replace(/[^A-Za-z0-9_-]/g, '')}-aliucord-gradle.zip`;

  const singleFileUrl = useMemo(
    () => buildDownloadFileUrl(activeFile.path, metadata, settings),
    [activeFile.path, metadata, settings]
  );

  const singleFileName = activeFile.name.split('/').pop() || 'file.txt';

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile.content]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Official Aliucord Gradle Template · Kotlin Android Library · {files.length} files
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Gradle Project & Kotlin Source
          </h1>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMetadata(DEFAULT_METADATA)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Metadata</span>
          </button>
          <a
            href={downloadZipUrl}
            download={safeZipName}
            onClick={onDownloadTriggered}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Full ZIP</span>
          </a>
        </div>
      </div>

      <section
        aria-label="Plugin build metadata customization"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Plugin Build Parameters
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Edits update package declarations, Gradle manifests, and default settings across the exported ZIP in real time.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="meta-package" className="block text-xs font-medium text-slate-700">
              Package Namespace
            </label>
            <input
              id="meta-package"
              type="text"
              value={metadata.packageName}
              onChange={(e) =>
                onChangeMetadata({ ...metadata, packageName: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="meta-author" className="block text-xs font-medium text-slate-700">
              Author Attribution
            </label>
            <input
              id="meta-author"
              type="text"
              value={metadata.authorName}
              onChange={(e) =>
                onChangeMetadata({ ...metadata, authorName: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="meta-version" className="block text-xs font-medium text-slate-700">
              Plugin Version
            </label>
            <input
              id="meta-version"
              type="text"
              value={metadata.version}
              onChange={(e) =>
                onChangeMetadata({ ...metadata, version: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="meta-discord" className="block text-xs font-medium text-slate-700">
              Discord Stub Version
            </label>
            <input
              id="meta-discord"
              type="text"
              value={metadata.discordTarget}
              onChange={(e) =>
                onChangeMetadata({ ...metadata, discordTarget: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section
        aria-label="Generated repository source viewer"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <aside className="border-b border-slate-200 bg-slate-50/70 p-4 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="px-2 pb-3 text-xs font-semibold text-slate-700">
              Repository Files
            </div>
            <ul className="space-y-1">
              {files.map((file) => {
                const isSelected = activeFile.path === file.path;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate font-mono text-xs">{file.path}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className="flex flex-col bg-slate-900 text-slate-100 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
              <div className="min-w-0">
                <div className="truncate font-mono text-xs font-medium text-white">
                  {activeFile.path}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {activeFile.summary}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  {copiedPath === activeFile.path ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedPath === activeFile.path ? 'Copied' : 'Copy'}</span>
                </button>
                <a
                  href={singleFileUrl}
                  download={singleFileName}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save File</span>
                </a>
              </div>
            </div>

            <div className="max-h-[580px] overflow-auto p-4 font-mono text-xs leading-relaxed">
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/50">
                      <td className="w-10 select-none pr-4 text-right text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
