import { describe, expect, it } from 'vitest';
import { filterPosts } from './PostSearch';
import type { Post } from '../types/blog';

const make = (id: string, title: string, labels: string[], text = ''): Post => ({
  id,
  title,
  author: 'A',
  date: '2026-01-01T00:00:00.000Z',
  updated: '2026-01-01T00:00:00.000Z',
  labels,
  labelSlugs: labels,
  category: '',
  categorySlug: '',
  excerpt: '',
  html: '',
  text,
  toc: [],
  readingMinutes: 1,
});

describe('PostSearch filter', () => {
  it('ranks title hits above label and body hits and requires all terms', () => {
    const list = [
      make('1', '游戏入坑指南', ['AI', '游戏'], '新手教程'),
      make('2', '游戏 AI 工具', ['工具'], '其他'),
      make('3', '无关内容', [], '游戏 AI'),
    ];
    const hits = filterPosts(list, '游戏 AI');
    expect(hits.map((h) => h.id)).toEqual(['2', '1', '3']);
  });
  it('handles NFKC and case normalization and empty queries', () => {
    expect(filterPosts([make('1', 'Hello', [])], '')).toEqual([]);
    expect(filterPosts([make('1', 'Ｈｅｌｌｏ', [])], 'hello')).toHaveLength(1);
  });
});
