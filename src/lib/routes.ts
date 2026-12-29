import type { BlogConfig, Post, Route } from '../types/blog';

export function normalizeBasePath(basePath?: string): string {
  const clean = String(basePath || '/').replace(/^\/+|\/+$/g, '');
  return clean ? `/${clean}/` : '/';
}

export function safeSegmentEncode(value: string): string {
  return encodeURIComponent(value);
}

export function stripBase(pathname: string, basePath: string): string {
  const base = normalizeBasePath(basePath).replace(/\/$/, '');
  let path = pathname || '/';
  if (base && (path === base || path.startsWith(`${base}/`))) {
    path = path.slice(base.length);
  }
  return path.replace(/^\/+/, '');
}

function decodeSafe(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function parseRoute(pathname: string, basePath = '/'): Route {
  const relative = stripBase(pathname, basePath).split('?')[0].split('#')[0];
  const clean = relative.replace(/\/+$/, '');
  if (!clean || clean === 'index.html') return { kind: 'home' };
  if (clean === '404.html' || clean === '404') return { kind: 'notFound' };

  const pageMatch = (rest: string): { slug: string; page: number } | null => {
    const m = /^(.+)\/page\/(\d+)(?:\/index\.html)?$/.exec(rest);
    if (m) {
      const page = Number(m[2]);
      return { slug: m[1], page: Number.isInteger(page) && page > 0 ? page : 1 };
    }
    return null;
  };

  if (clean === 'articles' || clean === 'articles/index.html') return { kind: 'articles', page: 1 };
  const articlePage = pageMatch(
    clean.startsWith('articles/') ? clean.slice('articles/'.length) : '',
  );
  if (clean.startsWith('articles/')) {
    if (articlePage && articlePage.slug === '') {
      return { kind: 'articles', page: articlePage.page };
    }
  }
  const simpleArticlePage = /^page\/(\d+)(?:\/index\.html)?$/.exec(
    clean.startsWith('articles/') ? clean.slice('articles/'.length) : '',
  );
  if (simpleArticlePage)
    return { kind: 'articles', page: Math.max(1, Number(simpleArticlePage[1])) };

  for (const kind of ['categories', 'tags'] as const) {
    const singular = kind === 'categories' ? 'category' : 'tag';
    if (clean === `${kind}` || clean === `${kind}/index.html`) return { kind };
    if (!clean.startsWith(`${kind}/`)) continue;
    const rest = clean.slice(kind.length + 1);
    const paged = pageMatch(rest);
    if (paged) {
      const slug = decodeSafe(paged.slug);
      return { kind: singular, slug, page: paged.page } as Route;
    }
    const slugPart = rest.replace(/\/index\.html$/, '').replace(/\/+$/, '');
    if (slugPart) return { kind: singular, slug: decodeSafe(slugPart), page: 1 } as Route;
  }

  if (clean === 'archive' || clean === 'archive/index.html') return { kind: 'archive' };
  if (clean === 'friends' || clean === 'friends/index.html') return { kind: 'friends' };
  if (clean === 'about' || clean === 'about/index.html') return { kind: 'about' };

  const postMatch = /^posts\/([^/]+?)(?:\.html)?$/.exec(clean);
  if (postMatch) return { kind: 'post', id: decodeSafe(postMatch[1]) };

  return { kind: 'notFound' };
}

export function routeHref(route: Route, basePath = '/'): string {
  const base = normalizeBasePath(basePath);
  switch (route.kind) {
    case 'home':
      return `${base}index.html`;
    case 'articles':
      return `${base}${route.page > 1 ? `articles/page/${route.page}/index.html` : 'articles/index.html'}`;
    case 'categories':
      return `${base}categories/index.html`;
    case 'category':
      return `${base}categories/${safeSegmentEncode(route.slug)}${
        route.page > 1 ? `/page/${route.page}` : ''
      }/index.html`;
    case 'tags':
      return `${base}tags/index.html`;
    case 'tag':
      return `${base}tags/${safeSegmentEncode(route.slug)}${
        route.page > 1 ? `/page/${route.page}` : ''
      }/index.html`;
    case 'archive':
      return `${base}archive/index.html`;
    case 'friends':
      return `${base}friends/index.html`;
    case 'about':
      return `${base}about/index.html`;
    case 'post':
      return `${base}posts/${safeSegmentEncode(route.id)}.html`;
    case 'notFound':
      return `${base}404.html`;
  }
}

export function routeKey(route: Route): string {
  switch (route.kind) {
    case 'home':
      return 'home';
    case 'articles':
      return `articles:${route.page}`;
    case 'categories':
      return 'categories';
    case 'category':
      return `category:${route.slug}:${route.page}`;
    case 'tags':
      return 'tags';
    case 'tag':
      return `tag:${route.slug}:${route.page}`;
    case 'archive':
      return 'archive';
    case 'friends':
      return 'friends';
    case 'about':
      return 'about';
    case 'post':
      return `post:${route.id}`;
    case 'notFound':
      return 'notFound';
  }
}

export interface StaticPage {
  path: string;
  route: Route;
}

export function enumerateStaticPages(posts: Post[], config: BlogConfig): StaticPage[] {
  const size = config.build?.maxArticlesPerPage || 20;
  const result: StaticPage[] = [];
  const push = (path: string, route: Route) => result.push({ path, route });

  push('index.html', { kind: 'home' });

  const addPaged = (
    makeHrefRoute: (page: number) => Route,
    makePath: (page: number) => string,
    count: number,
  ) => {
    const total = Math.max(1, Math.ceil(count / size));
    for (let page = 1; page <= total; page += 1) {
      push(makePath(page), makeHrefRoute(page));
    }
  };

  addPaged(
    (page) => ({ kind: 'articles', page }),
    (page) => (page === 1 ? 'articles/index.html' : `articles/page/${page}/index.html`),
    posts.length,
  );

  const catSlugs = new Map<string, number>();
  const tagSlugs = new Map<string, number>();
  for (const post of posts) {
    if (post.category) {
      const slug = post.categorySlug || post.category;
      catSlugs.set(slug, (catSlugs.get(slug) || 0) + 1);
    }
    (post.labels || []).forEach((label, i) => {
      const slug = post.labelSlugs?.[i] || label;
      tagSlugs.set(slug, (tagSlugs.get(slug) || 0) + 1);
    });
  }

  push('categories/index.html', { kind: 'categories' });
  push('tags/index.html', { kind: 'tags' });
  for (const [slug, count] of catSlugs) {
    addPaged(
      (page) => ({ kind: 'category', slug, page }),
      (page) =>
        page === 1
          ? `categories/${encodeURIComponent(slug)}/index.html`
          : `categories/${encodeURIComponent(slug)}/page/${page}/index.html`,
      count,
    );
  }
  for (const [slug, count] of tagSlugs) {
    addPaged(
      (page) => ({ kind: 'tag', slug, page }),
      (page) =>
        page === 1
          ? `tags/${encodeURIComponent(slug)}/index.html`
          : `tags/${encodeURIComponent(slug)}/page/${page}/index.html`,
      count,
    );
  }

  push('archive/index.html', { kind: 'archive' });
  push('friends/index.html', { kind: 'friends' });
  push('about/index.html', { kind: 'about' });
  push('404.html', { kind: 'notFound' });
  for (const post of posts) {
    push(`posts/${encodeURIComponent(post.id)}.html`, { kind: 'post', id: post.id });
  }
  return result;
}

export function paginate<T>(items: T[], page: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((current - 1) * size, current * size),
    current,
    totalPages,
    total: items.length,
  };
}

export function formatDate(value: string, timezoneOffset = '+08:00') {
  let date = String(value || '');
  const offset = /^(\+|-)(\d{2}):(\d{2})$/.exec(timezoneOffset || '+08:00');
  if (date.includes('T') && offset && Number.isFinite(Date.parse(date))) {
    const minutes = (Number(offset[2]) * 60 + Number(offset[3])) * (offset[1] === '-' ? -1 : 1);
    date = new Date(Date.parse(date) + minutes * 60_000).toISOString();
  }
  const [year = '', month = '', day = ''] = date.slice(0, 10).split('-');
  return {
    year,
    month,
    day,
    iso: `${year}-${month}-${day}`,
    short: `${year}-${month}-${day}`,
    zh: `${year}年${Number(month)}月${Number(day)}日`,
  };
}

export interface TaxonomyGroup {
  description?: string;
  slug: string;
  name: string;
  posts: Post[];
}

export function taxonomies(posts: Post[], type: 'categories' | 'tags'): TaxonomyGroup[] {
  const groups = new Map<string, TaxonomyGroup>();
  for (const post of posts) {
    const pairs =
      type === 'tags'
        ? (post.labels || []).map((label, i) => [post.labelSlugs?.[i] || label, label])
        : post.category
          ? [[post.categorySlug || post.category, post.category]]
          : [];
    for (const [slug, name] of pairs) {
      if (!groups.has(slug)) groups.set(slug, { slug, name, posts: [] });
      const group = groups.get(slug)!;
      if (type === 'categories' && post.categoryDescription) {
        group.description ??= post.categoryDescription;
      }
      group.posts.push(post);
    }
  }
  return [...groups.values()].sort(
    (a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name, 'zh-CN'),
  );
}
