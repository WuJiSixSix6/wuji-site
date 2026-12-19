# 无极 · WuJi — 个人网站与技术博客

采用 **Astro + Tailwind CSS v4 + TypeScript + KaTeX + Shiki** 构建的个人技术博客，托管于 GitHub 并通过 GitHub Actions 自动构建部署至云服务器 Nginx。

## 核心特性

- **Markdown / MDX 直转静态网页**：在 `src/content/blog/` 新建 `.md` 文件即自动生成文章页、SEO Meta、RSS 与 Sitemap
- **数学公式（KaTeX）**：原生支持行内 `$...$` 与块级 `$$...$$` LaTeX 公式，样式与字体本地打包，极速高清渲染
- **专业代码块（Shiki）**：暗/亮双主题高亮、行号、语言角标与一键复制按钮
- **本机运行示例**　通过审核的代码块支持运行和停止。只按需获取站内静态 WebAssembly 文件，服务器无代码执行接口。资源上限、示例适配与维护步骤见[运行说明](runner/README.md)。
- **数据结构与算法**　32 篇教程提供原理动画、真题解析和 Python 源码下载。每段代码可直接运行，结果区的「复制完整示例」包含所需的前文模板及样例调用。
- **多平台视频嵌入**：纯 Markdown 一行语法即可嵌入哔哩哔哩（BV号）、YouTube 或 HTML5 直链视频
- **完整博客模块**：首页选读、可拖动和放大的山水手卷、仅保存在浏览器本地的收藏与落印、文章目录（TOC 滚动高亮）、文章导语、时间轴归档、专题分类、标签索引、`⌘K` 全站即时搜索、暗/亮双主题切换、RSS 订阅
- **无人值守 CI/CD**：推送 `main` 分支即自动构建并同步至云服务器 `/var/www/wuji-site/`

## 快速写作与发布

1. 在 `src/content/blog/` 目录下新建一个 `.md` 文件，例如 `my-new-post.md`：

```markdown
---
title: 我的新文章
summary: 一句话概括文章核心内容
pubDate: 2026-11-21
category: 工程实践
tags: [Astro, 前端]
featured: false
pinned: false
---

## 正文开始

支持行内公式 $E = mc^2$，以及 B 站视频嵌入：

::bilibili[BV13z421U7cs]{title="视频标题" p=1}
```

2. 提交并推送至 GitHub：

```bash
git add .
git commit -m "post: 发布新文章"
git push origin main
```

GitHub Actions 成功后自动发布。如需单独设置页面上显示的标题与导语，可在 frontmatter 中添加 `shortTitle` 和 `excerpt`。缺省时沿用 `title` 和 `summary`，RSS 和页面元数据始终使用原题与原摘要。

## 资源与性能

- 首页手卷节选自清代萧云从的[《山水清音图》](https://www.clevelandart.org/art/1954.262)（1664 年，克利夫兰艺术博物馆藏，John L. Severance Fund，1954.262，CC0）。
- 画心分为六段 AVIF 存放在 `src/assets/handscroll/`。从右向左展读，首段优先加载，后续画段进入视窗附近时才请求。支持触控、鼠标、方向键和滑块，动效遵循系统的减弱动态效果设置。
- 卷首「无极手记」使用 Zhi Mang Xing 的四字子集，许可见 [SIL OFL 1.1](public/zhi-mang-xing-license.txt)。
- 正文页单独加载 KaTeX 样式，打开全站搜索时再请求索引。快捷键为 ⌘K 或 Ctrl+K。
- 构建后自动为超过 1 KiB 的文本和 WebAssembly 资源生成 `.br` 和 `.gz` 文件。Nginx 可通过 `gzip_static` 或已安装的 `brotli_static` 模块直接提供压缩版本。部署只同步 `dist/`，不会覆盖服务器的 Nginx 配置。

## 本地开发命令

```bash
npm install      # 安装依赖
npm run dev      # 启动本地开发服务器 (http://localhost:4321)
npm run build    # 构建生产静态产物至 dist/
npm run preview  # 预览构建结果
```
