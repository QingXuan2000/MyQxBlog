import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { loadConfig, loadSyncConfig } from './config.js';
import { syncDiscussions } from '../content/github.js';
import { loadPosts } from '../content/posts.js';

let root;
const save = (name, data) =>
  writeFile(path.join(root, 'config', name + '.json'), JSON.stringify(data));

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'qxblog-config-'));
  await mkdir(path.join(root, 'config'));
  await save('site', { url: 'https://example.org/blog/', author: 'Writer' });
  await save('layout', { navigation: [{ page: 'about', label: 'Profile' }] });
});
afterEach(() => rm(root, { recursive: true, force: true }));

it('merges partial themes and keeps sync settings out of page data', async () => {
  await save('sync', { allowedAuthor: 'PrivateLogin' });
  await save('comments', { enable: false, giscus: { theme: { dark: 'custom' } } });
  const config = await loadConfig(root);
  expect(config.basePath).toBe('/blog/');
  expect(config.navigation).toEqual([{ page: 'about', label: 'Profile' }]);
  expect(config.comment.enable).toBe(false);
  expect(config.comment.giscus.theme).toEqual({
    light: 'assets/styles/comments-light.css',
    dark: 'custom',
  });
  expect(JSON.stringify(config)).not.toContain('PrivateLogin');
  expect((await loadConfig(root, { basePath: '/' })).site.url).toBe('https://example.org');
});

it('rejects duplicate routes and missing sync authorization', async () => {
  await save('layout', { navigation: Array(2).fill({ page: 'home', label: 'Home' }) });
  await expect(loadConfig(root)).rejects.toThrow(/duplicate/);
  await expect(loadSyncConfig(root)).rejects.toThrow(/sync.json/);
});

it('uses the GitHub login for filtering and the site author for attribution', async () => {
  await save('sync', { allowedAuthor: 'Publisher', startId: 10 });
  const nodes = ['Publisher', 'Writer'].map((login, i) => ({
    number: i + 2,
    author: { login },
    title: 'Post',
    body: 'Example',
    labels: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    isClosed: false,
  }));
  await syncDiscussions({
    root,
    env: { GITHUB_REPOSITORY: 'example/blog', GH_TOKEN: 'fixture' },
    fetchImpl: async () =>
      Response.json({
        data: { repository: { discussions: { nodes, pageInfo: { hasNextPage: false } } } },
      }),
  });
  expect(await loadPosts({ root })).toMatchObject([{ id: '11', author: 'Writer' }]);
});
