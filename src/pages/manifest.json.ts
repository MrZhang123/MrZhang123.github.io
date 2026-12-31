import {name} from '../site.mjs';
export const GET = () => Response.json({
  name, short_name: name, start_url:'/', display:'standalone', lang:'zh-CN',
  theme_color:'#fcfbf9', background_color:'#fcfbf9',
  icons: [{src:'/mark.svg',sizes:'any',type:'image/svg+xml'}],
});
