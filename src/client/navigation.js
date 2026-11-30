/* 两个模态面板：模态展开导航栏（站点导航）和目录表单（文章目录）。

   导航栏在 compact 是隐藏的模态面板；medium 起收起态常驻，点菜单按钮切成模态展开；
   extra-large 常驻展开，不需要模态。目录在 ≥1200px 是常驻侧边表单，更窄时是模态表单。
   这两个「是否模态」都由 CSS 断点决定，脚本只负责开关状态、遮罩、焦点和 Esc。

   关闭条件：点遮罩、按 Esc、点面板里的链接、断点切到不需要模态的宽度。
   同一时间只开一个面板。 */
const RAIL_STANDARD_EXPANDED = '(min-width: 1600px)';
const TOC_STANDARD = '(min-width: 1200px)';

export function initNavigation(doc = globalThis.document, win = globalThis.window) {
  if (!doc || !win) return;
  const root = doc.documentElement;
  const scrim = doc.querySelector('[data-scrim]');
  const rail = doc.querySelector('[data-site-nav]');
  const menuButtons = [...doc.querySelectorAll('[data-menu-toggle]')];
  const toc = doc.querySelector('[data-toc]');
  const tocButtons = [...doc.querySelectorAll('[data-toc-toggle]')];
  const tocClose = doc.querySelector('[data-toc-close]');
  const panels = [];
  let current = null;
  let returnFocus = null;

  function setScrim(open) {
    if (!scrim) return;
    if (open) {
      scrim.hidden = false;
      // 先显示再加 class，让透明度过渡能跑起来。
      win.requestAnimationFrame?.(() => scrim.classList.add('is-visible'));
    } else {
      scrim.classList.remove('is-visible');
      win.setTimeout(() => {
        if (!current) scrim.hidden = true;
      }, 320);
    }
  }

  function makePanel({ el, buttons, openLabel, closeLabel, modalQuery, className }) {
    if (!el || !buttons.length) return null;
    const panel = {
      el,
      open(fromButton) {
        if (current && current !== panel) current.close(false);
        current = panel;
        returnFocus = fromButton || doc.activeElement;
        el.classList.add('is-open');
        root.classList.add(className);
        buttons.forEach((b) => {
          b.setAttribute('aria-expanded', 'true');
          b.setAttribute('aria-label', closeLabel);
        });
        if (panel.isModal()) {
          setScrim(true);
          el.setAttribute('aria-modal', 'true');
          el.setAttribute('role', 'dialog');
          const first = el.querySelector('[aria-current="page"], .is-active, a[href], button');
          first?.focus({ preventScroll: true });
        }
      },
      close(restore = true) {
        if (!el.classList.contains('is-open')) return;
        el.classList.remove('is-open');
        root.classList.remove(className);
        el.removeAttribute('aria-modal');
        el.removeAttribute('role');
        buttons.forEach((b) => {
          b.setAttribute('aria-expanded', 'false');
          b.setAttribute('aria-label', openLabel);
        });
        if (current === panel) current = null;
        setScrim(false);
        if (restore && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      },
      isOpen: () => el.classList.contains('is-open'),
      isModal: () => !win.matchMedia?.(modalQuery).matches,
    };
    buttons.forEach((button) =>
      button.addEventListener('click', () => (panel.isOpen() ? panel.close() : panel.open(button))),
    );
    el.addEventListener('click', (event) => {
      if (panel.isModal() && event.target?.closest?.('a[href]')) panel.close(false);
    });
    const mq = win.matchMedia?.(modalQuery);
    const onChange = (event) => {
      if (event.matches) panel.close(false);
    };
    if (mq?.addEventListener) mq.addEventListener('change', onChange);
    else mq?.addListener?.(onChange);
    panels.push(panel);
    return panel;
  }

  makePanel({
    el: rail,
    buttons: menuButtons,
    openLabel: '打开导航',
    closeLabel: '关闭导航',
    modalQuery: RAIL_STANDARD_EXPANDED,
    className: 'has-modal-rail',
  });
  const tocPanel = makePanel({
    el: toc,
    buttons: tocButtons,
    openLabel: '文章目录',
    closeLabel: '关闭文章目录',
    modalQuery: TOC_STANDARD,
    className: 'has-modal-toc',
  });
  tocClose?.addEventListener('click', () => tocPanel?.close());

  scrim?.addEventListener('click', () => current?.close());

  doc.addEventListener('keydown', (event) => {
    if (!current) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      current.close();
      return;
    }
    // 模态面板里 Tab 循环，不让焦点跑到遮罩后面去。
    if (event.key === 'Tab' && current.isModal()) {
      const focusable = [...current.el.querySelectorAll('a[href], button:not([disabled])')].filter(
        (el) => el.offsetParent !== null,
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}
