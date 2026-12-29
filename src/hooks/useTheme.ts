import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ResolvedTheme, ThemePreference } from '../types/blog';

const STORAGE_KEY = 'qx-theme';

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolve(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? systemTheme() : preference;
}

function initialPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // Ignore unavailable storage.
  }
  return 'system';
}

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolve(initialPreference()));

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const next = resolve(preference);
      setResolved(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.dataset.themePreference = preference;
      document.documentElement.style.colorScheme = next;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', next === 'dark' ? '#111111' : '#f7f7f7');
    };
    apply();
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Storage blocked: theme still works for current session.
    }
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [preference]);

  const running = useRef(false);
  const selectTheme = useCallback(
    (next: ThemePreference, button: HTMLButtonElement) => {
      if (running.current || next === preference) return;
      if (
        resolve(next) === resolved ||
        !document.startViewTransition ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        setPreferenceState(next);
        return;
      }
      const root = document.documentElement;
      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.style.setProperty('--eclipse-origin', x + 'px ' + y + 'px');
      root.style.setProperty('--eclipse-end', Math.ceil(radius + 60) + 'px');
      root.dataset.eclipse = resolve(next);
      running.current = true;
      const transition = document.startViewTransition(() => {
        flushSync(() => setPreferenceState(next));
      });
      const cleanup = () => {
        running.current = false;
        delete root.dataset.eclipse;
        root.style.removeProperty('--eclipse-origin');
        root.style.removeProperty('--eclipse-end');
      };
      transition.finished.then(cleanup, cleanup);
    },
    [preference, resolved],
  );

  return { preference, resolved, selectTheme };
}
