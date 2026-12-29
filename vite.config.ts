import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error JS build module
import { loadConfig } from './src/build/config.js';
// @ts-expect-error JS content module
import { loadPosts } from './src/content/index.js';

function blogDataPlugin(basePath = '/'): Plugin {
  let cached: unknown = null;
  let cachedAt = 0;
  const readPayload = async () => {
    const now = Date.now();
    if (!cached || now - cachedAt > 1000) {
      const root = process.cwd();
      const config = await loadConfig(root, { basePath });
      const posts = (await loadPosts({ root, config })).sort(
        (a: { date: string; id: string }, b: { date: string; id: string }) =>
          b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)),
      );
      cached = { config, posts };
      cachedAt = now;
    }
    return cached;
  };

  const handler = async (req: any, res: any, next: any) => {
    const url = (req.url || '').split('?')[0];
    if (url.endsWith('/assets/blog-data.json')) {
      try {
        const payload = await readPayload();
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(payload));
      } catch (error: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: String(error?.message || error) }));
      }
      return;
    }
    const clean = url.replace(/\/+$/, '');
    const isPageRoute =
      clean === basePath.replace(/\/$/, '') ||
      /\/(index\.html|posts\/[^/]+|articles(\/page\/\d+)?|categories|tags|archive|about|404\.html)(\/index\.html|\/page\/\d+\/index\.html)?$/i.test(
        url,
      ) ||
      url.includes('/categories/') ||
      url.includes('/tags/');
    const accept = String(req.headers?.accept || '');
    if (
      req.method === 'GET' &&
      isPageRoute &&
      (!accept || accept.includes('text/html')) &&
      !url.includes('/src/') &&
      !url.includes('/@') &&
      !url.includes('/node_modules/')
    ) {
      const prefix = basePath === '/' ? '' : basePath.replace(/\/$/, '');
      req.url = `${prefix}/index.html`;
    }
    next();
  };

  return {
    name: 'qxblog-dev-data',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig(() => {
  const base = process.env.QXBLOG_BASE_PATH || '/';
  return {
    base,
    appType: 'spa' as const,
    plugins: [react(), blogDataPlugin(base)],
    server: {
      watch: {
        ignored: ['**/dist/**', '**/.preview/**', '**/.qxblog-build-*/**', '**/.vite-*/**'],
      },
      host: '127.0.0.1',
      port: Number(process.env.QXBLOG_DEV_PORT || 5518),
      strictPort: false,
    },
    preview: {
      host: '127.0.0.1',
      port: 5519,
      strictPort: false,
    },
    build: {
      target: 'es2022',
      outDir: '.vite-build',
      emptyOutDir: true,
    },
  };
});
