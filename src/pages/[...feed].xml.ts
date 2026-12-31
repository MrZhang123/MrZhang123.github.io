import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { published, terms, pathOf, type Post } from '../lib/posts';
import { name, description, origin } from '../site.mjs';

export async function getStaticPaths() {
  const posts = await published();
  const feed = (prefix:string, label:string, items:Post[]) => ({
    params: { feed: prefix+'index' },
    props: {title:label ? label+' · '+name : name, items: items.map(p => ({
      title:p.data.title, description:p.data.summary, link:pathOf(p), pubDate:new Date(p.data.date),
      categories:p.data.categories,
    }))},
  });
  const feeds = [feed('','',posts),feed('post/','文章',posts)];
  for (const kind of ['categories','tags'] as const) {
    feeds.push(feed(kind+'/',kind==='tags'?'标签':'分类',posts));
    for (const entry of terms(posts,kind)) feeds.push(feed(entry.path.slice(1),entry.label,entry.items));
  }
  return feeds;
}
export const GET:APIRoute = ({props}) => rss({
  title:props.title, description, site:origin, items:props.items,
  customData:'<language>zh-CN</language>',
});
