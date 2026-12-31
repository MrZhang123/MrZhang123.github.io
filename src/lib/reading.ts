import type { DefaultTreeAdapterTypes } from 'parse5';

const ignored = new Set(['pre', 'script', 'style', 'svg', 'math', 'iframe', 'video', 'audio', 'img']);
const unitsPerMinute = 350;

// 只统计渲染后的正文。跳过代码块和公式，避免把 KaTeX 的多份表示重复计入。
function proseText(node: DefaultTreeAdapterTypes.Node): string {
  if ('value' in node) return node.value;
  if ('tagName' in node) {
    if (ignored.has(node.tagName)) return ' ';
    if (node.attrs.some(a => a.name === 'class' && a.value.split(/\s+/).includes('katex'))) return ' ';
  }
  return 'childNodes' in node ? node.childNodes.map(proseText).join(' ') : '';
}

export function readingStats(body: DefaultTreeAdapterTypes.DocumentFragment) {
  const text = proseText(body);
  const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = text.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+(?:[.’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  const wordCount = han + words;
  return { wordCount, minutes: Math.max(1, Math.ceil(wordCount / unitsPerMinute)) };
}
