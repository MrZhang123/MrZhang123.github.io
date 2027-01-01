# Joris 思考手记

个人中文博客，使用 Astro、TypeScript 和 Tailwind CSS 生成静态网页。Markdown 与页面共用一份内容，构建时生成中文全文搜索、RSS、站点地图和 AI 阅读入口。首页采用水彩长卷和双栏布局，手机上专题和旧文排在最新文章下方。主题由本仓库维护，插图更换方法见 [首页插图说明](docs/artwork.md)。

## 本地运行

在仓库根目录执行。推荐使用 .nvmrc 指定的 Node.js 和 npm。

```sh
nvm use
npm ci
npm run dev
```

开发模式支持热更新，并展示草稿和未来日期的文章。搜索匹配标题、摘要与标签。发布前用以下命令检查正式页面和 Pagefind 正文搜索。

```sh
npm run check
npm run build
npm run preview
```

浏览器访问终端打印的本地地址。构建写入 `dist/`，不改源文件，不推送。已有构建可单独运行 `npm run verify`。

## 新写一篇文章

```sh
npm run new -- reading-notes --title "阅读笔记" --date 2026-12-30 --category 读书 --tags 读书,思考
```

打开生成的 `src/content/posts/2026/reading-notes.md`，填写摘要、正文和图片说明。确认内容可公开，再把 `draft` 改为 `false`。省略日期时取北京时间当天。文件名决定网址，修改标题不会改变链接。

仓库公开可读。草稿字段只能阻止文章页进入正式构建。源码仍可经 Git 看到，`public/` 下的资源也会原样发布。私稿、审核意见和不准备公开的素材请留在写作库。

## 从 Obsidian 导入一篇公开定稿

```sh
npm run new -- selected-essay --from "/path/to/公开定稿.md" --date 2026-12-30 \
  --summary "在这里写这篇文章的实际摘要。" --category 思考 --tags 思考,成长
```

- 可以追加 `--wechat "https://mp.weixin.qq.com/s/文章标识"`。请使用公开原文地址。后台链接含登录信息，不能写入源码。
- 脚本只读取明确指定的文件，忽略原稿属性。它识别常用相对路径配图和 `![[img/photo.png|500]]`，仅复制原稿所在目录及其子目录中的直接引用图片。同一张图片只复制一次。
- 遇到未解析双链、笔记嵌套、提示块、重复一级标题或同名文章时，先在公开副本中处理。脚本不会扫描整个笔记库或默默覆盖旧文。
- 对照公开版本核实署名、日期、图片、表格和媒体。视频与音频可给出公开原文链接。旧文修订直接编辑对应 Markdown 并填写 `updated`。

## 目录和公开入口

| 位置 | 用途 |
| --- | --- |
| `src/site.mjs` | 站名、默认作者、域名与简介 |
| `src/content/posts/YYYY/slug.md` | 每篇文章的唯一源文件 |
| `public/post/YYYY/slug/` | 文章附件，Markdown 用 `![说明](/post/YYYY/slug/img/01.webp)` |
| `src/lib/posts.ts` | 文章排序、分类、标签、专题和索引数据 |
| `src/pages/` | 首页、专题、归档、文章、旧链接跳转和数据端点 |
| `src/layouts/`、`src/components/`、`src/styles/` | 页面框架、搜索、导航、排版和深浅色 |
| `scripts/verify.mjs` | 构建结果的一致性检查 |
| `AGENTS.md` | 给后续 AI 维护者的操作约定 |

保留历史网址 `/post/YYYY/slug/` 与全文 `/post/YYYY/slug/index.md`。`/llms.txt` 提供按年份排列的 Markdown 入口，`/index.json` 给出结构化文章列表，`/index.xml` 提供订阅。标签和分类各有独立的 `index.xml`。

### 维护首页

- 最新文章自动展示前 8 篇，第一篇显示摘要。专题名称和篇数与专题页共用数据。年终回顾读取分类为「年终总结」的文章，按文章目录中的年份排列。
- 「旧文重读」在 `src/lib/posts.ts` 的 `readingPicks` 中按文章 ID 配置，例如 `2025/lifetime-investing`。每组 5 篇，第一组默认展示，「换一组」依次切换。标题和年份自动读取。仅展示发布满一年的文章，跳过最新 8 篇、草稿和重复选文。
- 桌面右栏依次显示专题和旧文。窗口宽度不超过 860px 时，专题收为一行「查看全部」入口，旧文排在它下方。年终回顾后直接显示页脚。
- 布局在 `src/pages/index.astro`，首页样式在 `src/styles/home.css`。修改后检查桌面双栏、手机顺序、切换旧文以及年终回顾的链接。

### 文章页

标题下显示发布日期、正文字数和预计阅读时长。`src/lib/reading.ts` 在构建时统计渲染后的正文，汉字逐字计算，英文单词和连续数字各计一次，跳过代码块、图片和公式。阅读时长按每分钟 350 字向上取整，最少 1 分钟。

正文有至少 3 个二级标题时显示目录。没有二级标题的旧文按三级标题判断。正文居中，最大宽度 632px。窗口宽度达到 1160px 时，在右侧显示目录，较窄时折叠在正文前。填写 `wechat` 后，文末显示「在微信阅读」。

全站共用 4 张构建生成的北京四季分享图（1200 × 630 PNG）。文章按发布日期选图，改稿和换季都不会改变它。正文插图只用于阅读。需要单独指定分享图时，在文章头部填写 `ogImage: "/post/2026/reading-notes/img/share.png"` 和图片说明 `coverAlt`。也可填相对文章的路径或完整图片网址。`ogImage` 优先于旧的 `cover` 字段。

网页作者和 X 账号在 `src/site.mjs` 设置，历史文章的 Markdown 和文章索引保留原署名。分享时间按北京时间当天零点输出，未填写 `updated` 时沿用发布日期。

### 订阅

页头的「订阅」菜单提供微信公众号和 RSS 入口。文章页在文末提供这两个入口，首页和其他页面放在页脚。各处 RSS 链接打开同一个订阅窗口，支持复制订阅地址或直接打开 XML。单个标签和分类页还可订阅当前主题。RSS 包含标题、摘要、日期、分类和原文链接。

订阅窗口复制的是 `src/site.mjs` 中正式域名下的地址。本地测试时直接打开 [本地订阅源](http://127.0.0.1:4321/index.xml) 查看当前构建，正式域名在部署后才会更新。

### 搜索表现和访问统计

在 GitHub 仓库的 Settings → Secrets and variables → Actions → Variables 配置以下两个公开值。修改后从 main 重新运行发布工作流。两项独立生效，留空即关闭对应功能。不要填写密码、API 密钥或整段脚本。

- `PUBLIC_GOOGLE_SITE_VERIFICATION` 填 [Search Console](https://search.google.com/search-console/) 为 `https://mrzhang123.github.io/` 网址前缀提供的 HTML 标签中的 `content` 值。发布后验证首页所有权，提交 [站点地图](https://mrzhang123.github.io/sitemap.xml)，验证成功后保留此项。
- `PUBLIC_GA4_MEASUREMENT_ID` 填 [Google Analytics](https://analytics.google.com/) 网站数据流的衡量 ID（以 `G-` 开头）。正式域名取自 `src/site.mjs`。访问统计默认开启，读者可通过页脚「访问统计」开关关闭。保留旧版的拒绝记录（`analytics-consent=no`）。浏览器启用「请勿跟踪」「全局隐私控制」或禁止读取本地存储时不加载统计脚本。

本地可在未纳入 Git 的 `.env` 中设置同名变量，运行 `npm run build` 后检查首页和文章页。开发模式不输出两项配置，本地预览不会发送访问数据。更换域名时同步检查 Search Console 资源、站点地图和 GA4 网站数据流地址。修改统计行为时同步更新 `src/pages/privacy.astro`，验证首次访问、旧版拒绝记录、关闭后清除 Cookie 和重新开启。

## 发布到 GitHub Pages

仓库仅维护源码，`.github/workflows/pages.yml` 负责构建 Astro 站点并上传 `dist/`。仓库 Settings → Pages → Build and deployment 下的 Source 保持为 GitHub Actions。[GitHub Pages 设置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

合并请求运行检查和构建。推送到 main 或从 main 手动运行工作流会部署。首页和其他非文章页按构建时的北京时间选分享图。发布工作流还会在每年 3、6、9、12 月 1 日北京时间 00:07 定时重建，更新这些页面的分享标签。发布后抽查首页、至少一篇旧文、公众号链接、Markdown 全文、全文搜索、RSS 和站点地图。回滚时可重新部署已验证的 Astro 版本。
