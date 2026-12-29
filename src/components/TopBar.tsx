import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { PanelLeft, Sun, Moon, Monitor } from 'lucide-react';
import type { ThemePreference } from '../types/blog';

const themes = [
  ['system', '跟随系统', Monitor],
  ['light', '浅色', Sun],
  ['dark', '暗色', Moon],
] as const;

interface TopBarProps {
  sidebarOpen: boolean;
  search: ReactNode;
  themePreference: ThemePreference;
  onToggleSidebar: () => void;
  onSelectTheme: (preference: ThemePreference, button: HTMLButtonElement) => void;
}

export function TopBar({
  sidebarOpen,
  search,
  themePreference,
  onToggleSidebar,
  onSelectTheme,
}: TopBarProps) {
  return (
    <header className="topbar workspace-topbar clean-topbar">
      <div className="topbar-left">
        <button
          className="icon-button"
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? '收起侧边栏' : '打开侧边栏'}
          aria-controls="site-sidebar"
          aria-expanded={sidebarOpen}
          title={sidebarOpen ? '收起侧边栏' : '打开侧边栏'}
        >
          <PanelLeft size={18} />
        </button>
      </div>
      <div className="topbar-search-wrap">{search}</div>
      <div className="topbar-right-group">
        <div className="settings-page-tabs theme-tabs" role="group" aria-label="主题">
          {themes.map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={themePreference === value}
              onClick={(event) => onSelectTheme(value, event.currentTarget)}
            >
              {themePreference === value && (
                <motion.span
                  className="bot-tab-indicator"
                  layoutId="theme-active-tab"
                  transition={{ type: 'spring', stiffness: 430, damping: 35 }}
                />
              )}
              <Icon size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
