import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { renderCard } from '../lib/og';
import { scenes } from '../seasons.mjs';
import { shareImageKey } from '../site.mjs';

export function getStaticPaths() {
  return scenes.map(({ id }) => ({ params: { season: shareImageKey(id) }, props: { id } }));
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props }) => renderCard(props.id);
