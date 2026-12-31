import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import tailwindcss from '@tailwindcss/vite';
import { origin } from './src/site.mjs';

export default defineConfig({
  site: origin,
  output: 'static',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
  markdown: {
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeKatex, { strict: 'ignore' }]],
    }),
    shikiConfig: {
      langAlias: { HTML: 'html', JavaScript: 'javascript', JS: 'js' },
      themes: { light: 'github-light', dark: 'github-dark' },
      transformers: [{
        // 两套 GitHub 主题共用同一注释色，由博客按当前纸色调整对比度。
        preprocess(_code, options) {
          options.colorReplacements = { '#6a737d': 'var(--code-comment)' };
        },
      }],
    },
  },
});
