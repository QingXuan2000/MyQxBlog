/* 整页骨架控制器。数据准备就绪后交由 layouts/layout.html 渲染，
   各子区域（head、top app bar、navigation rail、footer 等）均为独立可定制的模板。

   导航按 M3 自适应规则切换（layout.md / navigation.md）：6 个目的地超过导航栏上限 5 个，
   所以 compact 用顶部应用栏 + 模态展开导航栏（modal expanded navigation rail），
   medium 起用收起的导航栏（collapsed rail），extra-large 用常驻展开导航栏。
   同一份 HTML，靠 CSS 断点切换形态，无 JS 时也能用。 */
import { escapeHtml as e, absoluteUrl, localUrl, jsonLd, configMarkup, hasRealCover } from './helpers.js';
import { icon, navItemIcons, NAV_ICONS, cookiePath, circleClusterMarkup } from './icons.js';
import { renderFile } from './engine.js';

const defaultNavLinks = [
  { text: '首页', href: 'index.html' },
  { text: '文章', href: 'articles/index.html' },
  { text: '分类', href: 'categories/index.html' },
  { text: '标签', href: 'tags/index.html' },
  { text: '归档', href: 'archive/index.html' },
  { text: '关于', href: 'about/index.html' },
];

function splitLabel(html) {
  const match = /^\s*(<svg[\s\S]*?<\/svg>)\s*([\s\S]*)$/i.exec(String(html ?? ''));
  return match ? { icon: match[1], label: match[2] } : { icon: '', label: html };
}

export function layout({ config, path, title, description, body, active = '', type = '', post }) {
  const pageTitle = title
    ? `${title} · ${config.site.title || config.site.name}`
    : `${config.site.title || config.site.name} - 首页`;
  const summary =
    description || config.site.description || '保持专注，保持思考。记录沿途的所见和所闻。';
  const canonical = absoluteUrl(config, path);
  const cover = post?.cover || '';
  const realCover = hasRealCover(cover);
  const ogImage = realCover
    ? (cover.startsWith('http://') || cover.startsWith('https://')
        ? cover
        : absoluteUrl(config, cover))
    : absoluteUrl(config, 'img/Avatar.png');
  const structured = post
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: summary,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        inLanguage: 'zh-CN',
        author: { '@type': 'Person', name: post.author || config.site.author },
        publisher: { '@type': 'Person', name: config.site.author },
        mainEntityOfPage: canonical,
        url: canonical,
        keywords: (post.labels || []).join(', '),
        articleSection: post.category || undefined,
        image: realCover ? ogImage : undefined,
      }
    : {
        '@context': 'https://schema.org',
        '@type': path === 'index.html' ? 'Blog' : 'WebPage',
        name: pageTitle,
        description: summary,
        url: canonical,
        inLanguage: 'zh-CN',
        author: { '@type': 'Person', name: config.site.author },
      };

  const navLinks = config.sidebar?.links?.length ? config.sidebar.links : defaultNavLinks;
  const currentPath = String(path || 'index.html').replace(/^\/+/, '');
  const navItems = navLinks.map((l) => {
    const { icon: customIcon, label } = splitLabel(l.text);
    const target = String(l.href || '').replace(/^\/+/, '');
    const active =
      target === 'index.html'
        ? currentPath === '' || currentPath === 'index.html'
        : currentPath === target || currentPath.startsWith(target.replace(/index\.html$/, ''));
    const iconName = NAV_ICONS[target];
    return {
      href: localUrl(config, l.href),
      label,
      active,
      iconHTML: iconName
        ? navItemIcons(iconName)
        : customIcon
          ? `<span class="md-icon md-icon--custom md-nav-item__icon" aria-hidden="true">${customIcon}</span>`
          : navItemIcons('link'),
    };
  });
  // 文章页、分类/标签详情页属于「文章」等目的地下的二级页面，照样点亮对应目的地。
  if (!navItems.some((item) => item.active) && type === 'post') {
    const articles = navItems.find((item) => item.href.endsWith('articles/index.html'));
    if (articles) articles.active = true;
  }

  const footerItems = config.footerContent?.length
    ? config.footerContent
    : [`Copyright © ${config.site.author}. All rights reserved.`];
  const footerItemsHTML = footerItems
    .map((item) => `<p class="qx-footer-item">${configMarkup(item)}</p>`)
    .join('');

  return renderFile('layouts/layout.html', {
    config,
    site: config.site,
    path,
    title,
    pageTitle,
    summary,
    canonical,
    active,
    type,
    post,
    body,
    avatarUrl: localUrl(config, 'img/Avatar.png'),
    cookieClip: cookiePath(12, 0.05),
    flowerClip: circleClusterMarkup(8, 0.205, 0.3, { center: 0.16 }),
    cloverClip: circleClusterMarkup(4, 0.3, 0.2),
    navLinks,
    navItems,
    icon,
    footerItems,
    footerItemsHTML,
    jsonLdMarkup: jsonLd(structured),
    ogImage,
    twitterCard: realCover ? 'summary_large_image' : 'summary',
  });
}
