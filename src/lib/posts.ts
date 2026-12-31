import { getCollection, type CollectionEntry } from 'astro:content';
import { origin } from '../site.mjs';

export type Post = CollectionEntry<'posts'>;
export type Kind = 'tags' | 'categories';
export const pathOf = (p: Post) => '/post/' + p.id + '/';
export const term = (kind: Kind, label: string) => '/' + kind + '/' + label.toLowerCase().replace(/[：:]/g, '').replace(/\s+/g, '-') + '/';
export const absolute = (path: string) => new URL(path, origin).href;

function dateInBeijing() {
  return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
}

export async function published() {
  const today = dateInBeijing();
  const posts = await getCollection('posts', ({ data: d }) => import.meta.env.DEV || (!d.draft && d.date <= today));
  return posts.sort((a, b) => b.data.date.localeCompare(a.data.date) || b.id.localeCompare(a.id, 'en'));
}

// 首页只维护文章 ID，标题、链接和年份读自原文。
const featuredPicks = [
  { title: '投资笔记', ids: ['2025/operating-earnings', '2024/ipo', '2021/2021-newenergy'] },
  { title: '软件工程', ids: ['2022/lock-condition-signal', '2022/file-system', '2019/2019-reacthooks'] },
  { title: '读书与成长', ids: ['2025/ten-years-after-graduation', '2023/focus-and-task-switching', '2016/2016-thoughts'] },
];

const readingPicks = [
  ['2025/lifetime-investing', '2024/ai3', '2023/pragmatic-programmer', '2019/2019-debtcrisisoverview', '2017/2017-pagination'],
  ['2025/investment-wisdom-1', '2024/black-wukong', '2023/nodejs-event-loop', '2022/avoid-foolish-decisions', '2020/2020-blance-sheet'],
  ['2025/product-and-value-creation', '2024/company-structure-5', '2023/nike-memo-1977', '2022/use-to-do-list', '2019/2019-tmux'],
  ['2025/ai_and_write', '2024/company-structure-overview', '2023/walter-schloss', '2022/go-concurrency', '2020/2020_this_is_okr'],
];

export function homeSelections(olderPosts: Post[]) {
  const available = new Map(olderPosts.filter(p => !p.data.draft).map(p => [p.id, p]));
  function pick(id: string) {
    const post = available.get(id);
    available.delete(id);
    return post;
  }
  const featured = featuredPicks.map(({title, ids}) => ({
    title, items: ids.map(pick).filter(p => p !== undefined),
  })).filter(group => group.items.length);
  const today = dateInBeijing();
  const cutoff = (Number(today.slice(0, 4)) - 1) + today.slice(4);
  const selections = readingPicks.map(ids => ids.map(pick).filter((p): p is Post => !!p && p.data.date <= cutoff))
    .filter(group => group.length > 0);
  return { featured, selections };
}

export function metadata(post: Post) {
  const { title, author, date, updated, categories, tags, summary, wechat } = post.data;
  const url = absolute(pathOf(post));
  return { title, author, date, updated: updated ?? date, summary, categories, tags, url, markdown: url + 'index.md', wechat };
}

export function terms(posts: Post[], kind: Kind) {
  const entries = new Map<string, Post[]>();
  for (const p of posts) for (const label of p.data[kind]) {
    if (!entries.has(label)) entries.set(label, []);
    entries.get(label)!.push(p);
  }
  return [...entries].map(([label, items]) => ({label, items, path: term(kind, label)}))
    .sort((a,b) => b.items.length - a.items.length || a.label.localeCompare(b.label, 'zh-CN'));
}

export function byYear(posts: Post[]) {
  return [...new Set(posts.map(p => p.data.date.slice(0,4)))].map(year => ({
    year, items: posts.filter(p => p.data.date.startsWith(year)),
  }));
}

export function series(posts: Post[]) {
  const groups = [
    { id: 'years', title: '年终总结', text: '每年十二月，回头看看这一年。', items: posts.filter(p => p.data.categories.includes('年终总结')) },
    { id: 'ai', title: 'AI 与技术变革', text: '从第一次使用生成式 AI 到重新思考工程师的价值。', items: posts.filter(p => p.data.categories.some(x => ['AI','AIGC'].includes(x)) || p.data.tags.includes('人工智能')) },
    { id: 'letters', title: '巴菲特致股东信', text: '逐年摘录股东信，读懂企业经营与资本配置。', items: posts.filter(p => p.id.includes('/berkshire-shareholder-letter-')) },
    { id: 'companies', title: '公司分析', text: '从商业模式、管理层和财报，到企业的内在价值。', items: posts.filter(p => p.id.includes('/company-structure-')).reverse() },
    { id: 'habits', title: '高效人士的七个习惯', text: '从个人独立走向互赖，持续自我更新。', items: posts.filter(p => p.id.includes('/the-7-habits-')).reverse() },
    { id: 'debt', title: '理解债务危机', text: '从货币、银行到债务周期与货币政策。', items: posts.filter(p => p.id.includes('/debt-crisis-')).reverse() },
  ];
  return groups.filter(group => group.items.length);
}
