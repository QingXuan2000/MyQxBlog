import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';

export async function bundleClientAndSsr({ root, basePath }) {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const clientDir = path.join(root, `.vite-client-${stamp}`);
  const ssrDir = path.join(root, `.vite-ssr-${stamp}`);

  try {
    await viteBuild({
      root,
      base: basePath,
      publicDir: false,
      logLevel: 'warn',
      plugins: (await import('@vitejs/plugin-react')).default(),
      build: {
        outDir: clientDir,
        emptyOutDir: true,
        target: 'es2022',
        manifest: true,
        ssrManifest: false,
        rollupOptions: undefined,
        rolldownOptions: {
          input: { main: path.resolve(root, 'src/main.tsx') },
        },
      },
    });

    await viteBuild({
      root,
      base: basePath,
      publicDir: false,
      logLevel: 'warn',
      plugins: (await import('@vitejs/plugin-react')).default(),
      ssr: { noExternal: true },
      build: {
        ssr: path.resolve(root, 'server/ssr-entry.tsx'),
        outDir: ssrDir,
        emptyOutDir: true,
        target: 'node22',
        minify: false,
        rolldownOptions: {
          output: {
            entryFileNames: 'ssr-entry.mjs',
          },
        },
      },
    });

    const manifestPath = path.join(clientDir, '.vite/manifest.json');
    const manifestRaw = await fs.readFile(manifestPath, 'utf8').catch(() => '');
    const manifest = manifestRaw ? JSON.parse(manifestRaw) : {};
    const entry =
      manifest['src/main.tsx'] ||
      Object.values(manifest).find((item) => item && item.isEntry);
    if (!entry || !entry.file) {
      throw new Error('Vite client build did not produce the main entry in manifest.json');
    }

    const ssrModulePath = path.join(ssrDir, 'ssr-entry.mjs');
    const ssrModule = await import(pathToFileURL(ssrModulePath).href);
    if (typeof ssrModule.renderAppHtml !== 'function') {
      throw new Error('SSR entry did not export renderAppHtml');
    }

    return {
      clientDir,
      entryFile: entry.file,
      cssFiles: Array.isArray(entry.css) ? entry.css : [],
      renderAppHtml: ssrModule.renderAppHtml,
      async cleanup() {
        await fs.rm(clientDir, { recursive: true, force: true });
        await fs.rm(ssrDir, { recursive: true, force: true });
      },
    };
  } catch (error) {
    await fs.rm(clientDir, { recursive: true, force: true });
    await fs.rm(ssrDir, { recursive: true, force: true });
    throw error;
  }
}