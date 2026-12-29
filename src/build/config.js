import fs from 'node:fs/promises';
import path from 'node:path';

async function readJSON(file, optional = false) {
  try {
    const data = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('Expected an object');
    return data;
  } catch (error) {
    if (optional && error.code === 'ENOENT') return {};
    throw new Error(`Cannot read ${file}: ${error.message}`, { cause: error });
  }
}

export function normalizeBasePath(value) {
  const input = String(value || '/').replaceAll('\\', '/');
  // 带查询串或片段的前缀拼不出可用的站内地址，.. 和 . 则可能把输出写到别处。
  if (/[?#]/.test(input) || input.split('/').some((part) => part === '..' || part === '.')) {
    throw new Error(`Invalid base path: ${input}`);
  }
  return `/${input.split('/').filter(Boolean).join('/')}${input.split('/').filter(Boolean).length ? '/' : ''}`;
}

function section(root, name, optional = true) {
  return readJSON(path.join(root, 'config', name + '.json'), optional);
}

export function readSite(root) {
  return section(root, 'site');
}

export async function loadSyncConfig(root) {
  const [site, sync] = await Promise.all([readSite(root), section(root, 'sync', false)]);
  const { allowedAuthor, startId = 1 } = sync;
  if (typeof allowedAuthor !== 'string' || !allowedAuthor.trim())
    throw new Error('config/sync.json requires allowedAuthor');
  if (!Number.isSafeInteger(startId) || startId < 1)
    throw new Error('config/sync.json startId must be a positive integer');
  return { site, allowedAuthor: allowedAuthor.trim(), startId };
}

function validateRows(rows, fields, key) {
  if (
    !Array.isArray(rows) ||
    rows.some((row) =>
      fields.some((field) => typeof row?.[field] !== 'string' || !row[field].trim()),
    )
  )
    throw new Error(key + ' requires an array with fields ' + fields.join(', '));
}

export async function loadConfig(root, { basePath } = {}) {
  const [site, layout, about, comment, buildRaw] = await Promise.all([
    section(root, 'site', false),
    section(root, 'layout', false),
    section(root, 'about'),
    section(root, 'comments'),
    section(root, 'build'),
  ]);
  const { navigation, footerContent = [] } = layout;
  validateRows(navigation, ['page', 'label'], 'layout.navigation');
  const pages = new Set(['home', 'articles', 'categories', 'tags', 'archive', 'friends', 'about']);
  for (const { page } of navigation) {
    if (!pages.delete(page)) throw new Error('Unknown or duplicate navigation page: ' + page);
  }
  validateRows(
    about.sections === undefined ? [] : about.sections,
    ['head', 'text'],
    'about.sections',
  );
  validateRows(
    about.friendLinks === undefined ? [] : about.friendLinks,
    ['name', 'url'],
    'about.friendLinks',
  );
  if (about.articleTag !== undefined && typeof about.articleTag !== 'string')
    throw new Error('about.articleTag must be a string');
  if (!Array.isArray(footerContent) || footerContent.some(line =>
    typeof line !== 'string' && !(typeof line?.label === 'string' &&
      typeof line.href === 'string' && /^https?:\/\//i.test(line.href) && URL.canParse(line.href))
  )) throw new Error('layout.footerContent requires text or links with label and HTTP(S) href');
  if (comment.enable !== undefined && typeof comment.enable !== 'boolean')
    throw new Error('comments.enable must be boolean');
  if (!site.url) throw new Error('config/site.json requires url');
  const url = new URL(site.url);
  if (!['https:', 'http:'].includes(url.protocol))
    throw new Error('site.url must be an HTTP(S) URL');
  const pageSize = Number(buildRaw.maxArticlesPerPage ?? 20);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new Error('maxArticlesPerPage must be an integer between 1 and 100');
  }
  const timezoneOffset = buildRaw.timezoneOffset || '+08:00';
  if (!/^[+-](?:0\d|1[0-4]):[0-5]\d$/.test(timezoneOffset))
    throw new Error('Invalid timezoneOffset');
  const prefix = normalizeBasePath(basePath ?? url.pathname);
  return {
    site: {
      name: 'QxBlog',
      title: 'QxBlog',
      author: 'QingXuanJun',
      description: '关于代码、生活与沿途的思考。',
      ...site,
      url: `${url.origin}${prefix}`.replace(/\/$/, ''),
    },
    about: { sections: [], friendLinks: [], ...about },
    navigation,
    footerContent,
    comment: {
      enable: comment.enable ?? true,
      giscus: {
        repo: 'QingXuan2000/MyQxBlog',
        repoId: '',
        category: 'Announcements',
        categoryId: '',
        mapping: 'number',
        strict: '0',
        reactionsEnabled: '1',
        emitMetadata: '0',
        inputPosition: 'top',
        lang: 'zh-CN',
        loading: 'lazy',
        ...comment.giscus,
        theme:
          typeof comment.giscus?.theme === 'string'
            ? comment.giscus.theme
            : {
                light: 'assets/styles/comments-light.css',
                dark: 'assets/styles/comments-dark.css',
                ...(typeof comment.giscus?.theme === 'object' ? comment.giscus.theme : {}),
              },
      },
    },
    build: { robots: buildRaw.robots, maxArticlesPerPage: pageSize, timezoneOffset },
    basePath: prefix,
  };
}


