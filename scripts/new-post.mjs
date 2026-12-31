import { parseArgs } from 'node:util';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { copyFileSync, constants, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { author } from '../src/site.mjs';

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    date: {type:'string'}, title: {type:'string'}, from: {type:'string'},
    wechat: {type:'string'}, category: {type:'string'}, tags: {type:'string'}, summary: {type:'string'},
  },
});
function requireInput(ok, message) {
  if (!ok) { console.error(message); process.exit(1); }
}
const [slug] = positionals;
requireInput(positionals.length === 1 && /^[a-z0-9][a-z0-9_-]*$/.test(slug),
  '用法：npm run new -- slug --title "文章标题" [--date YYYY-MM-DD] [--from 公开定稿.md]');
const date = opts.date ?? new Date(Date.now()+8*3600_000).toISOString().slice(0,10);
requireInput(/^\d{4}-\d\d-\d\d$/.test(date) && !isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date),'日期无效');
requireInput(!opts.wechat || /^https:\/\/mp\.weixin\.qq\.com\/s\/[\w-]+$/.test(opts.wechat),'请填写公众号公开文章短链接');
const title = opts.title ?? (opts.from && basename(opts.from, '.md'));
requireInput(title?.trim(),'请填写 --title 或用 --from 指定 Markdown 定稿');
const id = date.slice(0,4) + '/' + slug;
const path = join('src/content/posts',id+'.md');
const assets = 'public/post/'+id+'/img';
requireInput(!existsSync(path) && !existsSync(assets),'同名文章或图片目录已存在，请核对 slug。');

const images = new Map();
let body = '';
if (opts.from) {
  const source = realpathSync(opts.from);
  const root = dirname(source);
  requireInput(source.endsWith('.md'),'只支持单篇 Markdown 文件');
  body = readFileSync(source,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n').replace(/^---\n[\s\S]*?\n---(?:\n|$)/,'').trim();
  if (body.startsWith('# '+title+'\n')) body=body.slice(title.length+3).trim();
  requireInput(body && !/%%|<!--|mp\.weixin\.qq\.com\/cgi-bin\/|file:\/\/|\/Users\/|obsidian:\/\/|(?:[?&]token=)/i.test(body),'内容为空或含注释、本机路径或非公开链接，请先核对原稿。');
  function image(raw, caption) {
    if (/^https?:\/\//.test(raw)) return '!['+caption+']('+raw+')';
    const local = decodeURIComponent(raw);
    const file = realpathSync(resolve(root,local));
    const ext = extname(file).toLowerCase();
    requireInput(!relative(root,file).split(sep).includes('..') && /^\.(?:jpe?g|gif|png|avif|webp)$/.test(ext),'仅复制原稿所在目录内的图片 '+local);
    if (!images.has(file)) images.set(file, String(images.size+1).padStart(2,'0') + ext);
    return '!['+(caption || basename(local,extname(local)))+'](/post/'+id+'/img/'+images.get(file)+')';
  }
  let fence='';
  body=body.split('\n').map(line=>{
    const marker=line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim()===marker) fence='';
      return line;
    }
    if (marker) { fence=marker; return line; }
    const converted=line.replace(/!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|!\[([^\]]*)\]\(([^)]+)\)/g,
      (_,wiki,label,alt,url) => image(wiki ?? url,(label ?? alt ?? '').replace(/(?:^|\|)\d+(?:x\d+)?$/,'')));
    requireInput(!/\[\[|^>\s*\[!|^# /.test(converted),'请先处理双链、提示块或重复一级标题，再导入。');
    return converted;
  }).join('\n');
  requireInput(!fence, '代码围栏没有闭合');
}

const category=opts.category ?? '思考';
const fields = {title,date,author,summary:opts.summary ?? '待填写摘要',categories:[category],
  tags:(opts.tags ?? category).split(/[,，]/).map(s=>s.trim()).filter(Boolean),wechat:opts.wechat,draft:true};
const header = Object.entries(fields).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n');
mkdirSync(dirname(path),{recursive:true});
if (images.size) mkdirSync(assets,{recursive:true});
for (const [source,name] of images) copyFileSync(source,join(assets,name),constants.COPYFILE_EXCL);
writeFileSync(path, '---\n'+header+'\n---\n\n'+body+'\n',{flag:'wx'});
console.log(`已创建草稿 ${path}，复制 ${images.size} 张图片。发布前请核对摘要、标签、隐私和图片，再改为 draft: false。`);
