import type { APIRoute } from 'astro';
import { published, pathOf } from '../lib/posts';
import { articleMarkdown, portable } from '../lib/markdown';
import { origin, author } from '../site.mjs';
import about from '../content/about.md?raw';
import {frontmatter} from '../content/about.md';

export async function getStaticPaths() {
  const posts = await published();
  const pages = posts.map(post => ({
    params: {doc: pathOf(post).slice(1) + 'index'},
    props: {body: articleMarkdown(post)},
  }));
  pages.push({
    params: {doc:'about/index'},
    props: {body:`# ${frontmatter.title}

${author} · ${frontmatter.date}${frontmatter.updated ? ' · 更新于 ' + frontmatter.updated : ''} · [原文](${origin}/about/)

${portable(about.split('---').slice(2).join('---'))}
`},
  });
  return pages;
}
export const GET: APIRoute = ({props}) => new Response(props.body, {headers:{'Content-Type':'text/markdown; charset=utf-8'}});
