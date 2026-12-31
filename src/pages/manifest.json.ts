import {name, paper} from '../site.mjs';
export const GET = () => Response.json({
  name, short_name: name, start_url:'/', display:'standalone', lang:'zh-CN',
  theme_color:paper.light, background_color:paper.light,
  icons: [{src:'/mark.svg',sizes:'any',type:'image/svg+xml'}],
});
