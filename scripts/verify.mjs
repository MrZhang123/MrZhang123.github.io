import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { XMLValidator } from 'fast-xml-parser';
import { parse } from 'parse5';
import { origin } from '../src/site.mjs';

const read = path => readFileSync(join('dist',path),'utf8');
const files = new Set(readdirSync('dist',{ recursive:true })
  .filter(file => statSync(join('dist',file)).isFile())
  .map(file => file.split(sep).join('/').normalize('NFC')));
const posts = JSON.parse(read('index.json'));
const llms = read('llms.txt');
const sitemap = read('sitemap.xml');
const feed = read('index.xml');
const urls = new Set(posts.map(post => post.url));
const routes = new Set([...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(m => m[1]).filter(url => new URL(url).pathname.match(/^\/post\/.+/)));
assert(posts.length > 0 && urls.size === posts.length, '文章索引为空或有重复网址');
assert.deepEqual(routes, urls, '站点地图和文章索引不一致');
const pagefind = JSON.parse(read('pagefind/pagefind-entry.json'));
assert.equal(Object.values(pagefind.languages).reduce((n, entry) => n + entry.page_count, 0), posts.length, '搜索索引有遗漏');

for (const post of posts) {
  const dir = decodeURIComponent(new URL(post.url).pathname).slice(1);
  const md = read(dir+'index.md');
  const page = read(dir+'index.html');
  assert.equal(post.markdown,post.url+'index.md');
  assert(llms.includes(']('+post.markdown+')') && feed.includes('<link>'+post.url+'</link>'), post.url);
  assert(md.startsWith('# '+post.title+'\n') && md.includes('[原文]('+post.url+')'),post.url);
  assert(page.includes('href="'+post.markdown+'"') && page.includes('rel="canonical" href="'+post.url+'"'), post.url);
  assert(!/mp\.weixin\.qq\.com\/cgi-bin\/|file:\/\/\/Users\/|!\[\[|{{[<%]\s*(?:figure|admonition)/.test(md), '发现本地嵌入或后台链接 '+dir);
  const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '{}');
  const fields = { '@type':'BlogPosting', headline:post.title, url:post.url, description:post.summary, datePublished:post.date, dateModified:post.updated, keywords:post.tags, articleSection:post.categories, sameAs:post.wechat };
  for (const key in fields) assert.deepEqual(ld[key], fields[key], dir+' '+key);
  assert.equal(ld.author.name,post.author);
  if (post.wechat) assert(md.includes(post.wechat) && page.includes(post.wechat),dir);
}

// 按 Linux 区分大小写，检查所有静态页面的站内链接、脚本和图片。
let links=0;
function visit(node,file,ids) {
  for (const attr of node.attrs ?? []) {
    // 正文标题会自动生成锚点，避免与搜索框等页面控件重名。
    if (attr.name === 'id') {
      assert(!ids.has(attr.value), file+' 中存在重复的 id #'+attr.value);
      ids.add(attr.value);
    }
    if (!['href','src'].includes(attr.name) || !attr.value) continue;
    // 旧教程含 localhost 模板表达式，外站和示例地址不在站内检查范围内。
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(attr.value) && !attr.value.startsWith(origin + '/')) continue;
    const url = new URL(attr.value, origin + '/' + file);
    if (url.origin !== origin) continue;
    let path = decodeURIComponent(url.pathname).slice(1).normalize('NFC');
    if (!path || path.endsWith('/')) path+='index.html';
    assert(files.has(path) || files.has(path+'/index.html'), file+' → '+attr.value);
    links++;
  }
  for (const child of node.childNodes ?? []) visit(child,file,ids);
}
for (const file of files) {
  if(file.endsWith('.html')) visit(parse(read(file)),file,new Set());
  if(file.endsWith('.xml')) assert.deepEqual(XMLValidator.validate(read(file)), true, file);
  if(file.startsWith('post/') && file.endsWith('/index.md')) {
    assert(urls.has(origin+'/'+file.slice(0,-8)), '发现不在索引中的文章 '+file);
  }
}
console.log(`通过检查。${posts.length} 篇文章，${links} 处站内引用，Markdown、结构化数据、RSS、站点地图和搜索索引一致。`);
