import { PostRelief } from './PostRelief';
import { useState } from 'react';
import { PageBanner } from './PageBanner';
import { BannerSky } from './BannerSky';
import { motion } from 'motion/react';
import { ChevronDown, FolderOpen, Hash, Search, SearchX, X } from 'lucide-react';
import type { BlogConfig, Post, Route } from '../types/blog';
import { formatDate, paginate, routeHref, taxonomies, type TaxonomyGroup } from '../lib/routes';
import { Spotlight } from './Spotlight';

interface CollectionViewProps {
  route: Route;
  posts: Post[];
  config: BlogConfig;
  onNavigate: (route: Route) => void;
  onSelectPost: (id: string) => void;
}

function TopicIndex({
  groups,
  isTags,
  selected,
  onChange,
}: {
  groups: TaxonomyGroup[];
  isTags: boolean;
  selected?: TaxonomyGroup;
  onChange: (slug?: string) => void;
}) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = isTags
    ? groups.filter((group) => group.name.toLowerCase().includes(term))
    : groups;
  return (
    <section className="topic-index">
      <div className="topic-heading page-content-enter">
        <h2>{isTags ? '全部标签' : '文章分类'}</h2>
        {isTags && (
          <label className="topic-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="搜索标签"
              placeholder="搜索标签"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
      </div>
      <div className={isTags ? 'topic-tags' : 'topic-cards'}>
        {matches.map((group) => {
          const active = selected?.slug === group.slug;
          return (
            <button
              className="page-content-enter"
              key={group.slug}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : group.slug)}
            >
              {!isTags && <Spotlight size={240} />}
              {!isTags && (
                <span className="topic-sky" aria-hidden="true">
                  <BannerSky />
                </span>
              )}
              {isTags ? <Hash size={13} /> : <FolderOpen size={19} />}
              <span className={isTags ? undefined : 'post-row-title-text'}>{group.name}</span>
              <small>
                {group.posts.length}
                {!isTags && ' 篇'}
              </small>
              {!isTags && (
                <span className="topic-description post-row-desc">{group.posts[0]?.title}</span>
              )}
            </button>
          );
        })}
      </div>
      {!matches.length && (
        <p className="topic-empty" role="status">
          {term ? '没有匹配的标签' : isTags ? '暂无标签' : '暂无分类'}
          {term && (
            <button type="button" onClick={() => setQuery('')}>
              清空搜索
            </button>
          )}
        </p>
      )}
      <div className="topic-heading topic-results">
        <h2 key={selected?.slug} className="page-content-enter">
          {selected ? selected.name : '全部文章'}
        </h2>
        {selected && (
          <button type="button" onClick={() => onChange()}>
            <X size={14} />
            清除筛选
          </button>
        )}
      </div>
    </section>
  );
}

export function CollectionView({
  route,
  posts,
  config,
  onNavigate,
  onSelectPost,
}: CollectionViewProps) {
  const tz = config.build?.timezoneOffset || '+08:00';
  const size = config.build?.maxArticlesPerPage || 20;
  const allCategories = taxonomies(posts, 'categories');
  const allTags = taxonomies(posts, 'tags');

  if (
    route.kind === 'categories' ||
    route.kind === 'category' ||
    route.kind === 'tags' ||
    route.kind === 'tag'
  ) {
    const isTags = route.kind === 'tags' || route.kind === 'tag';
    const groups = isTags ? allTags : allCategories;
    const selectedSlug = route.kind === 'category' || route.kind === 'tag' ? route.slug : undefined;
    const currentGroup = groups.find((g) => g.slug === selectedSlug);
    const sourcePosts = currentGroup ? currentGroup.posts : posts;
    const paged = paginate(sourcePosts, 'page' in route ? route.page : 1, size);

    return (
      <div className="collection-view">
        <div className="collection-scroll">
          <div className="collection-inner">
            <PageBanner
              site={config.site.name}
              art={isTags ? 'tags' : 'categories'}
              section={isTags ? '标签索引' : '分类索引'}
              title={isTags ? '按标签浏览' : '按分类浏览'}
            >
              <p key={selectedSlug} className="page-content-enter">
                {currentGroup
                  ? '「' + currentGroup.name + '」下共 ' + sourcePosts.length + ' 篇文章。'
                  : '共 ' +
                    groups.length +
                    ' 个' +
                    (isTags ? '标签' : '分类') +
                    ' · ' +
                    posts.length +
                    ' 篇文章'}
              </p>
            </PageBanner>
            <TopicIndex
              key={isTags ? 'tags' : 'categories'}
              groups={groups}
              isTags={isTags}
              selected={currentGroup}
              onChange={(slug) =>
                onNavigate(
                  slug === undefined
                    ? { kind: isTags ? 'tags' : 'categories' }
                    : { kind: isTags ? 'tag' : 'category', slug, page: 1 },
                )
              }
            />
            <div key="results" className="collection-panel">
              <PostRows posts={paged.items} tz={tz} onSelect={onSelectPost} />
              <PaginationBar
                current={paged.current}
                totalPages={paged.totalPages}
                onGo={(page) => {
                  if (!selectedSlug) {
                    onNavigate({ kind: 'articles', page });
                    return;
                  }
                  onNavigate(
                    isTags
                      ? { kind: 'tag', slug: selectedSlug, page }
                      : { kind: 'category', slug: selectedSlug, page },
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (route.kind === 'archive') {
    const years = new Map<string, Map<string, Post[]>>();
    for (const post of posts) {
      const d = formatDate(post.date, tz);
      if (!years.has(d.year)) years.set(d.year, new Map());
      const months = years.get(d.year)!;
      if (!months.has(d.month)) months.set(d.month, []);
      months.get(d.month)!.push(post);
    }
    const sortedYears = [...years.entries()].sort(([a], [b]) => b.localeCompare(a));
    return (
      <div className="collection-view">
        <div className="collection-scroll">
          <div className="collection-inner">
            <PageBanner site={config.site.name} art="archive" section="时间归档" title="按时间回顾">
              <p className="page-content-enter">共 {posts.length} 篇文章，按发布时间倒序排列。</p>
            </PageBanner>
            <div className="archive-groups page-content-enter">
              {!posts.length && <p className="collection-empty page-content-enter">暂无文章</p>}
              {sortedYears.map(([year, months]) => (
                <section key={year} className="archive-year">
                  <h2>
                    {year}
                    <small>
                      {[...months.values()].reduce((n, items) => n + items.length, 0)} 篇文章
                    </small>
                  </h2>
                  {[...months.entries()]
                    .sort(([a], [b]) => b.localeCompare(a))
                    .map(([month, items]) => (
                      <details key={month} className="archive-month" open>
                        <summary>
                          <span>{Number(month)} 月</span>
                          <small>{items.length} 篇</small>
                          <ChevronDown size={16} aria-hidden="true" />
                        </summary>
                        <PostRows
                          posts={items}
                          tz={tz}
                          onSelect={onSelectPost}
                          compact
                          linkProps={(target) => ({
                            href: routeHref(target, config.basePath),
                            onClick: (event) => {
                              event.stopPropagation();
                              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                                return;
                              event.preventDefault();
                              if (target.kind === 'post') onSelectPost(target.id);
                            },
                          })}
                        />
                      </details>
                    ))}
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const paged = paginate(posts, route.kind === 'articles' ? route.page : 1, size);
  const { current, totalPages, total } = paged;
  return (
    <div className="collection-view">
      <div className="collection-scroll">
        <div className="collection-inner">
          <PageBanner site={config.site.name} art="articles" section="全部文章" title="文章列表">
            <p>
              共 {total} 篇 · 第{' '}
              <span className="page-content-enter" key={current}>
                {current}
              </span>{' '}
              / {totalPages} 页
            </p>
          </PageBanner>
          <div key="results" className="collection-panel">
            <PostRows posts={paged.items} tz={tz} onSelect={onSelectPost} />
            <PaginationBar
              current={current}
              totalPages={totalPages}
              onGo={(page) => onNavigate({ kind: 'articles', page })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TaxonomyTabs({
  groups,
  selectedSlug,
  onChange,
  isTags = false,
}: {
  groups: ReturnType<typeof taxonomies>;
  selectedSlug?: string;
  onChange: (slug: string | undefined) => void;
  isTags?: boolean;
}) {
  return (
    <div className="taxonomy-bar">
      <div
        className="settings-page-tabs taxonomy-tabs"
        role="group"
        aria-label={isTags ? '标签筛选' : '分类筛选'}
      >
        <button type="button" aria-pressed={!selectedSlug} onClick={() => onChange(undefined)}>
          {selectedSlug === undefined ? (
            <motion.span
              className="bot-tab-indicator"
              layoutId="taxonomy-active-tab"
              transition={{ type: 'spring', stiffness: 430, damping: 35 }}
            />
          ) : null}
          全部
        </button>
        {groups.map((group) => {
          const active = selectedSlug === group.slug;
          return (
            <button
              className="page-content-enter"
              key={group.slug}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(group.slug)}
            >
              {active ? (
                <motion.span
                  className="bot-tab-indicator"
                  layoutId="taxonomy-active-tab"
                  transition={{ type: 'spring', stiffness: 430, damping: 35 }}
                />
              ) : null}
              {group.name}
              <span className="tab-count">{group.posts.length}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PostRows({
  posts,
  tz,
  onSelect,
  linkProps,
  compact = false,
}: {
  posts: Post[];
  tz: string;
  onSelect: (id: string) => void;
  linkProps?: (route: Route) => React.AnchorHTMLAttributes<HTMLAnchorElement>;
  compact?: boolean;
}) {
  if (!posts.length) {
    return (
      <div className="collection-empty page-content-enter">
        <SearchX size={28} />
        <p>暂无符合条件的文章</p>
      </div>
    );
  }
  return (
    <div className="settings-section-content post-rows-panel">
      {posts.map((post) => {
        const date = formatDate(post.date, tz);
        return (
          <div
            key={post.id}
            role="group"
            className="post-row-item settings-row page-content-enter"
            onClick={() => onSelect(post.id)}
          >
            <Spotlight size={240} />
            {!compact && <PostRelief id={post.id} />}
            <div className="settings-row-copy post-row-copy">
              {linkProps ? (
                <a
                  className="post-title-btn settings-row-title post-row-title-text"
                  {...linkProps({ kind: 'post', id: post.id })}
                >
                  {post.title}
                </a>
              ) : (
                <button
                  type="button"
                  className="post-title-btn settings-row-title post-row-title-text"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(post.id);
                  }}
                >
                  {post.title}
                </button>
              )}
              {!compact && post.excerpt ? (
                <span className="settings-row-description post-row-desc">{post.excerpt}</span>
              ) : null}
              {!compact && (
                <span className="post-row-tags-line">
                  {post.category &&
                    (linkProps ? (
                      <a
                        className="tag-pill"
                        {...linkProps({
                          kind: 'category',
                          slug: post.categorySlug || post.category,
                          page: 1,
                        })}
                      >
                        {post.category}
                      </a>
                    ) : (
                      <span className="tag-pill">{post.category}</span>
                    ))}
                  {post.labels.map((label, i) => (
                    <span key={label + '-' + i} className="tag-pill subtle">
                      {label}
                    </span>
                  ))}
                </span>
              )}
            </div>
            <div className="post-row-meta-right">
              <time dateTime={date.iso}>{date.short}</time>
              {!compact && <small>{post.readingMinutes} 分钟阅读</small>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PaginationBar({
  current,
  totalPages,
  onGo,
}: {
  current: number;
  totalPages: number;
  onGo: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="pager-row" aria-label="分页">
      <button
        type="button"
        className="button button-quiet button-sm"
        disabled={current <= 1}
        onClick={() => onGo(current - 1)}
      >
        上一页
      </button>
      <span key={current} className="pager-indicator mono-value page-content-enter">
        {current} / {totalPages}
      </span>
      <button
        type="button"
        className="button button-secondary button-sm"
        disabled={current >= totalPages}
        onClick={() => onGo(current + 1)}
      >
        下一页
      </button>
    </div>
  );
}
