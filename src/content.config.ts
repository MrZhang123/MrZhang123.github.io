import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { author } from './site.mjs';

const labels = z.array(z.string().trim().min(1)).nonempty();
const posts = defineCollection({
  loader: glob({
    base: './src/content/posts',
    pattern: '**/*.md',
    generateId({ entry }) {
      if (!/^\d{4}\/[a-z0-9][a-z0-9_-]*\.md$/.test(entry)) {
        throw new Error('文章路径应为 YYYY/slug.md，实际为 ' + entry);
      }
      return entry.slice(0, -3);
    },
  }),
  schema: z.object({
    title: z.string().trim().min(1),
    author: z.string().default(author),
    date: z.iso.date(),
    updated: z.iso.date().optional(),
    summary: z.string().min(1),
    ogImage: z.string().trim().min(1).optional(),
    cover: z.string().trim().min(1).optional(),
    coverAlt: z.string().trim().min(1).optional(),
    tags: labels,
    categories: labels,
    wechat: z.string().regex(/^https:\/\/mp\.weixin\.qq\.com\/s\/[\w-]+$/).optional(),
    draft: z.boolean().default(false),
  }).strict().refine(d => !d.updated || d.updated >= d.date, '更新日期不能早于发表日期'),
});

export const collections = { posts };
