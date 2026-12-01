import { ArrowRightLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  ANDROID_PIPELINE_STAGES,
  EDGE_CASE_SCENARIOS,
  PARITY_MAPPINGS,
} from '../data/parityData';
import { anonymiseFilename } from '../engine/anonymiser';
import { AnonymiserSettings } from '../types/plugin';

interface ParityViewProps {
  settings: AnonymiserSettings;
  timestampTick: number;
}

export function ParityView({ settings, timestampTick }: ParityViewProps) {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-slate-500">
          Architecture Translation · Equicord TypeScript to Aliucord Kotlin
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Parity Matrix & Android Hook Pipeline
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Equicord patches Discord Desktop&apos;s Webpack UploadHandler and DraftStore. On Android
          v126.21, Aliucord hooks FlexInput Attachment models and outgoing SendUtils payloads so the
          staged UI chip and multipart upload filename always stay in sync.
        </p>
      </div>

      <section
        aria-label="Discord Android v126.21 attachment pipeline"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Discord Android v126.21 Interception Flow
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Four-stage runtime lifecycle inside AnonymiseFileNames.kt.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {ANDROID_PIPELINE_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                {stage.step}
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                {stage.title}
              </h3>
              <div className="mt-1.5 truncate font-mono text-[11px] text-slate-500">
                {stage.target}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-label="Equicord to Aliucord parity mapping"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Feature & API Parity Mapping
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Every Equicord option mapped to its native Aliucord SettingsAPI and UI equivalent.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Capability</th>
                <th className="py-2.5 pr-4 font-medium">Equicord (TypeScript)</th>
                <th className="py-2.5 pr-4 font-medium">Aliucord (Kotlin)</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PARITY_MAPPINGS.map((row) => (
                <tr key={row.id} className="align-top hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                    {row.capability}
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-slate-600">
                    {row.equicordSource}
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-slate-900">
                    {row.aliucordTarget}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    {row.status === 'Full Parity' ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Full Parity</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700">
                        <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Android Adapted</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-slate-600">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-label="Live edge-case verification suite"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Edge-Case Verification Suite
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Evaluated dynamically using your active simulator settings ({settings.method} mode).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{EDGE_CASE_SCENARIOS.length} checks active</span>
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Case</th>
                <th className="py-2.5 pr-4 font-medium">Input Filename</th>
                <th className="py-2.5 pr-4 font-medium">Live Output</th>
                <th className="py-2.5 pr-4 font-medium">Verification</th>
                <th className="py-2.5 font-medium">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EDGE_CASE_SCENARIOS.map((scenario, idx) => {
                const res = anonymiseFilename(scenario.inputFilename, settings, {
                  enabledForUpload: true,
                  seedSalt: `${scenario.id}:${settings.randomisedLength}`,
                  timestampMs: timestampTick + idx,
                });
                const extOk =
                  !settings.anonymiseByDefault ||
                  res.extension === scenario.expectedExtension ||
                  (!settings.preserveCompoundExtensions &&
                    scenario.expectedExtension === '.tar.gz');
                const spoilerOk =
                  !settings.anonymiseByDefault ||
                  !scenario.spoilerPreserved ||
                  !settings.preserveSpoilerPrefix ||
                  res.hasSpoilerPrefix;
                const passed = extOk && spoilerOk;

                return (
                  <tr key={scenario.id} className="align-top hover:bg-slate-50/80">
                    <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {scenario.label}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-slate-600">
                      {scenario.inputFilename}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] font-medium text-slate-900">
                      {res.finalName}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          passed ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{passed ? 'Verified' : 'Check Config'}</span>
                      </span>
                    </td>
                    <td className="py-3 text-slate-600">{scenario.rationale}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
