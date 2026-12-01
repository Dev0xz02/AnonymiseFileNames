import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ParityView } from './components/ParityView';
import { ProjectExplorerView } from './components/ProjectExplorerView';
import { SimulatorView } from './components/SimulatorView';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_METADATA,
  DEFAULT_SETTINGS,
  PRESET_ATTACHMENTS,
} from './engine/anonymiser';
import { buildDownloadZipUrl } from './engine/gradleGenerator';
import {
  AnonymiserSettings,
  PluginMetadata,
  SimulatedAttachment,
  StudioView,
} from './types/plugin';

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>('simulator');
  const [settings, setSettings] = useState<AnonymiserSettings>(DEFAULT_SETTINGS);
  const [metadata, setMetadata] = useState<PluginMetadata>(DEFAULT_METADATA);
  const [attachments, setAttachments] =
    useState<SimulatedAttachment[]>(PRESET_ATTACHMENTS);
  const [selectedId, setSelectedId] = useState<string>(PRESET_ATTACHMENTS[0].id);
  const [timestampTick, setTimestampTick] = useState<number>(() => Date.now());
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const downloadZipUrl = useMemo(
    () => buildDownloadZipUrl(metadata, settings),
    [metadata, settings]
  );

  const downloadZipFilename = `${(metadata.pluginName || 'AnonymiseFileNames').replace(/[^A-Za-z0-9_-]/g, '')}-aliucord-gradle.zip`;

  const handleRegenerateRandom = () => {
    setTimestampTick(Date.now());
    setAttachments((prev) =>
      prev.map((item) => ({
        ...item,
        nonce: Math.floor(Math.random() * 1_000_000),
      }))
    );
  };

  const handleDownloadTriggered = () => {
    setExportNotice(`Starting download for ${downloadZipFilename}`);
    window.setTimeout(() => setExportNotice(null), 4000);
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        downloadZipUrl={downloadZipUrl}
        downloadZipFilename={downloadZipFilename}
        onDownloadTriggered={handleDownloadTriggered}
      />

      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-emerald-200 bg-emerald-50 px-6 py-2.5 text-xs font-medium text-emerald-800"
        >
          <div className="mx-auto flex max-w-[1360px] items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {exportNotice} — extract and run ./gradlew :AnonymiseFileNames:make or deployWithAdb.
            </span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1360px] px-6 py-8">
        {activeView === 'simulator' && (
          <SimulatorView
            settings={settings}
            onChangeSettings={setSettings}
            attachments={attachments}
            onChangeAttachments={setAttachments}
            selectedId={selectedId}
            onSelectId={setSelectedId}
            timestampTick={timestampTick}
            onRegenerateRandom={handleRegenerateRandom}
          />
        )}

        {activeView === 'parity' && (
          <ParityView settings={settings} timestampTick={timestampTick} />
        )}

        {activeView === 'project' && (
          <ProjectExplorerView
            metadata={metadata}
            onChangeMetadata={setMetadata}
            settings={settings}
            onDownloadTriggered={handleDownloadTriggered}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-slate-500">
          <span>
            AnonymiseFileNames Aliucord Backport · Original Equicord plugin by fawn
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('simulator')}
              className="hover:text-slate-900"
            >
              Simulator
            </button>
            <button
              type="button"
              onClick={() => setActiveView('parity')}
              className="hover:text-slate-900"
            >
              Parity & Hooks
            </button>
            <button
              type="button"
              onClick={() => setActiveView('project')}
              className="hover:text-slate-900"
            >
              Gradle Project
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
