import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { loadPosts } from '../content/index.js';
import { createSitemap, createFeed, createRobots, createSearchIndex } from './feeds.js';
import { bundleClientAndSsr } from './bundle.mjs';
import { enumerateStaticPages } from './routes.mjs';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const exists = async (file) =>
  fs.access(file).then(
    () => true,
    () => false,
  );

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

async function outputPath(root, outDir) {
  const absoluteRoot = path.resolve(root);
  const target = path.resolve(absoluteRoot, outDir);
  const relative = path.relative(absoluteRoot, target);
  const parts = relative.split(path.sep);
  if (
    !relative ||
    path.isAbsolute(relative) ||
    parts.includes('..') ||
    !['dist', '.preview'].includes(parts[0])
  ) {
    throw new Error('Unsafe output directory: use dist/ or .preview/ inside the project');
  }
  let current = absoluteRoot;
  for (const part of parts) {
    current = path.join(current, part);
    const stat = await fs.lstat(current).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (stat?.isSymbolicLink()) throw new Error('Output directory must not be a symbolic link');
  }
  return target;
}

async function writeOutput(directory, filename, value) {
  const destination = path.resolve(directory, filename);
  if (!destination.startsWith(`${directory}${path.sep}`))
    throw new Error(`Invalid output path: ${filename}`);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, value, 'utf8');
}

async function copyPublicAndCommentStyles(root, staging) {
  const publicDir = path.join(root, 'public');
  if (await exists(publicDir)) {
    await fs.cp(publicDir, staging, {
      recursive: true,
      filter: async (source) => {
        if ((await fs.lstat(source)).isSymbolicLink())
          throw new Error(`Public assets must not contain symbolic links: ${source}`);
        return true;
      },
    });
  }
  const stylesDir = path.join(staging, 'assets/styles');
  await fs.mkdir(stylesDir, { recursive: true });
  for (const name of ['comments-light.css', 'comments-dark.css']) {
    const src = path.join(projectRoot, 'src/styles', name);
    if (await exists(src)) await fs.copyFile(src, path.join(stylesDir, name));
  }
}

function pageMeta(config, route, posts) {
  const siteTitle = config.site.title || config.site.name;
  const defaultDesc = config.site.description || '保持专注，保持思考。';
  let title = `${siteTitle} · ${config.site.author}`;
  let description = defaultDesc;
  let post = null;

  if (route.kind === 'post') {
    post = posts.find((p) => p.id === route.id) || null;
    if (post) {
      title = `${post.title} · ${siteTitle}`;
      description = post.excerpt || defaultDesc;
    } else {
      title = `页面未找到 · ${siteTitle}`;
    }
  } else if (route.kind === 'articles') {
    title = `${route.page > 1 ? `文章 · 第 ${route.page} 页` : '文章'} · ${siteTitle}`;
  } else if (route.kind === 'categories') {
    title = `分类 · ${siteTitle}`;
  } else if (route.kind === 'category') {
    const cat = posts.find((p) => (p.categorySlug || p.category) === route.slug)?.category || route.slug;
    title = `${cat} · ${siteTitle}`;
  } else if (route.kind === 'tags') {
    title = `标签 · ${siteTitle}`;
  } else if (route.kind === 'tag') {
    const source = posts.find((p) => (p.labelSlugs || []).includes(route.slug));
    const idx = source ? source.labelSlugs.indexOf(route.slug) : -1;
    const name = source && idx >= 0 ? source.labels[idx] || route.slug : route.slug;
    title = `${name} · ${siteTitle}`;
  } else if (route.kind === 'archive') {
    title = `归档 · ${siteTitle}`;
  } else if (route.kind === 'friends') {
    title = `朋友 · ${siteTitle}`;
  } else if (route.kind === 'about') {
    title = `关于 · ${siteTitle}`;
  } else if (route.kind === 'notFound') {
    title = `页面未找到 · ${siteTitle}`;
  }

  return { title, description, post };
}

function compactPost(post, includeFull) {
  return {
    id: post.id,
    title: post.title,
    author: post.author,
    date: post.date,
    updated: post.updated,
    labels: post.labels || [],
    labelSlugs: post.labelSlugs || [],
    category: post.category || '',
    categorySlug: post.categorySlug || '',
    categoryDescription: post.categoryDescription || '',
    excerpt: post.excerpt || '',
    html: includeFull ? post.html || '' : '',
    text: post.text || '',
    toc: post.toc || [],
    readingMinutes: post.readingMinutes || 1,
    ...(post.discussionUrl ? { discussionUrl: post.discussionUrl } : {}),
    ...(post.sourceDiscussionNumber !== undefined
      ? { sourceDiscussionNumber: post.sourceDiscussionNumber }
      : {}),
    ...(post.comment !== undefined ? { comment: post.comment } : {}),
  };
}

function aboutPostId(config, posts) {
  const tag = config.about?.articleTag?.trim().toLowerCase();
  if (!tag) return undefined;
  return posts.find((item) => (item.labels || []).some((label) => label.toLowerCase() === tag))?.id;
}

function renderDocument({
  config,
  pagePath,
  route,
  posts,
  renderAppHtml,
  entryFile,
  cssFiles,
}) {
  const base = config.basePath || '/';
  const pathname = `${base.replace(/\/$/, '')}/${pagePath}`.replace(/\/{2,}/g, '/');
  const { title, description, post } = pageMeta(config, route, posts);
  const fullPayload = { config, posts };
  const aboutId = aboutPostId(config, posts);
  const initialPayload = {
    config,
    posts: posts.map((item) =>
      compactPost(
        item,
        (route.kind === 'post' && item.id === route.id) ||
          (route.kind === 'about' && item.id === aboutId),
      ),
    ),
  };

  const bodyMarkup = renderAppHtml(initialPayload, pathname);
  const safeInitialJson = JSON.stringify(initialPayload).replace(/</g, '\\u003c');
  const canonical = new URL(pathname, config.site.url).href;
  const faviconHref = `${base}favicon.svg`;
  const ogImage = new URL(`${base}img/Avatar.png`, config.site.url).href;
  const feedHref = `${base}feed.xml`;

  const cssLinks = cssFiles
    .map((file) => `<link rel="stylesheet" crossorigin href="${escapeHtml(`${base}${file}`)}">`)
    .join('\n    ');

  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#f7f7f7" />
    <meta name="qx-base" content="${escapeHtml(base)}" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="author" content="${escapeHtml(post?.author || config.site.author)}" />
    <meta name="color-scheme" content="light dark" />
    ${pagePath === '404.html' || route.kind === 'notFound' ? '<meta name="robots" content="noindex" />' : ''}
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="${post ? 'article' : 'website'}" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="${escapeHtml(config.site.name)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta name="twitter:card" content="summary" />
    ${post ? `<meta property="article:published_time" content="${escapeHtml(post.date)}" />\n    <meta property="article:modified_time" content="${escapeHtml(post.updated || post.date)}" />` : ''}
    <link rel="icon" type="image/svg+xml" href="${escapeHtml(faviconHref)}" />
    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.site.name)} RSS" href="${escapeHtml(feedHref)}" />
    ${cssLinks}
    <script>
      (function () {
        try {
          var saved = localStorage.getItem('qx-theme');
          var pref = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
          var dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
          document.documentElement.dataset.theme = dark ? 'dark' : 'light';
          document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <div id="root">${bodyMarkup}</div>
    <script id="qxblog-data" type="application/json">${safeInitialJson}</script>
    <script type="module" crossorigin src="${escapeHtml(`${base}${entryFile}`)}"></script>
  </body>
</html>`;
}

async function retryFs(task, attempts = 8) {
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(error?.code) || i === attempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 120 * (i + 1)));
    }
  }
  throw lastError;
}
export async function buildSite({
  root = process.cwd(),
  outDir = 'dist',
  contentDir,
  basePath,
  includeDrafts = false,
} = {}) {
  root = await fs.realpath(path.resolve(root));
  const destination = await outputPath(root, outDir);
  const overlaps = (parent, child) => {
    const relative = path.relative(parent, child);
    return (
      !relative ||
      (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
    );
  };
  const requested = path.resolve(root, contentDir || 'content/posts');
  const contentPath = await fs.realpath(requested).catch((error) => {
    if (error.code === 'ENOENT') return requested;
    throw error;
  });
  if (overlaps(destination, contentPath) || overlaps(contentPath, destination)) {
    throw new Error('Output directory must not overlap the content source directory');
  }

  const config = await loadConfig(root, { basePath });
  const posts = (await loadPosts({ root, contentDir, includeDrafts, config })).sort(
    (a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)),
  );

  const staticPages = enumerateStaticPages(posts, config);
  const seen = new Set();
  for (const page of staticPages) {
    const lower = page.path.toLowerCase();
    if (seen.has(lower)) throw new Error(`Duplicate page route: ${page.path}`);
    seen.add(lower);
  }

  const bundle = await bundleClientAndSsr({ root, basePath: config.basePath });
  const staging = await fs.mkdtemp(path.join(root, '.qxblog-build-'));
  const previous = `${staging}-previous`;
  let movedPrevious = false;

  try {
    await copyPublicAndCommentStyles(root, staging);
    // Copy Vite-built assets (hashed JS, CSS, bundled fonts).
    await fs.cp(bundle.clientDir, staging, { recursive: true });

    for (const page of staticPages) {
      const html = renderDocument({
        config,
        pagePath: page.path,
        route: page.route,
        posts,
        renderAppHtml: bundle.renderAppHtml,
        entryFile: bundle.entryFile,
        cssFiles: bundle.cssFiles,
      });
      await writeOutput(staging, page.path, html);
    }

    const fullPayload = { config, posts };
    await writeOutput(
      staging,
      'assets/blog-data.json',
      JSON.stringify(fullPayload),
    );
    await writeOutput(
      staging,
      'assets/search.json',
      JSON.stringify(createSearchIndex(config, posts)),
    );

    const sitemapPages = staticPages.map((page) => ({ path: page.path }));
    await writeOutput(staging, 'sitemap.xml', createSitemap(config, sitemapPages, posts));
    await writeOutput(staging, 'feed.xml', createFeed(config, posts));
    await writeOutput(staging, 'robots.txt', createRobots(config));
    await writeOutput(staging, '.nojekyll', '');

    await fs.mkdir(path.dirname(destination), { recursive: true });
    if (await exists(destination)) {
      await retryFs(() => fs.rename(destination, previous));
      movedPrevious = true;
    }
    try {
      await retryFs(() => fs.rename(staging, destination));
    } catch (error) {
      if (movedPrevious) await retryFs(() => fs.rename(previous, destination));
      throw error;
    }
    if (movedPrevious) await fs.rm(previous, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }).catch(() => {});
    return { postCount: posts.length, pageCount: staticPages.length, outDir: destination };
  } finally {
    await bundle.cleanup();
    await fs.rm(staging, { recursive: true, force: true });
  }
}
