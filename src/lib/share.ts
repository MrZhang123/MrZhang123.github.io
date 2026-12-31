import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { imageMetadata } from 'astro/assets/utils';
import { origin, shareImages } from '../site.mjs';
import type { metadata } from './posts';

export interface ShareImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export async function articleImage(post: ReturnType<typeof metadata>, alt?: string): Promise<ShareImage> {
  const url = new URL(post.ogImage);
  const seasonal = Object.values(shareImages).find(image => image.url.split('?')[0] === url.origin + url.pathname);
  if (seasonal) return { ...seasonal, url: url.href, alt: alt || seasonal.alt };
  const image = { url: url.href, alt: alt || post.title };
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('无效的分享图网址 ' + post.ogImage);
  // 外链图片不在构建时下载。站内图片直接读文件，缺失时让构建报错。
  if (url.origin !== origin) return image;
  const path = fileURLToPath(new URL('.' + url.pathname, pathToFileURL('public/')));
  const { width, height } = await imageMetadata(await readFile(path), path);
  return { ...image, width, height };
}
