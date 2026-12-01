import { Download } from 'lucide-react';
import { StudioView } from '../types/plugin';

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  downloadZipUrl: string;
  downloadZipFilename: string;
  onDownloadTriggered: () => void;
}

const NAV_ITEMS: { id: StudioView; label: string }[] = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'parity', label: 'Parity & Hooks' },
  { id: 'project', label: 'Gradle Project' },
];

export function TopBar({
  activeView,
  onSelectView,
  downloadZipUrl,
  downloadZipFilename,
  onDownloadTriggered,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('simulator');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        >
          AnonymiseFileNames
        </a>

        <nav
          aria-label="Studio sections"
          className="flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'text-indigo-600'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-indigo-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <a
            href={downloadZipUrl}
            download={downloadZipFilename}
            onClick={onDownloadTriggered}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Gradle ZIP</span>
          </a>
        </div>
      </div>
    </header>
  );
}
