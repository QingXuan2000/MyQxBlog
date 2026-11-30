/* 顶部应用栏的滚动态（AppBar OnScrollContainerElevation = level 2）：内容滚到栏下面时
   换成 surface-container 并抬起阴影，回到顶部再落回 surface。用一个哨兵元素 +
   IntersectionObserver 判断，不在 scroll 回调里量布局。

   另外接管文章页的「返回」：同站来路就 history.back()，否则走链接本身的 href。 */
export function initAppBar(doc = globalThis.document, win = globalThis.window) {
  const bar = doc?.querySelector?.('[data-top-app-bar]');
  if (bar && typeof win?.IntersectionObserver === 'function') {
    const sentinel = doc.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText =
      'position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none';
    doc.body.prepend(sentinel);
    new win.IntersectionObserver(([entry]) => {
      bar.classList.toggle('is-scrolled', !entry.isIntersecting);
    }).observe(sentinel);
  }

  doc?.querySelectorAll?.('[data-history-back]').forEach((link) => {
    link.addEventListener('click', (event) => {
      try {
        const ref = doc.referrer ? new URL(doc.referrer) : null;
        if (ref && ref.origin === win.location.origin && win.history.length > 1) {
          event.preventDefault();
          win.history.back();
        }
      } catch {
        /* 来路解析失败就走普通链接。 */
      }
    });
  });
}
