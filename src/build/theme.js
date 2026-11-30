/* M3 颜色方案生成。构建时从 siteConfig.theme.sourceColor 这一个种子色，经 Material Color
   Utilities（HCT 色彩空间 → 5 组关键色 → 色调板 → 颜色角色）算出浅色、深色两套完整角色，
   再按 M3 的三档对比度（Standard / Medium / High）各出一份，写成 CSS 自定义属性。

   为什么在构建时算而不是手抄色值：M3 的角色是成对设计的（primary / on-primary 等），
   换种子色时整套角色要一起变、对比度要一起保证，手抄一份十六进制值做不到这一点。
   这个库只在 Node 构建时运行，不进浏览器，产物仍是纯 CSS。 */
import {
  argbFromHex,
  hexFromArgb,
  Hct,
  MaterialDynamicColors,
  SchemeTonalSpot,
  SchemeExpressive,
  SchemeVibrant,
  SchemeNeutral,
  SchemeFidelity,
  SchemeContent,
  SchemeMonochrome,
} from '@material/material-color-utilities';

export const SCHEME_VARIANTS = {
  tonalSpot: SchemeTonalSpot,
  expressive: SchemeExpressive,
  vibrant: SchemeVibrant,
  neutral: SchemeNeutral,
  fidelity: SchemeFidelity,
  content: SchemeContent,
  monochrome: SchemeMonochrome,
};

/* 26 个标准角色 + 常用的附加角色（fixed、bright/dim、inverse、scrim、shadow）。 */
const ROLES = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'inversePrimary',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'error',
  'onError',
  'errorContainer',
  'onErrorContainer',
  'background',
  'onBackground',
  'surface',
  'onSurface',
  'surfaceVariant',
  'onSurfaceVariant',
  'surfaceDim',
  'surfaceBright',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'surfaceTint',
  'inverseSurface',
  'inverseOnSurface',
  'outline',
  'outlineVariant',
  'shadow',
  'scrim',
  'primaryFixed',
  'primaryFixedDim',
  'onPrimaryFixed',
  'onPrimaryFixedVariant',
  'secondaryFixed',
  'secondaryFixedDim',
  'onSecondaryFixed',
  'onSecondaryFixedVariant',
  'tertiaryFixed',
  'tertiaryFixedDim',
  'onTertiaryFixed',
  'onTertiaryFixedVariant',
];

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/* 设计决定：默认用中性茶褐种子 + SchemeNeutral，再覆盖 surface 系为宣纸/墨色，
   避免 MCU 中性方案把浅色背景收成偏桃的 #fff8f5，或把深色收成偏冷的黑。
   强调色（primary / secondary / tertiary 及 container）仍由生成器保证成对对比度。 */
export const DEFAULT_THEME = {
  sourceColor: '#5C4A3A',
  variant: 'neutral',
  overrides: {
    light: {
      background: '#F7F3EB',
      surface: '#F7F3EB',
      surfaceBright: '#FBF8F1',
      surfaceDim: '#D9D2C5',
      surfaceContainerLowest: '#FCF9F3',
      surfaceContainerLow: '#F3EEE4',
      surfaceContainer: '#EDE8DD',
      surfaceContainerHigh: '#E8E2D6',
      surfaceContainerHighest: '#E2DCD0',
      surfaceVariant: '#E5DFD3',
      outline: '#7A7368',
      outlineVariant: '#CBC4B6',
      inverseSurface: '#1C1915',
      inverseOnSurface: '#E8E2D9',
      onSurface: '#1C1915',
      onBackground: '#1C1915',
      onSurfaceVariant: '#4E4840',
    },
    dark: {
      background: '#1C1915',
      surface: '#1C1915',
      surfaceDim: '#1C1915',
      surfaceBright: '#3C372F',
      surfaceContainerLowest: '#141210',
      surfaceContainerLow: '#201C18',
      surfaceContainer: '#26221D',
      surfaceContainerHigh: '#2D2923',
      surfaceContainerHighest: '#35302A',
      surfaceVariant: '#2A261F',
      outline: '#9A9286',
      outlineVariant: '#4A453C',
      inverseSurface: '#F7F3EB',
      inverseOnSurface: '#1C1915',
      onSurface: '#E8E2D9',
      onBackground: '#E8E2D9',
      onSurfaceVariant: '#C9C2B6',
    },
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;
/* 高对比档沿用纸色地面，但跳过 on* 文字覆盖，把 MCU 加粗后的前景对比留给系统。 */
const HIGH_CONTRAST_SKIP = new Set([
  'onSurface',
  'onBackground',
  'onSurfaceVariant',
  'onPrimary',
  'onPrimaryContainer',
  'onSecondary',
  'onSecondaryContainer',
  'onTertiary',
  'onTertiaryContainer',
  'onError',
  'onErrorContainer',
  'onPrimaryFixed',
  'onPrimaryFixedVariant',
  'onSecondaryFixed',
  'onSecondaryFixedVariant',
  'onTertiaryFixed',
  'onTertiaryFixedVariant',
  'inverseOnSurface',
]);

export function applyColorOverrides(roles, overrides) {
  if (!overrides) return roles;
  const next = { ...roles };
  for (const [role, hex] of Object.entries(overrides)) {
    if (!ROLES.includes(role)) throw new Error(`Unknown theme override role: ${role}`);
    if (!HEX.test(String(hex)))
      throw new Error(`theme.overrides.${role} must be a #RRGGBB hex color`);
    next[role] = String(hex).toLowerCase();
  }
  return next;
}

function layerForContrast(layer, contrast) {
  if (!layer) return layer;
  if (!(contrast > 0)) return layer;
  return Object.fromEntries(
    Object.entries(layer).filter(([role]) => !HIGH_CONTRAST_SKIP.has(role)),
  );
}

export function createScheme({
  sourceColor,
  variant = 'neutral',
  dark = false,
  contrast = 0,
  overrides,
} = {}) {
  const Variant = SCHEME_VARIANTS[variant];
  if (!Variant) throw new Error(`Unknown theme.variant: ${variant}`);
  const scheme = new Variant(Hct.fromInt(argbFromHex(sourceColor)), dark, contrast);
  const roles = {};
  for (const role of ROLES) roles[role] = hexFromArgb(MaterialDynamicColors[role].getArgb(scheme));
  const layer = dark ? overrides?.dark : overrides?.light;
  return applyColorOverrides(roles, layerForContrast(layer, contrast));
}

const declarations = (roles, indent = '  ') =>
  Object.entries(roles)
    .map(([role, hex]) => `${indent}--md-sys-color-${kebab(role)}: ${hex};`)
    .join('\n');

/* 三档对比度对应 MCU 的 contrastLevel：Standard 0、Medium 0.5、High 1.0。
   Medium/High 跟随系统的 prefers-contrast: more（网页上没有单独的"中"档系统设置，
   这里 more 取 High——设计决定，非 M3 规定）。

   主题选择优先级：html[data-theme] 显式值 > prefers-color-scheme。没有脚本时
   data-theme 不存在，完全跟随系统。 */
export function createThemeCss({ sourceColor, variant, overrides } = {}) {
  const opts = { sourceColor, variant, overrides };
  const light = createScheme({ ...opts, dark: false });
  const dark = createScheme({ ...opts, dark: true });
  const lightHigh = createScheme({ ...opts, dark: false, contrast: 1 });
  const darkHigh = createScheme({ ...opts, dark: true, contrast: 1 });
  return `/* 由 src/build/theme.js 在构建时生成，请勿手改。
   source color ${sourceColor} · variant ${variant} · Material Color Utilities */
:root,
:root[data-theme='light'] {
  color-scheme: light;
${declarations(light)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    color-scheme: dark;
${declarations(dark, '    ')}
  }
}
:root[data-theme='dark'] {
  color-scheme: dark;
${declarations(dark)}
}
@media (prefers-contrast: more) {
  :root,
  :root[data-theme='light'] {
${declarations(lightHigh, '    ')}
  }
  :root[data-theme='dark'] {
${declarations(darkHigh, '    ')}
  }
}
@media (prefers-contrast: more) and (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
${declarations(darkHigh, '    ')}
  }
}
`;
}

/* giscus 评论区在 giscus.app 的 iframe 里渲染，读不到本站的 CSS 变量，
   所以按同一套角色给它生成两份静态主题文件。映射关系：
   画布 = surface 系、文字 = on-surface 系、强调/主按钮 = primary、边框 = outline-variant。 */
export function createGiscusCss({ sourceColor, variant, dark, overrides } = {}) {
  const c = createScheme({ sourceColor, variant, dark, overrides });
  const prettylights = dark
    ? {
        comment: '#8b949e',
        constant: '#79c0ff',
        entity: '#d2a8ff',
        keyword: '#ff7b72',
        string: '#a5d6ff',
        variable: '#ffa657',
        tag: '#7ee787',
      }
    : {
        comment: '#6e7781',
        constant: '#0550ae',
        entity: '#6639ba',
        keyword: '#cf222e',
        string: '#0a3069',
        variable: '#953800',
        tag: '#116329',
      };
  return `/*! QxBlog Material 3 ${dark ? 'dark' : 'light'} theme for giscus — generated by src/build/theme.js */
main {
  --color-prettylights-syntax-comment: ${prettylights.comment};
  --color-prettylights-syntax-constant: ${prettylights.constant};
  --color-prettylights-syntax-entity: ${prettylights.entity};
  --color-prettylights-syntax-storage-modifier-import: ${c.onSurface};
  --color-prettylights-syntax-entity-tag: ${prettylights.tag};
  --color-prettylights-syntax-keyword: ${prettylights.keyword};
  --color-prettylights-syntax-string: ${prettylights.string};
  --color-prettylights-syntax-variable: ${prettylights.variable};
  --color-prettylights-syntax-markup-heading: ${prettylights.constant};
  --color-prettylights-syntax-markup-bold: ${c.onSurface};
  --color-prettylights-syntax-markup-italic: ${c.onSurface};

  --color-btn-text: ${c.primary};
  --color-btn-bg: ${c.surfaceContainerLow};
  --color-btn-border: ${c.outlineVariant};
  --color-btn-shadow: 0 0 transparent;
  --color-btn-inset-shadow: 0 0 transparent;
  --color-btn-hover-bg: ${c.surfaceContainerHigh};
  --color-btn-hover-border: ${c.outline};
  --color-btn-active-bg: ${c.surfaceContainerHighest};
  --color-btn-active-border: ${c.outline};
  --color-btn-selected-bg: ${c.secondaryContainer};

  --color-btn-primary-text: ${c.onPrimary};
  --color-btn-primary-bg: ${c.primary};
  --color-btn-primary-border: ${c.primary};
  --color-btn-primary-shadow: 0 0 transparent;
  --color-btn-primary-inset-shadow: 0 0 transparent;
  --color-btn-primary-hover-bg: ${c.primary};
  --color-btn-primary-hover-border: ${c.primary};
  --color-btn-primary-selected-bg: ${c.primary};
  --color-btn-primary-disabled-text: ${c.onSurface}61;
  --color-btn-primary-disabled-bg: ${c.onSurface}1f;
  --color-btn-primary-disabled-border: transparent;

  --color-action-list-item-default-hover-bg: ${c.onSurface}14;
  --color-segmented-control-bg: ${c.surfaceContainerHighest};
  --color-segmented-control-button-bg: ${c.secondaryContainer};
  --color-segmented-control-button-selected-border: ${c.outline};

  --color-fg-default: ${c.onSurface};
  --color-fg-muted: ${c.onSurfaceVariant};
  --color-fg-subtle: ${c.onSurfaceVariant};

  --color-canvas-default: ${c.surfaceContainerLow};
  --color-canvas-overlay: ${c.surfaceContainerHigh};
  --color-canvas-inset: ${c.surfaceContainer};
  --color-canvas-subtle: ${c.surfaceContainer};

  --color-border-default: ${c.outlineVariant};
  --color-border-muted: ${c.outlineVariant};
  --color-neutral-muted: ${c.onSurface}14;

  --color-accent-fg: ${c.primary};
  --color-accent-emphasis: ${c.primary};
  --color-accent-muted: ${c.primary}33;
  --color-accent-subtle: ${c.primaryContainer};

  --color-success-fg: ${c.primary};
  --color-attention-fg: ${c.tertiary};
  --color-attention-muted: ${c.tertiaryContainer};
  --color-attention-subtle: ${c.tertiaryContainer};
  --color-danger-fg: ${c.error};
  --color-danger-muted: ${c.errorContainer};
  --color-danger-subtle: ${c.errorContainer};

  --color-primer-shadow-inset: 0 0 transparent;
  --color-scale-gray-1: ${c.surfaceContainerHigh};
  --color-scale-blue-1: ${c.secondaryContainer};
  --color-social-reaction-bg-hover: ${c.surfaceContainerHigh};
  --color-social-reaction-bg-reacted-hover: ${c.secondaryContainer};
}

/* 形状取 M3 圆角刻度：按钮 full，评论块/输入框 medium(12)，弹层 large(16)。 */
.btn,
.gsc-reactions-button,
.gsc-social-reaction-summary-item {
  border-radius: 9999px !important;
}
.btn { font-weight: 500 !important; letter-spacing: 0.1px !important; }
.gsc-comment-box,
.gsc-comment > div,
.gsc-reply-box,
.gsc-comment-box-textarea,
.markdown-body pre {
  border-radius: 12px !important;
}
.gsc-reactions-popover,
.popover-content,
.SelectMenu-modal {
  border-radius: 16px !important;
  background-color: ${c.surfaceContainer} !important;
}
.gsc-comment-box-textarea:focus {
  border-color: ${c.primary} !important;
  box-shadow: inset 0 0 0 1px ${c.primary} !important;
}
.markdown-body blockquote {
  border-left-color: ${c.outlineVariant} !important;
  color: ${c.onSurfaceVariant} !important;
}
.markdown-body a { color: ${c.primary}; text-decoration: underline; }
.flash-error { background: ${c.errorContainer} !important; color: ${c.onErrorContainer} !important; border-color: transparent !important; border-radius: 12px !important; }
.flash-warn { background: ${c.tertiaryContainer} !important; color: ${c.onTertiaryContainer} !important; border-color: transparent !important; border-radius: 12px !important; }
.gsc-left-header em,
.gsc-header em { display: none !important; }
`;
}

export function createGiscusCombinedCss() {
  return `/*! QxBlog Material 3 combined theme for giscus — follows prefers-color-scheme */
@import url('./giscus-light.css');
@import url('./giscus-dark.css') (prefers-color-scheme: dark);
`;
}
