# QxBlog

QxBlog 是一个面向静态部署的 React 博客系统。文章使用 Markdown 文件管理，构建后生成完整 HTML 页面，可部署到 GitHub Pages 或任意静态服务器。

## 当前状态

仓库默认不包含文章内容。把 Markdown 文件放入 `content/posts/` 后，构建器会自动生成文章详情、列表、分类、标签和归档页面。带有 `AboutPage` 标签的文章会作为关于页正文，并从普通文章列表中隐藏。

## 功能

- React 19 + Vite 开发体验
- 静态 HTML 预渲染与客户端接管
- 浅色、暗色和跟随系统主题
- Markdown、GFM、代码高亮、KaTeX 公式、表格、图片和视频
- 全文搜索、文章目录、代码复制和评论区
- 首页、文章、分类、标签、归档、朋友、关于和 404 页面
- RSS、Sitemap、Robots 和搜索索引生成
- GitHub Discussions 内容同步

## 环境要求

- Node.js 22.12 或更高版本

## 开发

```sh
npm ci
npm run dev
```

默认开发地址是 `http://127.0.0.1:5518/`。

## 常用命令

```sh
npm run dev          # 启动开发服务器
npm run build        # 生成静态站点到 dist/
npm run preview      # 预览 dist/
npm run check        # TypeScript 类型检查
npm test             # 运行测试
npm run format       # 格式化源码
npm run format:check # 检查格式
```

## 配置

配置文件位于 `config/`。

- `site.json` 管理站点名称、作者、描述和网址
- `about.json` 管理关于页标签、段落和友链
- `layout.json` 管理导航和页脚
- `comments.json` 管理评论区
- `build.json` 管理构建时区和分页数量

关于页文章标签默认是 `AboutPage`。在 `config/about.json` 中修改 `articleTag` 即可更换。

## 写文章

在 `content/posts/` 新建 Markdown 文件，文件名会成为文章 ID。文章需要包含 frontmatter，例如：

```md
---
title: 我的文章
date: 2026-01-01
category: 观点
labels:
  - AboutPage
---

文章正文。
```

文章含有 `AboutPage` 标签时，会显示在关于页并从普通文章列表隐藏。

## 构建输出

`npm run build` 会把生成结果写入 `dist/`，包括页面 HTML、客户端资源、文章数据、RSS、Sitemap、Robots 和搜索索引。

## 许可

项目代码遵循仓库中的 `LICENSE` 文件。
