import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { pageIcons } from './pageIcons';
import type { BlogConfig, NavigationItem, Route } from '../types/blog';
import { BrandMark } from './BrandMark';
import { routeHref } from '../lib/routes';

interface SidebarProps {
  open: boolean;
  route: Route;
  siteName: string;
  navigation: NavigationItem[];
  footerContent: BlogConfig['footerContent'];
  basePath: string;
  onClose: () => void;
  onNavigate: (route: Route) => void;
}

export function Sidebar({
  open,
  route,
  siteName,
  navigation,
  footerContent,
  basePath,
  onClose,
  onNavigate,
}: SidebarProps) {
  const activePage =
    route.kind === 'post'
      ? 'articles'
      : route.kind === 'category'
        ? 'categories'
        : route.kind === 'tag'
          ? 'tags'
          : route.kind;

  return (
    <aside
      className="sidebar"
      aria-label="站点导航"
      aria-hidden={!open}
      inert={!open ? true : undefined}
      id="site-sidebar"
    >
      <div className="sidebar-brand-row clean-brand-row">
        <button
          type="button"
          className="sidebar-brand sidebar-brand-btn"
          onClick={() => onNavigate({ kind: 'home' })}
          aria-label={siteName + ' 首页'}
        >
          <BrandMark size={30} className="brand-mark" />
          <span className="brand-wordmark">{siteName}</span>
        </button>
        <button
          className="icon-button sidebar-close"
          type="button"
          onClick={onClose}
          aria-label="收起侧边栏"
          title="收起侧边栏"
        >
          <ChevronLeft size={20} />
        </button>
      </div>

      <nav className="sidebar-site-nav" aria-label="主导航">
        {navigation.map(({ page, label }) => {
          const Icon = pageIcons[page];
          const active = activePage === page;
          const target: Route = page === 'articles' ? { kind: page, page: 1 } : { kind: page };
          return (
            <a
              key={page}
              href={routeHref(target, basePath)}
              aria-current={active ? 'page' : undefined}
              className={'sidebar-nav-item' + (active ? ' is-active' : '')}
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                onNavigate(target);
              }}
            >
              {active ? (
                <motion.span
                  aria-hidden="true"
                  className="sidebar-nav-indicator"
                  layoutId="sidebar-nav-active-bg"
                  transition={{ type: 'spring', stiffness: 430, damping: 35 }}
                />
              ) : null}
              <Icon size={17} className="sidebar-nav-icon" />
              <span>{label}</span>
            </a>
          );
        })}
      </nav>

      {footerContent.length > 0 && (
        <footer className="sidebar-credits">
          {footerContent.map((line) =>
            typeof line === 'string' ? (
              <span key={line}>{line}</span>
            ) : (
              <a key={line.href} href={line.href} target="_blank" rel="noopener noreferrer">
                {line.label}
              </a>
            ),
          )}
        </footer>
      )}
    </aside>
  );
}
