import { EdgeCaseScenario, ParityMappingItem } from '../types/plugin';

export const PARITY_MAPPINGS: ParityMappingItem[] = [
  {
    id: 'map-default-toggle',
    capability: 'Anonymise by Default',
    equicordSource: 'settings.store.anonymiseByDefault (OptionType.BOOLEAN)',
    aliucordTarget: 'settings.getBool("anonymiseByDefault", true) + CheckedSetting SWITCH',
    status: 'Full Parity',
    notes: 'Persisted in Aliucord SettingsAPI JSON and toggled natively inside PluginSettings.',
  },
  {
    id: 'map-method',
    capability: 'Renaming Strategy',
    equicordSource: 'settings.store.method (Random=0, Consistent=1, Timestamp=2)',
    aliucordTarget: 'AnonymiseMethod enum + RadioManager with CheckedSetting RADIO items',
    status: 'Full Parity',
    notes: 'Supports Random alphanumeric, Consistent string, and Epoch Timestamp modes.',
  },
  {
    id: 'map-length',
    capability: 'Randomised Length',
    equicordSource: 'settings.store.randomisedLength (OptionType.NUMBER, default 7)',
    aliucordTarget: 'TextInput numeric field + clamped 1..64 SecureRandom generator',
    status: 'Full Parity',
    notes: 'Uses java.security.SecureRandom over [A-Za-z0-9] for unpredictable upload names.',
  },
  {
    id: 'map-consistent',
    capability: 'Consistent Filename',
    equicordSource: 'settings.store.consistent (OptionType.STRING, default "image")',
    aliucordTarget: 'TextInput field + path/illegal-character sanitiser fallback to "image"',
    status: 'Full Parity',
    notes: 'Strips slashes and invalid Android filename characters automatically.',
  },
  {
    id: 'map-spoiler',
    capability: 'Spoiler Flag Retention',
    equicordSource: 'Preserves SPOILER_ filename prefix before rewriting stem',
    aliucordTarget: 'FilenameAnonymiser.extractSpoilerPrefix() before extension split',
    status: 'Full Parity',
    notes: 'Keeps Discord Android spoiler blur intact on uploaded images and videos.',
  },
  {
    id: 'map-hook',
    capability: 'Upload & Display Interception',
    equicordSource: 'Webpack patches on UploadHandler / CloudUpload / DraftStore',
    aliucordTarget: 'Patcher.after on FlexInput Attachment.getDisplayName & SendUtils payload',
    status: 'Android Adapted',
    notes: 'Backed by WeakHashMap<Attachment<*>, String> so UI preview and multipart header match.',
  },
];

export const EDGE_CASE_SCENARIOS: EdgeCaseScenario[] = [
  {
    id: 'edge-tar-gz',
    label: 'Compound Archive Suffix',
    inputFilename: 'server_credentials_backup.tar.gz',
    expectedExtension: '.tar.gz',
    spoilerPreserved: false,
    rationale: 'Preserves full .tar.gz compound extension instead of truncating to .gz.',
  },
  {
    id: 'edge-spoiler',
    label: 'Spoiler Image Upload',
    inputFilename: 'SPOILER_private_screenshot_2026.png',
    expectedExtension: '.png',
    spoilerPreserved: true,
    rationale: 'Retains SPOILER_ prefix so Discord marks the attachment as a spoiler.',
  },
  {
    id: 'edge-no-ext',
    label: 'Extensionless Binary',
    inputFilename: 'Makefile',
    expectedExtension: '',
    spoilerPreserved: false,
    rationale: 'Replaces stem cleanly without inventing a trailing dot.',
  },
  {
    id: 'edge-dotfile',
    label: 'Hidden Dotfile',
    inputFilename: '.env.production',
    expectedExtension: '.production',
    spoilerPreserved: false,
    rationale: 'Avoids treating leading dot as empty stem when isolating extension.',
  },
  {
    id: 'edge-unicode',
    label: 'Unicode & Spaces',
    inputFilename: 'Rechnung März 2026 (Privat).pdf',
    expectedExtension: '.pdf',
    spoilerPreserved: false,
    rationale: 'Strips all personal locale text and spaces while keeping .pdf MIME association.',
  },
];

export const ANDROID_PIPELINE_STAGES = [
  {
    step: '01',
    title: 'FlexInput Media Staging',
    target: 'com.lytefast.flexinput.model.Attachment',
    detail: 'Android ContentResolver wraps picked URIs into FlexInput Attachment models with OpenableColumns.DISPLAY_NAME.',
  },
  {
    step: '02',
    title: 'Instance Cache Resolution',
    target: 'WeakHashMap<Attachment<*>, String>',
    detail: 'Each Attachment object receives one stable anonymized filename so RecyclerView redraws never flicker.',
  },
  {
    step: '03',
    title: 'Display Name Patch',
    target: 'Patcher.after(Attachment::getDisplayName)',
    detail: 'Replaces the visible attachment chip label in WidgetChatInputAttachments when anonymiseByDefault is enabled.',
  },
  {
    step: '04',
    title: 'Multipart Upload Dispatch',
    target: 'SendUtils / RestAPI attachment part',
    detail: 'Ensures the outgoing HTTP multipart Content-Disposition header carries the anonymized filename, never the local path.',
  },
];
