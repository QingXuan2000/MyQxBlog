/* 客户端增强的总入口。页面本身在没有脚本时也能读完，这里启动的一切都是加分项。

   每个模块自己检查依赖和降级条件，拿不到就安静退出，不抛错。一个模块失效不该连带
   别的模块一起停。主题、导航、搜索先接上，它们是功能。 */
import { initTheme } from './theme.js';
import { initNavigation } from './navigation.js';
import { initSearch } from './search.js';
import { initArticle } from './article.js';
import { initComment } from './comment.js';
import { initAppBar } from './appbar.js';

export function initClient(doc = globalThis.document, win = globalThis.window) {
  if (!doc || !win) return;
  initTheme(doc, win);
  initNavigation(doc, win);
  initSearch(doc, win);
  initArticle(doc, win);
  initAppBar(doc, win);
  initComment(doc, win);
}

if (globalThis.document) {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => initClient(), { once: true });
  else initClient();
}
