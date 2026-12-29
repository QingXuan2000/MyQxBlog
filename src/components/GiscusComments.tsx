import { useEffect, useRef } from 'react';
import type { BlogConfig, Post, ResolvedTheme } from '../types/blog';

interface GiscusCommentsProps {
  post: Post;
  config: BlogConfig;
  theme: ResolvedTheme;
}

export function GiscusComments({ post, config, theme }: GiscusCommentsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const giscus = config.comment?.giscus || {};
  const enabled = Boolean(config.comment?.enable ?? true) && post.comment !== false;
  const ready = Boolean(giscus.repo && giscus.repoId && giscus.categoryId);

  const resolveThemeUrl = (val: string | undefined, fallbackRel: string) => {
    const raw = val || fallbackRel;
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.endsWith('.css') || raw.startsWith('/') || raw.startsWith('./')) {
      const base = `${config.site.url.replace(/\/$/, '')}/`;
      return new URL(`${config.basePath}${raw.replace(/^\//, '')}`, base).href;
    }
    return raw;
  };

  const themeSetting =
    typeof giscus.theme === 'string'
      ? { light: giscus.theme, dark: giscus.theme }
      : giscus.theme || {};
  const lightUrl = resolveThemeUrl(
    themeSetting.light,
    `${config.basePath}assets/styles/comments-light.css`,
  );
  const darkUrl = resolveThemeUrl(
    themeSetting.dark,
    `${config.basePath}assets/styles/comments-dark.css`,
  );
  const currentTheme = theme === 'dark' ? darkUrl : lightUrl;

  useEffect(() => {
    const iframe = document.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: currentTheme } } },
      'https://giscus.app',
    );
  }, [currentTheme]);

  useEffect(() => {
    if (!enabled || !ready || !containerRef.current) return;
    const target = containerRef.current;
    let mapping = String(giscus.mapping || 'number');
    let term = '';
    if (mapping === 'number') {
      const num = post.sourceDiscussionNumber;
      if (num !== undefined && num !== null) term = String(num);
      else mapping = 'pathname';
    } else if (mapping === 'title' || mapping === 'specific') {
      term = post.title;
    }

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.repo = String(giscus.repo || '');
    script.dataset.repoId = String(giscus.repoId || '');
    script.dataset.category = String(giscus.category || '');
    script.dataset.categoryId = String(giscus.categoryId || '');
    script.dataset.mapping = mapping;
    if (term) script.dataset.term = term;
    script.dataset.strict = String(giscus.strict || '0');
    script.dataset.reactionsEnabled = String(giscus.reactionsEnabled || '1');
    script.dataset.emitMetadata = String(giscus.emitMetadata || '0');
    script.dataset.inputPosition = String(giscus.inputPosition || 'top');
    script.dataset.theme = currentTheme;
    script.dataset.lang = String(giscus.lang || 'zh-CN');
    script.dataset.loading = String(giscus.loading || 'lazy');
    target.appendChild(script);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://giscus.app' || !event.data?.giscus) return;
      const iframe = document.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
      iframe?.contentWindow?.postMessage(
        { giscus: { setConfig: { theme: currentTheme } } },
        'https://giscus.app',
      );
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      target.replaceChildren();
    };
  }, [post.id, enabled, ready]);

  if (!enabled) return null;
  return (
    <section className="comments-section" id="comments" aria-label="评论区">
      <div className="comments-heading">
        <h2>讨论与留言</h2>
        <p>欢迎在下方交流想法与反馈。</p>
      </div>
      {ready ? (
        <div ref={containerRef} className="giscus-mount" />
      ) : (
        <div className="conversation-error">
          <p>评论服务尚未配置完整，暂时无法加载留言。</p>
          {post.discussionUrl ? (
            <a
              className="button button-secondary button-sm"
              href={post.discussionUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              前往 GitHub 讨论页
            </a>
          ) : null}
        </div>
      )}
    </section>
  );
}
