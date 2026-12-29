import { PageBanner } from './components/PageBanner';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import type { BlogPayload, Post, Route } from './types/blog';
import { routeKey } from './lib/routes';
import { useTheme } from './hooks/useTheme';
import { getPageScroller, useRouter } from './hooks/useRouter';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { PostSearch } from './components/PostSearch';
import { HomeView } from './components/HomeView';
import { ArticleView } from './components/ArticleView';
import { CollectionView } from './components/CollectionView';
import { FriendsView } from './components/FriendsView';
import { AboutView } from './components/AboutView';

interface AppProps {
  payload: BlogPayload;
  initialPathname?: string;
}

function currentPostFromList(posts: Post[], id: string) {
  return posts.find((p) => p.id === id);
}

export function App({ payload, initialPathname }: AppProps) {
  const { config } = payload;
  const basePath = config.basePath || '/';
  const router = useRouter(basePath, initialPathname);
  const { route, navigate } = router;
  const theme = useTheme();

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 901px)').matches,
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 900px)');
    const closeOnMobile = () => {
      if (mobile.matches) setSidebarOpen(false);
    };
    closeOnMobile();
    mobile.addEventListener('change', closeOnMobile);
    return () => mobile.removeEventListener('change', closeOnMobile);
  }, []);

  const [posts, setPosts] = useState<Post[]>(payload.posts);
  const fullLoadedRef = useRef(false);
  const postsRef = useRef(payload.posts);
  postsRef.current = posts;

  useEffect(() => {
    setPosts(payload.posts);
    fullLoadedRef.current = false;
  }, [payload]);

  useEffect(() => {
    if (route.kind !== 'post') return;
    const current = postsRef.current.find((p) => p.id === route.id);
    if (current && current.html) return;
    let cancelled = false;
    const base = basePath === '/' ? '' : basePath.replace(/\/$/, '');
    fetch(base + '/assets/blog-data.json', { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<BlogPayload>;
      })
      .then((full) => {
        if (cancelled || fullLoadedRef.current) return;
        fullLoadedRef.current = true;
        setPosts(full.posts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [route, basePath]);

  const loadingPostBody = Boolean(
    route.kind === 'post' &&
    (!currentPostFromList(posts, route.id) || !currentPostFromList(posts, route.id)?.html),
  );
  const currentPost = useMemo(
    () => (route.kind === 'post' ? posts.find((p) => p.id === route.id) : undefined),
    [route, posts],
  );
  const postIndex = currentPost ? posts.findIndex((p) => p.id === currentPost.id) : -1;
  const newer = postIndex > 0 ? posts[postIndex - 1] : undefined;
  const older = postIndex >= 0 ? posts[postIndex + 1] : undefined;
  const aboutPost =
    route.kind === 'about' && config.about.articleTag
      ? posts.find((post) =>
          post.labels.some(
            (label) => label.toLowerCase() === config.about.articleTag!.toLowerCase(),
          ),
        )
      : undefined;
  const visiblePosts = useMemo(() => {
    const tag = config.about.articleTag?.trim().toLowerCase();
    if (!tag) return posts;
    return posts.filter((post) => !post.labels.some((label) => label.toLowerCase() === tag));
  }, [posts, config.about.articleTag]);

  useEffect(() => {
    const siteTitle = config.site.title || config.site.name;
    let label: string | undefined;
    let description = config.site.description || '';
    if (route.kind === 'post' && currentPost) {
      label = currentPost.title;
      description = currentPost.excerpt || description;
    } else if (route.kind === 'articles')
      label = route.page > 1 ? '文章 · 第 ' + route.page + ' 页' : '文章';
    else if (route.kind === 'categories') label = '分类';
    else if (route.kind === 'category') {
      label =
        posts.find((p) => (p.categorySlug || p.category) === route.slug)?.category || route.slug;
    } else if (route.kind === 'tags') label = '标签';
    else if (route.kind === 'tag') {
      const found = posts.find((p) => (p.labelSlugs || []).includes(route.slug));
      label = found ? found.labels[found.labelSlugs.indexOf(route.slug)] || route.slug : route.slug;
    } else if (route.kind === 'archive') label = '归档';
    else if (route.kind === 'friends') label = '朋友';
    else if (route.kind === 'about') label = '关于';
    else if (route.kind === 'notFound') label = '页面未找到';

    document.title = label ? label + ' · ' + siteTitle : siteTitle + ' · ' + config.site.author;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [route, currentPost, config, posts]);

  const handleSelectPost = useCallback(
    (postId: string) => {
      navigate({ kind: 'post', id: postId });
      if (!window.matchMedia('(min-width: 901px)').matches) setSidebarOpen(false);
    },
    [navigate],
  );

  const handleNavigate = useCallback(
    (next: Route) => {
      navigate(next);
      if (!window.matchMedia('(min-width: 901px)').matches) setSidebarOpen(false);
    },
    [navigate],
  );

  const handleUrlNavigate = useCallback((href: string) => navigate(href), [navigate]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && window.matchMedia('(max-width: 900px)').matches) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Preserve the filter controls and scroll position when switching groups.
  const section =
    route.kind === 'category' ? 'categories' : route.kind === 'tag' ? 'tags' : route.kind;
  const page = 'page' in route ? route.page : 1;
  const previousList = useRef({ section, page });
  useLayoutEffect(() => {
    const sameList = previousList.current.section === section && previousList.current.page === page;
    previousList.current = { section, page };
    if (loadingPostBody) return;
    const pane = getPageScroller();
    if (!pane) return;
    if (router.restoreTop !== undefined) {
      pane.scrollTop = router.restoreTop;
    } else if (route.kind === 'post' && router.hash) {
      document
        .getElementById(decodeURIComponent(router.hash.slice(1)))
        ?.scrollIntoView({ block: 'start' });
    } else if (!sameList || route.kind === 'post') {
      pane.scrollTop = 0;
    }
  }, [routeKey(route), router.hash, router.restoreTop, loadingPostBody]);

  let mainContent: ReactNode;
  if (route.kind === 'post') {
    mainContent =
      currentPost && currentPost.html ? (
        <ArticleView
          post={currentPost}
          newer={newer}
          older={older}
          config={config}
          theme={theme.resolved}
          onNavigateRoute={handleUrlNavigate}
          onSelectPost={handleSelectPost}
        />
      ) : loadingPostBody ? (
        <ArticleLoadingView />
      ) : (
        <NotFoundView site={config.site.name} onHome={() => handleNavigate({ kind: 'home' })} />
      );
  } else if (route.kind === 'home') {
    mainContent = (
      <HomeView
        config={config}
        posts={visiblePosts}
        onSelectPost={handleSelectPost}
        onNavigate={handleNavigate}
      />
    );
  } else if (route.kind === 'friends') {
    mainContent = <FriendsView config={config} />;
  } else if (route.kind === 'about' && aboutPost?.html) {
    mainContent = (
      <ArticleView
        post={aboutPost}
        config={config}
        theme={theme.resolved}
        onNavigateRoute={handleUrlNavigate}
        onSelectPost={handleSelectPost}
      />
    );
  } else if (route.kind === 'about') {
    mainContent = <AboutView config={config} />;
  } else if (route.kind === 'notFound') {
    mainContent = (
      <NotFoundView site={config.site.name} onHome={() => handleNavigate({ kind: 'home' })} />
    );
  } else {
    mainContent = (
      <CollectionView
        route={route}
        posts={visiblePosts}
        config={config}
        onNavigate={handleNavigate}
        onSelectPost={handleSelectPost}
      />
    );
  }

  return (
    <div className={'app-shell' + (sidebarOpen ? '' : ' sidebar-collapsed')}>
      <Sidebar
        open={sidebarOpen}
        route={route}
        siteName={config.site.name}
        navigation={config.navigation}
        footerContent={config.footerContent}
        basePath={basePath}
        onClose={() => setSidebarOpen(false)}
        onNavigate={navigate}
      />
      <button
        className="sidebar-backdrop"
        type="button"
        aria-label="关闭文章选择器"
        tabIndex={sidebarOpen ? 0 : -1}
        onClick={() => setSidebarOpen(false)}
      />
      <div className="app-stage">
        <TopBar
          search={
            <PostSearch
              value={searchQuery}
              onChange={setSearchQuery}
              posts={visiblePosts}
              timezoneOffset={config.build?.timezoneOffset || '+08:00'}
              onSelect={handleSelectPost}
            />
          }
          sidebarOpen={sidebarOpen}
          themePreference={theme.preference}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onSelectTheme={theme.selectTheme}
        />
        <div className="app-workspace">
          <main className="main-pane">{mainContent}</main>
        </div>
      </div>
    </div>
  );
}

function NotFoundView({ site, onHome }: { site: string; onHome: () => void }) {
  return (
    <div className="collection-view">
      <div className="collection-scroll">
        <div className="collection-inner">
          <PageBanner site={site} art="missing" section="404" title="找不到这个页面">
            <p>链接可能已经失效，或者文章已被移动。</p>
          </PageBanner>
        </div>
        <div className="gate-actions">
          <button type="button" className="button button-primary button-lg" onClick={onHome}>
            <Home size={15} /> 回到工作台首页
          </button>
          <button
            type="button"
            className="button button-secondary button-lg"
            onClick={() => window.history.back()}
          >
            <ArrowLeft size={15} /> 返回上一页
          </button>
        </div>
      </div>
    </div>
  );
}

function ArticleLoadingView() {
  return (
    <div className="collection-view">
      <div className="conversation-scroll">
        <div className="conversation-column conversation-loading-skeleton">
          <div className="skeleton-line skeleton-meta" />
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-short" />
        </div>
      </div>
    </div>
  );
}
