import type { AnonymiserSettings, PluginMetadata } from '../types/plugin';
import { generateAliucordProjectFiles } from './projectBuilder';

export { generateAliucordProjectFiles };

function encodeConfigBase64Url(metadata: PluginMetadata, settings: AnonymiserSettings): string {
  const json = JSON.stringify({ metadata, settings });
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function buildDownloadZipUrl(
  metadata: PluginMetadata,
  settings: AnonymiserSettings
): string {
  const config = encodeConfigBase64Url(metadata, settings);
  return `/api/download-zip?config=${encodeURIComponent(config)}`;
}

export function buildDownloadFileUrl(
  filePath: string,
  metadata: PluginMetadata,
  settings: AnonymiserSettings
): string {
  const config = encodeConfigBase64Url(metadata, settings);
  return `/api/download-file?path=${encodeURIComponent(filePath)}&config=${encodeURIComponent(config)}`;
}

export function triggerDirectHttpDownload(url: string, filename: string): string {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return filename;
}

export function downloadProjectZip(
  metadata: PluginMetadata,
  settings: AnonymiserSettings
): string {
  const safeName = (metadata.pluginName || 'AnonymiseFileNames').replace(/[^A-Za-z0-9_-]/g, '');
  const filename = `${safeName}-aliucord-gradle.zip`;
  const url = buildDownloadZipUrl(metadata, settings);
  return triggerDirectHttpDownload(url, filename);
}
