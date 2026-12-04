import express from 'express';
import JSZip from 'jszip';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_METADATA, DEFAULT_SETTINGS } from './src/engine/anonymiser.ts';
import { generateAliucordProjectFiles } from './src/engine/projectBuilder.ts';
import type { AnonymiserSettings, PluginMetadata } from './src/types/plugin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function decodeConfigParam(rawConfig: unknown): {
  metadata: PluginMetadata;
  settings: AnonymiserSettings;
} {
  if (typeof rawConfig !== 'string' || rawConfig.trim().length === 0) {
    return { metadata: DEFAULT_METADATA, settings: DEFAULT_SETTINGS };
  }

  try {
    const padded = rawConfig.replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as {
      metadata?: Partial<PluginMetadata>;
      settings?: Partial<AnonymiserSettings>;
    };

    const metadata: PluginMetadata = {
      pluginName: String(parsed.metadata?.pluginName ?? DEFAULT_METADATA.pluginName).slice(0, 64),
      packageName: String(parsed.metadata?.packageName ?? DEFAULT_METADATA.packageName).slice(0, 128),
      authorName: String(parsed.metadata?.authorName ?? DEFAULT_METADATA.authorName).slice(0, 128),
      authorId: String(parsed.metadata?.authorId ?? DEFAULT_METADATA.authorId).slice(0, 32),
      version: String(parsed.metadata?.version ?? DEFAULT_METADATA.version).slice(0, 32),
      description: String(parsed.metadata?.description ?? DEFAULT_METADATA.description).slice(0, 512),
      discordTarget: String(parsed.metadata?.discordTarget ?? DEFAULT_METADATA.discordTarget).slice(0, 32),
    };

    const methodRaw = parsed.settings?.method;
    const method: AnonymiserSettings['method'] =
      methodRaw === 'consistent' || methodRaw === 'timestamp' || methodRaw === 'random'
        ? methodRaw
        : DEFAULT_SETTINGS.method;

    const lengthNum = Number(parsed.settings?.randomisedLength);
    const settings: AnonymiserSettings = {
      anonymiseByDefault: Boolean(
        parsed.settings?.anonymiseByDefault ?? DEFAULT_SETTINGS.anonymiseByDefault
      ),
      method,
      randomisedLength: Number.isFinite(lengthNum)
        ? Math.max(1, Math.min(64, Math.floor(lengthNum)))
        : DEFAULT_SETTINGS.randomisedLength,
      consistentName: String(
        parsed.settings?.consistentName ?? DEFAULT_SETTINGS.consistentName
      ).slice(0, 64),
      preserveSpoilerPrefix: Boolean(
        parsed.settings?.preserveSpoilerPrefix ?? DEFAULT_SETTINGS.preserveSpoilerPrefix
      ),
      preserveCompoundExtensions: Boolean(
        parsed.settings?.preserveCompoundExtensions ?? DEFAULT_SETTINGS.preserveCompoundExtensions
      ),
    };

    return { metadata, settings };
  } catch {
    return { metadata: DEFAULT_METADATA, settings: DEFAULT_SETTINGS };
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const port = 3000;

  app.get('/api/download-zip', async (req, res) => {
    try {
      const { metadata, settings } = decodeConfigParam(req.query.config);
      const files = generateAliucordProjectFiles(metadata, settings);

      const zip = new JSZip();
      for (const file of files) {
        zip.file(file.path, file.content);
      }

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      const safeName =
        (metadata.pluginName || 'AnonymiseFileNames').replace(/[^A-Za-z0-9_-]/g, '') ||
        'AnonymiseFileNames';
      const filename = `${safeName}-aliucord-gradle.zip`;

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(buffer);
    } catch (err) {
      console.error('Failed to build Gradle ZIP:', err);
      res.status(500).send('Failed to build Gradle ZIP archive.');
    }
  });

  app.get('/api/download-file', (req, res) => {
    try {
      const { metadata, settings } = decodeConfigParam(req.query.config);
      const requestedPath = typeof req.query.path === 'string' ? req.query.path : '';
      const files = generateAliucordProjectFiles(metadata, settings);
      const target = files.find((f) => f.path === requestedPath || f.name === requestedPath);

      if (!target) {
        res.status(404).send('Requested file not found.');
        return;
      }

      const rawBaseName = target.name.split('/').pop() || 'file.txt';
      const safeFileName = rawBaseName.replace(/[^A-Za-z0-9._-]/g, '') || 'file.txt';
      const buffer = Buffer.from(target.content, 'utf8');

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(buffer);
    } catch (err) {
      console.error('Failed to serve generated file:', err);
      res.status(500).send('Failed to serve file.');
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
