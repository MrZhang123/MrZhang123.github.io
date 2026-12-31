# Joris 思考手记维护约定

本仓库维护一套静态 Astro 博客。与作者用中文沟通，先说明结果，再写检查范围和仍需核实之处。讨论或评审时不改原件。开始前查看 `git status --short --branch`，保留已有改动。

## 找到正确的源文件

- 先看 README.md 和 package.json。站点身份在 `src/site.mjs`，历史文章保留各自的署名。站名和作者字段分别维护。
- 文章只改 `src/content/posts/YYYY/slug.md`。不要手改 `dist/`、`.astro/`、搜索分片或生成的 HTML。
- 内容结构见 `src/content.config.ts`。日期是带引号的 YYYY-MM-DD，`updated` 只用于实际修订。保持已有 slug、年份目录、附件路径和大小写。早期跨年文章的目录年份可能与发表日期不同。
- 首页结构和文章数量在 `src/pages/index.astro`，样式在 `src/styles/home.css`，水彩长卷说明见 `docs/artwork.md`。首页采用紧凑双栏，单栏时专题只显示「查看全部」入口。推荐文章统一放在「旧文重读」，在 `src/lib/posts.ts` 的 `readingPicks` 中按 ID 分组，每组 5 篇，发布满一年。选文后检查去重后的实际篇数。年终回顾按目录年份排列。
- 专题、时间排序、标签和分类逻辑在 `src/lib/posts.ts`。专题页只列专题。编辑专题后检查首页与专题页的顺序和数量。旧版分页和历史别名在 `src/pages/[...path].astro`。
- 文章模板在 `src/pages/post/[year]/[slug].astro`，字数与时长由 `src/lib/reading.ts` 从渲染后的正文计算，页面和结构化数据共用结果。文章交互在 `src/scripts/reader.ts`。样式优先调整 `src/styles/global.css` 的主题变量和 `src/styles/prose.css`。正文需要兼容中英文、代码、KaTeX、表格、插图和窄屏。
- 页头的归档与订阅菜单、页脚订阅入口位于 `src/layouts/Site.astro`。文章详情页的订阅入口由文末的 `src/components/Follow.astro` 提供。RSS 窗口用 `src/components/Subscribe.astro`，搜索用 `src/components/Search.astro`。
- 全站字体、主题和页宽由 `src/styles/global.css` 统一设置。页头、主体和页脚共用 `.wrap`（宽度 90%，上限 820px）。文章和关于页在主体内用 `.reader` 居中，最大宽度 632px。右侧目录在 1160px 起展开，不挤占正文。页面样式不要覆盖公共容器的宽度。
- 修改布局后，在相同窗口宽度下对比首页、归档、专题、关于和文章页的站名、搜索按钮与页脚位置。对比有无目录的两篇文章，正文左边缘应对齐。检查手机菜单展开时标题是否可见，以及目录断点两侧的布局。

## 同步与写作

1. 核对作者指定的原稿和公开文章。按标题、内容、日期和公众号原文链接查重，注意改标题、同批多篇和重复发表的情况。
2. 原稿在 Obsidian 时只读取需要的定稿和配图。任何笔记库写入都要另行确认任务范围并遵循库根 AGENTS.md。不得批量复制整库、个人版、草稿批注、登录参数或未发布截图。
3. 使用 README 里的 `npm run new` 创建文章。正文沿用作者语气，保留出处、引文、代码和图片说明。正文从二级标题开始。双链改为已验证的站内地址，嵌入笔记仅展开公开部分。
4. 明确核对 `title`、`date`、`author`、`summary`、非空 `categories` 和 `tags`。有公众号文章再填 `wechat`。确认可公开后去掉草稿标记。不要提交私稿，`public/` 中的附件不会被草稿标记隐藏。

## 保证兼容

- HTML、Markdown、RSS、站点地图、结构化数据和 AI 索引共享同一份正文与元数据。修改字段时同步检查 `src/lib/markdown.ts`、`src/pages/index.json.ts`、`src/pages/llms.txt.ts` 和文章页。
- 引用使用博客 canonical 地址。导出 Markdown 时需将站内链接和配图转成绝对地址，保留代码围栏内的示例。旧链接要有可访问的目标。避免中文路径、冒号和大小写导致的跨平台差异。
- 修改代码或内容后，运行 `npm run check` 和 `npm run build`。构建自动核对所有文章、索引、RSS、元数据、本地资源、链接和搜索页数。检查 `git diff --check`，并查看新增文件清单。
- 涉及 UI 时检查桌面和手机宽度、键盘导航、深浅色。使用 `npm run preview` 复查全文搜索和 RSS 订阅。标签、分类的单项订阅应指向对应页面下的 `index.xml`。长文可选 `/post/2026/year-summary/`，公式看 `/post/2024/company-structure-1/`，代码看 `/post/2023/nodejs-event-loop/`。
- 发布由 GitHub Actions 执行。用户只要求本地修改或预览时，不推送、不切换 GitHub Pages 设置、不修改公众号。部署流程见 README。
