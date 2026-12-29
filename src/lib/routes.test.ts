import { describe, expect, it } from 'vitest';
import { enumerateStaticPages, parseRoute, routeHref, paginate, taxonomies } from './routes';
import type { Post } from '../types/blog';

const posts: Post[] = [
  {
    id: '2',
    title: '第二篇',
    author: 'A',
    date: '2026-02-01T00:00:00.000Z',
    updated: '2026-02-01T00:00:00.000Z',
    labels: ['AI', '教程'],
    labelSlugs: ['ai', '教程'],
    category: '技术',
    categorySlug: 'tech',
    excerpt: '',
    html: '<p>b</p>',
    text: 'b',
    toc: [],
    readingMinutes: 1,
  },
  {
    id: '1',
    title: '第一篇',
    author: 'A',
    date: '2026-01-01T00:00:00.000Z',
    updated: '2026-01-01T00:00:00.000Z',
    labels: ['AI'],
    labelSlugs: ['ai'],
    category: '生活',
    categorySlug: 'life',
    excerpt: '',
    html: '<p>a</p>',
    text: 'a',
    toc: [],
    readingMinutes: 1,
  },
];

describe('blog routes', () => {
  it('uses the first available discussion description only for categories', () => {
    const sample = [posts[0], { ...posts[0], id: '3', categoryDescription: '技术分享' }];
    expect(taxonomies(sample, 'categories')[0].description).toBe('技术分享');
    expect(taxonomies(sample, 'tags')[0].description).toBeUndefined();
    expect(taxonomies(posts, 'categories')[0].description).toBeUndefined();
  });
  it('parses static and dynamic blog paths with basePath prefix', () => {
    expect(parseRoute('/', '/')).toEqual({ kind: 'home' });
    expect(parseRoute('/blog/index.html', '/blog/')).toEqual({ kind: 'home' });
    expect(parseRoute('/blog/posts/1.html', '/blog/')).toEqual({ kind: 'post', id: '1' });
    expect(parseRoute('/articles/page/3/index.html', '/')).toEqual({ kind: 'articles', page: 3 });
    expect(parseRoute('/tags/AI/page/2/index.html', '/')).toEqual({
      kind: 'tag',
      slug: 'AI',
      page: 2,
    });
    expect(parseRoute('/categories/%E6%8A%80%E6%9C%AF/index.html', '/')).toEqual({
      kind: 'category',
      slug: '技术',
      page: 1,
    });
  });

  it('round-trips routeHref and parseRoute for every generated static page', () => {
    const pages = enumerateStaticPages(posts, {
      basePath: '/',
      build: { maxArticlesPerPage: 1, timezoneOffset: '+08:00' },
    } as any);
    expect(pages.some((p) => p.path === 'articles/page/2/index.html')).toBe(true);
    expect(pages.some((p) => p.path === '404.html')).toBe(true);
    for (const page of pages) {
      const route = parseRoute(`/${page.path}`, '/');
      if (route.kind !== 'notFound') {
        expect(routeHref(route, '/')).toBe(`/${page.path}`);
      }
    }
  });

  it('paginates within bounds and aggregates taxonomies', () => {
    const page2 = paginate([1, 2, 3, 4, 5], 2, 2);
    expect(page2).toEqual({ items: [3, 4], current: 2, totalPages: 3, total: 5 });
    expect(paginate([1, 2], 99, 2).current).toBe(1);
    const tags = taxonomies(posts, 'tags');
    expect(tags.find((t) => t.slug === 'ai')?.posts).toHaveLength(2);
  });
});
