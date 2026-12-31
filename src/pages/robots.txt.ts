import {origin} from '../site.mjs';
export const GET = () => new Response('User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n');
