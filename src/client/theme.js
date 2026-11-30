import { updateGiscusTheme } from './comment.js';
/* 深浅主题切换。

   首帧的主题由 head 里的内联脚本定好，这里接管之后的交互。主题来源有三处，
   localStorage 里的用户选择、系统的 prefers-color-scheme、以及两个浏览器标签页之间的
   storage 事件。没有用户选择时跟随系统，选了就固定住。 */
export function initTheme(doc = globalThis.document, win = globalThis.window) {
  if (!doc?.documentElement || !win) return;
  const root = doc.documentElement;
  const buttons = [...doc.querySelectorAll('[data-theme-toggle]')];
  const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const system = win.matchMedia?.('(prefers-color-scheme: dark)');
  let preference;
  let switching = false;
  try {
    const stored = win.localStorage.getItem('qx-theme');
    if (stored === 'dark' || stored === 'light') preference = stored;
  } catch {
    /* 存储不可用时仍保留所选主题。 */
  }

  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    buttons.forEach((button) => {
      // 图标切换按钮（toggle icon button）：标签固定，状态由 aria-pressed 表达；
      // 选中态的圆角变化（round → medium）在 CSS 里随 aria-pressed 走。
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.setAttribute('aria-label', '深色主题');
      button.setAttribute('title', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    });
    updateGiscusTheme(theme, doc);
  }

  function commit(theme) {
    preference = theme;
    try {
      win.localStorage.setItem('qx-theme', theme);
    } catch {
      /* 保留内存中的主题偏好。 */
    }
    apply(theme);
  }

  /* 换主题用 View Transitions 做一次整页交叉淡入淡出。颜色/透明度变化属于 effects，
     动画曲线取 M3 expressive slow effects（见 default.css 的 ::view-transition 规则）。
     减弱动效时直接切换。 */
  function sweep(theme) {
    if (!doc.startViewTransition || reduce?.matches || switching) {
      commit(theme);
      return;
    }
    switching = true;
    let transition;
    try {
      transition = doc.startViewTransition(() => commit(theme));
    } catch {
      switching = false;
      commit(theme);
      return;
    }
    const done = () => {
      switching = false;
    };
    if (transition?.finished?.then) transition.finished.then(done, done);
    else done();
  }

  apply(preference || (system?.matches ? 'dark' : 'light'));
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      sweep(root.dataset.theme === 'dark' ? 'light' : 'dark');
    }),
  );
  const onSystemChange = (event) => {
    if (!preference) apply(event.matches ? 'dark' : 'light');
  };
  if (system?.addEventListener) system.addEventListener('change', onSystemChange);
  else system?.addListener?.(onSystemChange);
  win.addEventListener('storage', (event) => {
    if (event.key !== 'qx-theme' && event.key !== null) return;
    preference =
      event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : undefined;
    apply(preference || (system?.matches ? 'dark' : 'light'));
  });
}
