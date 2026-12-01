import {
  AnonymiseMethod,
  AnonymiseResult,
  AnonymiserSettings,
  PluginMetadata,
  SimulatedAttachment,
  TraceStep,
} from '../types/plugin';

export const DEFAULT_SETTINGS: AnonymiserSettings = {
  anonymiseByDefault: true,
  method: 'random',
  randomisedLength: 7,
  consistentName: 'image',
  preserveSpoilerPrefix: true,
  preserveCompoundExtensions: true,
};

export const DEFAULT_METADATA: PluginMetadata = {
  pluginName: 'AnonymiseFileNames',
  packageName: 'com.aliucord.plugins.anonymisefilenames',
  authorName: 'fawn (Equicord) · Aliucord Backport',
  authorId: '0',
  version: '1.0.0',
  description:
    'Anonymises uploaded attachment filenames (random, consistent, or timestamp) while preserving extensions and SPOILER_ prefixes.',
  discordTarget: '126021',
};

export const PRESET_ATTACHMENTS: SimulatedAttachment[] = [
  {
    id: 'preset-1',
    originalName: 'IMG_20261201_114209_passport_scan.jpg',
    sizeBytes: 2480320,
    mimeType: 'image/jpeg',
    enabledForUpload: true,
    nonce: 101,
  },
  {
    id: 'preset-2',
    originalName: 'SPOILER_confidential_roadmap_v3.png',
    sizeBytes: 1124096,
    mimeType: 'image/png',
    enabledForUpload: true,
    nonce: 202,
  },
  {
    id: 'preset-3',
    originalName: 'backup_home_server.tar.gz',
    sizeBytes: 8421376,
    mimeType: 'application/gzip',
    enabledForUpload: true,
    nonce: 303,
  },
  {
    id: 'preset-4',
    originalName: 'Q4_Payroll_Export_Jane_Doe.xlsx',
    sizeBytes: 418900,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    enabledForUpload: true,
    nonce: 404,
  },
  {
    id: 'preset-5',
    originalName: 'voice_memo_meeting_notes.ogg',
    sizeBytes: 634880,
    mimeType: 'audio/ogg',
    enabledForUpload: true,
    nonce: 505,
  },
];

const COMPOUND_EXTENSIONS = [
  '.tar.gz',
  '.tar.bz2',
  '.tar.xz',
  '.tar.zst',
  '.tar.lz',
  '.user.js',
  '.d.ts',
  '.spec.ts',
  '.test.ts',
];

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function deterministicRandomString(length: number, seedInput: string): string {
  const safeLen = Math.max(1, Math.min(64, Math.floor(length) || 7));
  let hash = 2166136261;
  for (let i = 0; i < seedInput.length; i += 1) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = '';
  let state = hash >>> 0;
  for (let i = 0; i < safeLen; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const idx = state % ALPHANUMERIC.length;
    out += ALPHANUMERIC.charAt(idx);
  }
  return out;
}

export function extractSpoilerPrefix(
  filename: string,
  preserveSpoilerPrefix: boolean
): { spoilerPrefix: string; remainder: string } {
  if (preserveSpoilerPrefix && filename.startsWith('SPOILER_')) {
    return {
      spoilerPrefix: 'SPOILER_',
      remainder: filename.slice('SPOILER_'.length),
    };
  }
  return {
    spoilerPrefix: '',
    remainder: filename,
  };
}

export function splitExtension(
  nameWithoutSpoiler: string,
  preserveCompoundExtensions: boolean
): { stem: string; extension: string } {
  const lower = nameWithoutSpoiler.toLowerCase();

  if (preserveCompoundExtensions) {
    for (const compound of COMPOUND_EXTENSIONS) {
      if (lower.endsWith(compound) && nameWithoutSpoiler.length > compound.length) {
        const cutIndex = nameWithoutSpoiler.length - compound.length;
        return {
          stem: nameWithoutSpoiler.slice(0, cutIndex),
          extension: nameWithoutSpoiler.slice(cutIndex),
        };
      }
    }
  }

  const lastDot = nameWithoutSpoiler.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === nameWithoutSpoiler.length - 1) {
    return {
      stem: nameWithoutSpoiler,
      extension: '',
    };
  }

  return {
    stem: nameWithoutSpoiler.slice(0, lastDot),
    extension: nameWithoutSpoiler.slice(lastDot),
  };
}

export function sanitiseConsistentName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[/\\:*?"<>|\0]/g, '')
    .replace(/\s+/g, '_');
  return cleaned.length > 0 ? cleaned : 'image';
}

export function generateReplacementStem(
  method: AnonymiseMethod,
  settings: AnonymiserSettings,
  seedSalt: string,
  timestampMs: number
): string {
  switch (method) {
    case 'random':
      return deterministicRandomString(settings.randomisedLength, seedSalt);
    case 'consistent':
      return sanitiseConsistentName(settings.consistentName);
    case 'timestamp':
      return String(timestampMs);
  }
}

export function anonymiseFilename(
  originalName: string,
  settings: AnonymiserSettings,
  options?: {
    enabledForUpload?: boolean;
    seedSalt?: string;
    timestampMs?: number;
  }
): AnonymiseResult {
  const cleanOriginal = originalName.trim() || 'file';
  const shouldAnonymise =
    options?.enabledForUpload !== undefined
      ? options.enabledForUpload && settings.anonymiseByDefault
      : settings.anonymiseByDefault;

  const { spoilerPrefix, remainder } = extractSpoilerPrefix(
    cleanOriginal,
    settings.preserveSpoilerPrefix
  );
  const { stem, extension } = splitExtension(remainder, settings.preserveCompoundExtensions);

  if (!shouldAnonymise) {
    return {
      finalName: cleanOriginal,
      hasSpoilerPrefix: spoilerPrefix.length > 0,
      baseName: stem,
      extension,
      wasAnonymised: false,
      steps: [
        {
          stage: '1. Guard Check',
          input: cleanOriginal,
          output: cleanOriginal,
          note: settings.anonymiseByDefault
            ? 'Bypassed for this attachment instance.'
            : 'Skipped because anonymiseByDefault is disabled.',
        },
      ],
    };
  }

  const timestampMs = options?.timestampMs ?? 1796154754120;
  const seedSalt = options?.seedSalt ?? `${cleanOriginal}:${settings.randomisedLength}`;
  const replacementStem = generateReplacementStem(settings.method, settings, seedSalt, timestampMs);
  const finalName = `${spoilerPrefix}${replacementStem}${extension}`;

  const steps: TraceStep[] = [
    {
      stage: '1. Spoiler Prefix Check',
      input: cleanOriginal,
      output: spoilerPrefix ? `Prefix: "${spoilerPrefix}" · Remainder: "${remainder}"` : `No prefix · "${remainder}"`,
      note: settings.preserveSpoilerPrefix
        ? 'Preserves Discord SPOILER_ flag so attachment remains blurred.'
        : 'Spoiler preservation disabled; full string passed to extension parser.',
    },
    {
      stage: '2. Extension Isolation',
      input: remainder,
      output: extension ? `Stem: "${stem}" · Ext: "${extension}"` : `Stem: "${stem}" · No extension`,
      note: settings.preserveCompoundExtensions
        ? 'Checks compound suffixes (.tar.gz, .user.js, etc.) before single dot.'
        : 'Splits strictly on final dot character.',
    },
    {
      stage: `3. Stem Rewrite (${settings.method})`,
      input: stem,
      output: replacementStem,
      note:
        settings.method === 'random'
          ? `Generates ${settings.randomisedLength}-character alphanumeric ID via SecureRandom.`
          : settings.method === 'consistent'
            ? `Substitutes sanitised consistent label "${replacementStem}".`
            : 'Uses current epoch millisecond timestamp.',
    },
    {
      stage: '4. Multipart Reassembly',
      input: `${spoilerPrefix} + ${replacementStem} + ${extension}`,
      output: finalName,
      note: 'Cached per Attachment instance in WeakHashMap and returned by display/upload hooks.',
    },
  ];

  return {
    finalName,
    hasSpoilerPrefix: spoilerPrefix.length > 0,
    baseName: replacementStem,
    extension,
    wasAnonymised: true,
    steps,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
