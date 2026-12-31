import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import type { DefaultTreeAdapterTypes as HTML } from 'parse5';
import { defaultShareImage, origin } from '../site.mjs';
import { pathOf, type Post } from './posts';

export interface ShareImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

// 旧文没有 cover 字段。只认开篇独占一段的图片，避免把正文里的截图当作封面。
function leadingImage(body: HTML.DocumentFragment) {
  const meaningful = (node: HTML.ChildNode) =>
    'tagName' in node || ('value' in node && node.value.trim() !== '');
  let node = body.childNodes.find(meaningful);
  while (node && 'tagName' in node && ['p', 'a'].includes(node.tagName)) {
    const children = node.childNodes.filter(meaningful);
    if (children.length !== 1) return;
    node = children[0];
  }
  if (node && 'tagName' in node && node.tagName === 'img') {
    return Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
  }
}

export async function articleImage(post: Post, body: HTML.DocumentFragment): Promise<ShareImage> {
  const { cover, coverAlt, title } = post.data;
  const first = cover ? undefined : leadingImage(body);
  const src = cover ?? first?.src;
  if (!src) return defaultShareImage;

  const url = new URL(src, new URL(pathOf(post), origin));
  if (!['https:', 'http:'].includes(url.protocol)) return defaultShareImage;
  const image = { url: url.href, alt: coverAlt || first?.alt?.trim() || title };
  // 外链图片不在构建时下载。站内图片直接读文件，缺失时让构建报错。
  if (url.origin !== origin) return image;
  const path = join('public', decodeURIComponent(url.pathname));
  const { width, height } = await imageMetadata(await readFile(path), path);
  return { ...image, width, height };
}
