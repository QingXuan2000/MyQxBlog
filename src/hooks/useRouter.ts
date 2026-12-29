import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from '../types/blog';
import { parseRoute, routeHref } from '../lib/routes';

export function getPageScroller() {
  if (window.matchMedia('(max-width: 900px)').matches) return document.scrollingElement;
  return document.querySelector(
    '.main-pane :is(.index-scroll, .collection-scroll, .conversation-scroll, .minimal-scroll)',
  );
}

interface RouterState {
  pathname: string;
  hash: string;
  restoreTop?: number;
}

export function useRouter(basePath: string, initialPathname?: string) {
  const [state, setState] = useState<RouterState>(() => ({
    pathname:
      initialPathname ||
      (typeof window === 'undefined'
        ? routeHref({ kind: 'home' }, basePath)
        : window.location.pathname),
    hash: initialPathname ? '' : typeof window === 'undefined' ? '' : window.location.hash,
  }));
  const positions = useRef(new Map<number, number>());
  const entry = useRef(0);
  const savePosition = useCallback(() => {
    const pane = getPageScroller();
    if (pane) positions.current.set(entry.current, pane.scrollTop);
  }, []);
  useEffect(() => {
    setState({ pathname: window.location.pathname, hash: window.location.hash });
  }, [initialPathname]);

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const onPopState = (event: PopStateEvent) => {
      savePosition();
      entry.current = event.state?.qxEntry ?? 0;
      setState({
        pathname: window.location.pathname,
        hash: window.location.hash,
        restoreTop: positions.current.get(entry.current),
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      history.scrollRestoration = previous;
      window.removeEventListener('popstate', onPopState);
    };
  }, [savePosition]);

  const navigate = useCallback(
    (target: Route | string, options?: { replace?: boolean }) => {
      const href = typeof target === 'string' ? target : routeHref(target, basePath);
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) {
        window.location.assign(url.href);
        return;
      }

      const nextUrl = url.pathname + url.search + url.hash;
      const currentUrl = window.location.pathname + window.location.search + window.location.hash;
      if (nextUrl === currentUrl) return;

      savePosition();
      if (options?.replace) {
        window.history.replaceState({ qxEntry: entry.current }, '', nextUrl);
      } else {
        entry.current++;
        window.history.pushState({ qxEntry: entry.current }, '', nextUrl);
      }
      setState({ pathname: window.location.pathname, hash: window.location.hash });
    },
    [basePath, savePosition],
  );

  const route: Route = parseRoute(state.pathname, basePath);
  return {
    route,
    pathname: state.pathname,
    hash: state.hash,
    navigate,
    restoreTop: state.restoreTop,
  };
}
