export type AnonymiseMethod = 'random' | 'consistent' | 'timestamp';

export type StudioView = 'simulator' | 'parity' | 'project';

export interface AnonymiserSettings {
  anonymiseByDefault: boolean;
  method: AnonymiseMethod;
  randomisedLength: number;
  consistentName: string;
  preserveSpoilerPrefix: boolean;
  preserveCompoundExtensions: boolean;
}

export interface PluginMetadata {
  pluginName: string;
  packageName: string;
  authorName: string;
  authorId: string;
  version: string;
  description: string;
  discordTarget: string;
}

export interface SimulatedAttachment {
  id: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  enabledForUpload: boolean;
  nonce: number;
}

export interface TraceStep {
  stage: string;
  input: string;
  output: string;
  note: string;
}

export interface AnonymiseResult {
  finalName: string;
  hasSpoilerPrefix: boolean;
  baseName: string;
  extension: string;
  wasAnonymised: boolean;
  steps: TraceStep[];
}

export interface GeneratedFile {
  path: string;
  name: string;
  language: 'kotlin' | 'gradle' | 'toml' | 'xml' | 'markdown' | 'properties' | 'gitignore' | 'yaml';
  summary: string;
  content: string;
}

export interface ParityMappingItem {
  id: string;
  capability: string;
  equicordSource: string;
  aliucordTarget: string;
  status: 'Full Parity' | 'Android Adapted';
  notes: string;
}

export interface EdgeCaseScenario {
  id: string;
  label: string;
  inputFilename: string;
  expectedExtension: string;
  spoilerPreserved: boolean;
  rationale: string;
}
