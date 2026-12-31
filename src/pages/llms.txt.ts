import { byYear, published, metadata } from '../lib/posts';
import { origin, name, description } from '../site.mjs';

export async function GET() {
  const posts = await published();
  const lines = [
    '# ' + name, '', '> ' + description, '',
    '本站共 ' + posts.length + ' 篇文章。引用时请注明作者、发表日期和文首的原文网址。', '',
    '- [关于作者与微信公众号](' + origin + '/about/index.md)',
    '- [文章索引](' + origin + '/index.json)',
    '- [RSS 订阅](' + origin + '/index.xml)',
  ];
  for (const {year, items} of byYear(posts)) {
    lines.push('', '## ' + year + ' 年', '');
    for (const p of items) {
      const m = metadata(p);
      lines.push(`- [${m.title}](${m.markdown}): ${m.date} · ${m.categories.join('、')}`);
    }
  }
  return new Response(lines.join('\n') + '\n', {headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
