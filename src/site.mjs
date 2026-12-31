import { months, scenes } from './seasons.mjs';

export const origin = 'https://mrzhang123.github.io';
export const name = 'Joris 思考手记';
export const description = 'Joris 的个人博客，记录软件开发、人工智能、投资与读书心得，以及每年的回顾和思考。';
export const author = 'Joris';
export const twitter = '@joris_zhang';
export const paper = { light: '#fcfbf8', dark: '#131a1e' };

// 秋景沿用之前已公开的 /og-default.png，旧分享链接仍能打开。
export const shareImageKey = id => id === 'autumn' ? 'default' : id;
export const shareImages = Object.fromEntries(scenes.map(({id, place, season}) => [id, {
  url: new URL('/og-' + shareImageKey(id) + '.png', origin).href,
  alt: name + '，北京' + place + season + '景水彩',
  width: 1200,
  height: 630,
}]));
export const shareImageForMonth = month => shareImages[months[month - 1]];
export const defaultShareImage = shareImageForMonth(new Date(Date.now() + 8 * 3600_000).getUTCMonth() + 1);
