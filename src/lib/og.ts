import { readFileSync } from 'node:fs';
import { create } from 'fontkitten';
import sharp from 'sharp';
import signature from '../components/Signature.svg?raw';
import { defaultShareImage, name, paper } from '../site.mjs';

// 只绘制固定字标和栏目名称。使用宋体子集的轮廓，构建机无需安装中文字体。
const source = create(readFileSync('src/assets/og-serif.woff2'));
if (source.isCollection) throw new Error('分享图需要单个宋体字库');
const font = source;
const { unitsPerEm } = font;

function lettering(text: string, x: number, y: number, size: number, color: string) {
  const glyphs = font.glyphsForString(text);
  const scale = size / unitsPerEm;
  let pen = -glyphs.reduce((sum, glyph) => sum + glyph.advanceWidth, 0) / 2;
  const paths = glyphs.map((glyph, i) => {
    if (!glyph.id) throw new Error('分享图宋体子集缺字「' + Array.from(text)[i] + '」');
    const path = `<path transform="translate(${pen} 0)" d="${glyph.path.toSVG()}"/>`;
    pen += glyph.advanceWidth;
    return path;
  });
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${scale} ${-scale})">${paths.join('')}</g>`;
}

// 将文字集中在中间 590px，给横版大图和居中的方形缩略图留出裁切余量。
const { width, height } = defaultShareImage;
const ink = '#222622';
const signed = name.startsWith('Joris ');
const header = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  ${signed ? `<g transform="translate(308 96) scale(2.74)" color="${ink}">${signature}</g>` : ''}
  ${lettering(signed ? name.slice(6) : name, signed ? 744 : 600, 180, 74, ink)}
  ${lettering('软件开发  ·  人工智能  ·  投资  ·  读书', 600, 280, 28, '#365e4c')}
</svg>`);

export async function renderCard(season: string) {
  const art = await sharp('public/beijing/' + season + '-day.webp').resize(1140).png().toBuffer();
  const image = await sharp({ create: { width, height, channels: 3, background: paper.light } })
    .composite([
      { input: art, left: 30, top: 328, blend: 'multiply' },
      { input: header, left: 0, top: 0 },
    ]).removeAlpha().png().toBuffer();
  return new Response(image, { headers: { 'Content-Type': 'image/png' } });
}
