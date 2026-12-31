import sharp from 'sharp';
import { defaultShareImage } from '../site.mjs';

const { width, height } = defaultShareImage;

// 首页长卷远宽于分享卡片。按地标的位置取景，保留白塔、荷花和长城的主体。
const focus: Record<string, number> = { spring: 0.68, summer: 0.67, autumn: 0.5 };

export async function renderCard(season: string) {
  const source = season === 'winter' ? 'src/assets/og-winter.png' : 'public/beijing/' + season + '-day.webp';
  const art = sharp(source);
  const { width: w, height: h } = await art.metadata();
  const cropWidth = Math.min(w, Math.round(h * width / height));
  const left = Math.max(0, Math.min(w - cropWidth, Math.round(w * (focus[season] ?? 0.5) - cropWidth / 2)));
  const image = await art.extract({ left, top: 0, width: cropWidth, height: h })
    .resize(width, height).png({ palette: true, dither: 0.7 }).toBuffer();
  return new Response(image, { headers: { 'Content-Type': 'image/png' } });
}
