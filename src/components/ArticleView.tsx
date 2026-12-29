import { getPageScroller } from '../hooks/useRouter';
import { PageBanner } from './PageBanner';
import { useEffect, useRef, type MouseEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import type { BlogConfig, Post, ResolvedTheme } from '../types/blog';
import { formatDate } from '../lib/routes';
import { useFeedback } from './FeedbackProvider';
import { GiscusComments } from './GiscusComments';

interface ArticleViewProps {
  post: Post;
  newer?: Post;
  older?: Post;
  config: BlogConfig;
  theme: ResolvedTheme;
  onNavigateRoute: (href: string) => void;
  onSelectPost: (id: string) => void;
}

export function ArticleView({
  post,
  newer,
  older,
  config,
  theme,
  onNavigateRoute,
  onSelectPost,
}: ArticleViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { notify } = useFeedback();
  const tz = config.build?.timezoneOffset || '+08:00';
  const date = formatDate(post.date, tz);
  const updated = formatDate(post.updated || post.date, tz);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const onScroll = () => {
      const btn = document.querySelector('.article-scroll-top');
      if (btn) btn.classList.toggle('is-visible', (getPageScroller()?.scrollTop ?? 0) > 360);
    };
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
    };
  }, [post.id]);

  const handleBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const copyButton = target.closest<HTMLButtonElement>('.code-copy');
    if (copyButton) {
      event.preventDefault();
      const host = copyButton.closest('figure, div, pre');
      const code = host?.querySelector('code') || host?.querySelector('pre');
      const text = code?.textContent || '';
      navigator.clipboard
        ?.writeText(text)
        .then(() => {
          copyButton.dataset.copied = 'true';

          notify('代码已复制到剪贴板', 'success');
          window.setTimeout(() => {
            copyButton.dataset.copied = 'false';
          }, 1800);
        })
        .catch(() => notify('复制失败，请手动选择代码。', 'error'));
      return;
    }
    const anchor = target.closest<HTMLAnchorElement>('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('#')) {
      event.preventDefault();
      document
        .getElementById(decodeURIComponent(href.slice(1)))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      !anchor.target &&
      (href.startsWith('/') || (!href.includes('://') && !href.startsWith('mailto:')))
    ) {
      const url = new URL(anchor.href, window.location.href);
      if (url.origin === window.location.origin) {
        event.preventDefault();
        onNavigateRoute(url.pathname);
      }
    }
  };

  return (
    <div className="conversation article-conversation">
      <div className="conversation-scroll" ref={scrollRef}>
        <div className="conversation-column">
          <article className="article-document">
            <PageBanner
              art="post"
              postId={post.id}
              site={config.site.name}
              section="文章"
              title={post.title}
            >
              <div className="article-header-meta">
                <time key={date.iso} className="page-content-enter" dateTime={date.iso}>
                  {date.zh}
                </time>
                <span className="meta-sep" aria-hidden="true">
                  ·
                </span>
                <span>{post.author || config.site.author}</span>
                <span className="meta-sep" aria-hidden="true">
                  ·
                </span>
                <span key={post.readingMinutes} className="inline-flex-center page-content-enter">
                  <Clock size={13} /> 阅读约 {post.readingMinutes} 分钟
                </span>
              </div>
              <div className="article-badges">
                {post.category ? (
                  <span
                    key={post.category}
                    className="article-badge badge-strong page-content-enter"
                  >
                    {post.category}
                  </span>
                ) : null}
                {post.labels.map((label) => (
                  <span key={label} className="article-badge page-content-enter">
                    {label}
                  </span>
                ))}
              </div>
            </PageBanner>
            <div
              key={post.id}
              className="markdown-body page-content-enter"
              data-article-prose
              onClick={handleBodyClick}
              dangerouslySetInnerHTML={{ __html: post.html || '' }}
            />
          </article>
          <footer className="article-footer">
            <div className="article-footer-row">
              <p className="article-updated">最后更新于 {updated.zh}</p>
            </div>
            {newer || older ? (
              <nav className="post-siblings" aria-label="相邻文章">
                {older ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    className="sibling-item"
                    onClick={() => onSelectPost(older.id)}
                  >
                    <small>
                      <ArrowLeft size={12} /> 较早一篇
                    </small>
                    <strong>{older.title}</strong>
                  </motion.button>
                ) : null}
                {newer ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    className="sibling-item is-next"
                    onClick={() => onSelectPost(newer.id)}
                  >
                    <small>
                      较新一篇 <ArrowRight size={12} />
                    </small>
                    <strong>{newer.title}</strong>
                  </motion.button>
                ) : null}
              </nav>
            ) : null}
            <GiscusComments post={post} config={config} theme={theme} />
            <p className="article-legal-line">
              © {config.site.author} · {config.site.name}
            </p>
          </footer>
        </div>
      </div>
      <button
        type="button"
        className="scroll-to-bottom article-scroll-top"
        aria-label="回到文章顶部"
        title="回到文章顶部"
        onClick={() => getPageScroller()?.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowDown size={18} className="rotate-180" />
      </button>
    </div>
  );
}
