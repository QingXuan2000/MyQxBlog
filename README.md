<p align="center">
  <img src="docs/preview/logo-light.png#gh-light-mode-only" width="144" height="144" alt="QxBlog 站标：六枚交叠的椭圆花瓣，中间镂空">
  <img src="docs/preview/logo-dark.png#gh-dark-mode-only" width="144" height="144" alt="QxBlog 站标：六枚交叠的椭圆花瓣，中间镂空">
</p>

<h1 align="center">QxBlog</h1>

<p align="center">
  基于 GitHub Discussions 的静态博客，采用 Material 3 Expressive 纸墨主题，可部署到 GitHub Pages。<br>
  <a href="https://blog.qxbit.me">线上站点</a>
  ·
  <a href="https://github.com/QingXuan2000/QxBlog">GitHub</a>
</p>

在 `content/posts/` 撰写 Markdown，或在 GitHub Discussions 发帖后同步过来，构建一次即可得到整套静态页面。仓库不附带示例文章或示例分类；文章、分类和标签都来自作者自己的内容。没有文章时，站点显示真实的空状态，不会用占位内容凑数。

站标由六枚交叠的椭圆花瓣围成，中间镂空。三枚略深的不透明杏色花瓣（浅色主题为 `#ECC9AD`，深色为 `#D9B79B`）与浅杏、浅沙花瓣交替叠放，重叠处通过正片叠底轻轻加深。配色从茶褐种子 `#5C4A3A` 生成纸墨风（浅色宣纸、深色暖墨），浅色与深色可切换。关掉 JavaScript 也能把每一页读完；开启后可使用搜索、主题切换、代码复制和随滚动高亮的目录。

## 预览

桌面首页（浅色 / 深色）。图中是仓库默认的空站点：

| 浅色 | 深色 |
| :---: | :---: |
| ![浅色桌面首页，无文章时的空状态](docs/preview/home-desktop-light.png) | ![深色桌面首页，无文章时的空状态](docs/preview/home-desktop-dark.png) |

手机首页（浅色）与关于页（桌面浅色）：

<img src="docs/preview/home-mobile-light.png" alt="浅色手机首页，hero 铺满首屏" width="280">

![关于页（桌面浅色）](docs/preview/about-desktop-light.png)

## 特性

- **零运行时**：产物全是静态文件，可放到 GitHub Pages 或任何静态服务器，不需要 Node，也没有前端框架。
- **两种内容源**：本地 Markdown 直接读取 `content/posts/`；GitHub Discussions 由工作流同步成同样格式的 Markdown。两者可以混用，同步不会覆盖本地原创文章。
- **完整的 Markdown**：unified 管道，支持 GFM、Shiki 代码高亮、KaTeX 公式、表格、图片和视频。正文中的 HTML 会先经 rehype-sanitize 清洗再渲染。
- **开箱页面**：首页、文章列表、分类、标签、归档、关于、404，以及 `feed.xml`、`sitemap.xml`、`robots.txt` 和供前端搜索使用的 `assets/search.json`。
- **渐进增强**：页面按无 JavaScript 的标准书写；脚本只根据模板中的 `data-*` 标记做增强。评论区使用 giscus，可在配置中开关。

## 快速开始

需要 [Node.js](https://nodejs.org/) 22 或以上（持续集成使用 24）。

```sh
git clone https://github.com/QingXuan2000/QxBlog.git
cd QxBlog
npm ci
```

按需编辑 `config/siteConfig.json`（站名、作者、站点地址、关于页、主题等）和 `config/buildConfig.json`（时区、分页、允许同步的 GitHub 登录名等）。

本地开发：

```sh
npm run dev
```

开发服务器会监视 `src`、`config`、`content` 和 `public`，保存后重新构建。终端会打印预览地址。

构建并预览正式产物：

```sh
npm run build
npm run preview
```

子路径部署时为构建指定前缀，预览使用相同的 `--base`：

```sh
npm run build -- --base /QxBlog/
npm run preview -- --base /QxBlog/
```

其他常用参数：`--out`（输出目录，仅限 `dist` 或 `.preview` 下的路径）、`--content`（内容目录，默认 `content/posts`）、`--drafts`（把草稿一并构建）。格式化可用 `npm run format` 与 `npm run format:check`。

## 配置

### `config/siteConfig.json`

| 键 | 说明 |
| --- | --- |
| `site.name` | 应用栏与 og:site_name 上的站名 |
| `site.title` | 页面标题后缀，拼成 `文章标题 · 站名` |
| `site.author` | 默认署名与页脚兜底文案 |
| `site.description` | 默认 meta description |
| `site.welcome` | 首页 hero 标题，大小写按原文输出 |
| `site.url` | 正式站点地址，构建时据此推导路径前缀 |
| `about.sections` | 关于页段落，每项 `{ head, text }` |
| `about.friendLinks` | 友链，每项 `{ name, url }` |
| `footerContent` | 页脚，数组中每项一行 HTML |
| `sidebar.motto` | 展开导航栏头像旁的一句话，也用在首页 hero 标题下方 |
| `sidebar.links` | 导航项，每项 `{ text, href }` |
| `theme.sourceColor` | Material 3 种子色，`#RRGGBB`，默认 `#5C4A3A` |
| `theme.variant` | 配色方案：`neutral`（默认）、`tonalSpot`、`expressive`、`vibrant`、`fidelity`、`content`、`monochrome` |
| `theme.overrides` | 可选，在生成后再覆盖部分颜色角色（浅色 / 深色各一份） |
| `comment` | giscus 评论：`enable` 以及 `giscus` 中的仓库、分类等字段 |

`about` 与 `footerContent` 中的 HTML 只允许 `<br>`、`<strong>`、`<em>`、`<b>`、`<i>` 和 `<a>`，链接仅限 http、https、mailto，渲染时会补上 `target="_blank"` 与 `rel="noopener noreferrer"`。

内置页面（首页、文章、分类、标签、归档、关于）的导航图标由站点提供；其他链接若 `text` 以 SVG 开头，则把这段 SVG 当作图标，其余文字作为标签。

### `config/buildConfig.json`

| 键 | 说明 |
| --- | --- |
| `author` | 允许同步的 GitHub 登录名（与站点显示署名不是同一字段） |
| `githubStartId` | Discussion 编号到文章 id 的偏移：`id = 编号 + 该值 − 1` |
| `maxArticlesPerPage` | 每页文章数，1 到 100 |
| `timezoneOffset` | 日期显示时区，默认 `+08:00` |
| `robots` | `robots.txt` 规则，含 `userAgent`、`allow`、`disallow`、`additionalRules` |

### `public/`

`public/` 会原样复制到输出根目录，用于头像、站标（`img/logo/light.svg`、`img/logo/dark.svg`、`favicon.svg`）、字体、自定义域名的 `CNAME`，以及文章头图。分享卡片默认使用 `img/Avatar.png`；文章若有真实头图，该篇的 og:image 改用头图。

## 写作与头图

文章、分类和标签都由你自己提供。把 Markdown 放到 `content/posts/`（目录中的 `.gitkeep` 只用于在没有文章时保留这个文件夹），或按下一节用 GitHub Discussions 同步。

在 `content/posts/` 新建文件，例如 `hello.md`：

```markdown
---
id: hello
title: 我的第一篇文章
date: '2026-10-15T09:00:00+08:00'
tags: [随笔, 技术]
category: 思考
draft: false
---

正文支持 GFM、代码高亮、数学公式、表格与图片。
```

文章地址由 `id` 决定，固定为 `/posts/<id>.html`。`id` 须全局唯一，只允许字母、数字、下划线和连字符，也不能使用 `con`、`prn`、`nul`、`com1` 这类 Windows 保留名，否则构建会失败。不写 `id` 时使用文件名。

| 字段 | 必填 | 说明 |
| --- | :---: | --- |
| `id` | | 地址中的那一段，缺省为文件名 |
| `title` | ✓ | 标题，空标题会报错 |
| `date` | | 默认 `1970-01-01`，建议写带时区的 ISO 8601 |
| `updated` | | 默认等于 `date`，文章页底部显示最后更新时间 |
| `author` | | 默认取 `site.author` |
| `excerpt` | | 列表和 feed 中的摘要；不写则截取正文前 180 字。`description` 是别名 |
| `tags` | | 标签，数组或逗号分隔的字符串均可。`labels` 是别名 |
| `tagSlugs` | | 自定义标签地址，数量须与标签一致。`labelSlugs` 是别名 |
| `category` | | 分类，一篇一个 |
| `categorySlug` | | 自定义分类地址，不写则从分类名生成 |
| `draft` | | 设为 `true` 则不发布。本地预览草稿可加 `--drafts` |
| `cover` | | 头图：站点相对路径（如 `img/covers/hello.jpg`，文件放在 `public/` 下）或 http(s) 地址。`image` 是别名。没有真实图片就不要写这个字段，页面不会生成占位图 |
| `coverAlt` | | 头图替代文本，不写则用标题。`imageAlt` 是别名 |
| `discussionUrl` | | 原文链接，必须是 http(s) 地址 |

文章列表是单列横向卡片：有真实头图时图在前、文字在后；没有头图就不留图位。

## Discussions 同步

1. 在仓库设置中打开 Discussions。
2. 把 `config/buildConfig.json` 的 `author` 设为允许发布的 **GitHub 登录名**。
3. 发布 Discussion：标题和正文即文章，分类成为 category，标签成为 tags。
4. 工作流将其同步到 `content/posts/`，再构建并部署到 GitHub Pages。

带 `no-article` 标签、已采纳答案、已关闭，位于「评论区」（公告类分区，供 giscus 使用），或作者不是 `buildConfig.author` 的讨论不会发布。已经发出的文章若被删除、关闭或标记为已采纳答案，下次同步会下架；恢复之后会再出现。同步按游标翻页，不受前 100 篇限制。

同步文章会带上 `source: github-discussion`、仓库名和 Discussion 编号。同步只改动带这些标记的文件，相同 id 的本地原创文章不会被覆盖；远程读取失败或校验不通过时，已有文件一个也不会删除。手动修改同步文章的正文没有意义，下次同步会按 Discussions 重写。为同步文章在本地写的 `cover` / `coverAlt` 会在下一轮同步中保留。

本地手动同步需要 `GH_TOKEN`（或 `GITHUB_TOKEN`）以及 `GITHUB_REPOSITORY`（或 `DISCUSSION_REPOSITORY`），格式为 `owner/repo`，令牌须具备读取该仓库 Discussions 的权限：

```sh
npm run sync
npm run build
```

只写本地文章、不启用同步时，不必配置这些变量。

## 部署

构建产物在 `dist/`。将 GitHub 仓库的 **Settings → Pages → Source** 设为 **GitHub Actions**。工作流在向默认发布分支推送、收到 Discussions 事件，或手动运行时触发。Discussions 与手动运行会先同步内容，并且只把 `content/posts/` 提交回仓库，构建产物不会回写源码仓库。若默认分支不叫 `main`，需要相应修改工作流。

更换域名时，改 `config/siteConfig.json` 中的 `site.url`，canonical、sitemap、feed 和 og 标签都会随之更新。自定义域名的 `CNAME` 放在 `public/`。

## 许可证

本项目以 [GNU General Public License v3.0](LICENSE) 发布。

界面遵循 [Material Design 3 / M3 Expressive](https://m3.material.io/)（Google）。配色算法来自 [material-color-utilities](https://github.com/material-foundation/material-color-utilities)，图标来自 [Material Symbols](https://fonts.google.com/icons)，二者均为 Apache-2.0。
