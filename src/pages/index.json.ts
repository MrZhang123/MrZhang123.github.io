import { metadata, published } from '../lib/posts';
export const GET = async () => Response.json((await published()).map(metadata));
