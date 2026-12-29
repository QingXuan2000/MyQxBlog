import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { Post } from '../types/blog';
import { formatDate } from '../lib/routes';

interface PostSearchProps {
  value: string;
  onChange: (value: string) => void;
  posts: Post[];
  timezoneOffset: string;
  onSelect: (postId: string) => void;
}

export function filterPosts(posts: Post[], value: string): Post[] {
  const terms = value.normalize('NFKC').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return posts
    .map((post) => {
      const normField = (v: string) => v.normalize('NFKC').toLocaleLowerCase('zh-CN');
      const title = normField(post.title);
      const labels = normField(post.labels.join(' '));
      const excerpt = normField(post.excerpt || '');
      const text = normField(post.text || '');
      let score = 0;
      for (const term of terms) {
        const t = term;
        if (title === t) score += 30;
        else if (title.includes(t)) score += 12;
        else if (labels.includes(t)) score += 7;
        else if (excerpt.includes(t)) score += 4;
        else if (text.includes(t)) score += 1;
        else return null;
      }
      return { post, score };
    })
    .filter((item): item is { post: Post; score: number } => item !== null)
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .map((item) => item.post);
}

export function PostSearch({ value, onChange, posts, timezoneOffset, onSelect }: PostSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [composing, setComposing] = useState(false);

  const results = useMemo(() => filterPosts(posts, value).slice(0, 24), [posts, value]);
  const showResults = open && value.trim().length > 0;

  const select = (post: Post) => {
    onSelect(post.id);
    onChange('');
    setOpen(false);
    inputRef.current?.blur();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div
      className="bot-search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label className="topbar-search">
        <Search size={15} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={showResults ? 'post-search-results' : undefined}
          aria-activedescendant={
            showResults && results[activeIndex] ? 'post-search-result-' + activeIndex : undefined
          }
          value={value}
          onFocus={() => setOpen(true)}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(event) => {
            onChange(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (composing || event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            } else if (
              showResults &&
              results.length &&
              (event.key === 'ArrowDown' || event.key === 'ArrowUp')
            ) {
              event.preventDefault();
              setActiveIndex(
                (index) =>
                  (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length,
              );
            } else if (event.key === 'Enter' && showResults && results[activeIndex]) {
              event.preventDefault();
              select(results[activeIndex]);
            }
          }}
          placeholder="搜索文章（Ctrl+K）"
          aria-label="搜索文章"
        />
      </label>
      {showResults ? (
        <div className="g2-search-frame">
          <div
            className="bot-search-popup"
            id="post-search-results"
            role="listbox"
            aria-label="文章搜索结果"
          >
            {results.length ? (
              results.map((post, index) => (
                <button
                  key={post.id}
                  id={'post-search-result-' + index}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  className="bot-search-result post-search-result"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(post)}
                >
                  <span className="post-search-dot" aria-hidden="true" />
                  <span className="bot-search-name">{post.title}</span>
                  <small>{post.category || formatDate(post.date, timezoneOffset).short}</small>
                </button>
              ))
            ) : (
              <p className="bot-search-empty" role="status">
                没有匹配「{value.trim()}」的文章
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
