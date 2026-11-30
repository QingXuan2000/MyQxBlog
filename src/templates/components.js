/* 列表页常用的片段：页头、单篇行、分页、空状态。
   统一全站视觉节奏。 */
import { renderFile } from './engine.js';
import { escapeHtml as e, localUrl, dateParts, coverSrc, hasRealCover } from './helpers.js';

export function pageHero({ tag, title, sub, backUrl, backText }) {
  return renderFile('components/page-hero.html', {
    tag,
    title,
    sub,
    backUrl,
    backText,
  });
}

/* 设计决定：卡片本身是唯一可操作面（标题链接拉伸点击区），芯片改为非交互文本。
   最多展示 3 个芯片，超出以 +N 收束。与分类同名的标签不重复展示（分类用 tonal，标签用普通芯片，和文章页分类在标题上方的区分一致）。 */
const CARD_CHIP_LIMIT = 3;

function cardChipsHTML(post) {
  const chips = [];
  if (post.category) {
    chips.push(`<span class="md-chip md-chip--tonal">${e(post.category)}</span>`);
  }
  const categoryName = post.category || '';
  for (const label of post.labels || []) {
    if (categoryName && label === categoryName) continue;
    chips.push(`<span class="md-chip">${e(label)}</span>`);
  }
  const overflow = chips.length - CARD_CHIP_LIMIT;
  const visible = overflow > 0 ? chips.slice(0, CARD_CHIP_LIMIT) : chips;
  if (overflow > 0) {
    visible.push(
      `<span class="md-chip md-chip--more" aria-label="还有 ${overflow} 个标签">+${overflow}</span>`,
    );
  }
  return visible.join('');
}

export function articleRow(post, config, { headingLevel = 2 } = {}) {
  const date = dateParts(post.date, config);
  const categoryUrl = post.category
    ? localUrl(config, `categories/${post.categorySlug || post.category}/index.html`)
    : '';
  const labelsHTML = cardChipsHTML(post);
  const cover = post.cover || '';

  return renderFile('components/article-card.html', {
    post,
    date,
    postUrl: localUrl(config, `posts/${post.id}.html`),
    categoryName: post.category || '',
    categoryUrl,
    categoryHTML: '',
    labelItems: post.labels || [],
    labelsHTML,
    headingTag: `h${Math.min(Math.max(headingLevel, 2), 4)}`,
    hasCover: hasRealCover(cover),
    coverSrc: coverSrc(config, cover),
    coverAlt: post.coverAlt || post.title,
  });
}

export function pagination(config, prefix, current, total) {
  if (total <= 1) return '';
  const url = (page) =>
    localUrl(config, page === 1 ? `${prefix}/index.html` : `${prefix}/page/${page}/index.html`);
  const visible = new Set(
    [1, total, current - 1, current, current + 1].filter((page) => page >= 1 && page <= total),
  );
  let previous = 0;
  const linksHTML = [...visible]
    .sort((a, b) => a - b)
    .map((page) => {
      const gap =
        previous && page - previous > 1
          ? '<span class="md-pagination__ellipsis" aria-hidden="true">&hellip;</span>'
          : '';
      previous = page;
      return `${gap}<a href="${url(page)}" class="md-pagination__page${page === current ? ' is-selected' : ''}" aria-label="第 ${page} 页"${page === current ? ' aria-current="page"' : ''}>${page}</a>`;
    })
    .join('');

  return renderFile('components/pagination.html', {
    total,
    current,
    prevUrl: current > 1 ? url(current - 1) : null,
    nextUrl: current < total ? url(current + 1) : null,
    linksHTML,
  });
}

export function emptyState(config, { kind = 'articles' } = {}) {
  const message =
    {
      articles: '暂无文章',
      categories: '暂无分类',
      tags: '暂无标签',
      archive: '暂无归档',
    }[kind] || '暂无内容';
  return renderFile('components/empty-state.html', { message, kind });
}
