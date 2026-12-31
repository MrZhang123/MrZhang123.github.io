import { metadata, type Post } from './posts';
import { origin } from '../site.mjs';

// 不改动围栏代码里的路径示例。
export function portable(body: string) {
  let fence = '';
  return body.trim().split('\n').map(line => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = '';
      return line;
    }
    if (marker) { fence = marker; return line; }
    return line.replace(/\]\(\/(?!\/)/g, '](' + origin + '/');
  }).join('\n');
}

export function articleMarkdown(p: Post) {
  const m = metadata(p);
  const updated = m.updated !== m.date ? ' · 更新于 ' + m.updated : '';
  const wechat = m.wechat ? ' · [微信公众号](' + m.wechat + ')' : '';
  return `# ${m.title}

${m.author} · ${m.date}${updated} · [原文](${m.url})${wechat}

标签：${m.tags.join('、')}

${portable(p.body!)}
`;
}
