import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import { XMLValidator } from 'fast-xml-parser';
import { parse } from 'parse5';
import { origin, author, name, twitter, paper, defaultShareImage, shareImages } from '../src/site.mjs';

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

const postByPage = new Map();
for (const post of posts) {
  const dir = decodeURIComponent(new URL(post.url).pathname).slice(1);
  postByPage.set(dir+'index.html', post);
  const md = read(dir+'index.md');
  const page = read(dir+'index.html');
  assert.equal(post.markdown,post.url+'index.md');
  assert(llms.includes(']('+post.markdown+')') && feed.includes('<link>'+post.url+'</link>'), post.url);
  assert(md.startsWith('# '+post.title+'\n') && md.includes('[原文]('+post.url+')'),post.url);
  assert(page.includes('href="'+post.markdown+'"') && page.includes('rel="canonical" href="'+post.url+'"'), post.url);
  assert(!/mp\.weixin\.qq\.com\/cgi-bin\/|file:\/\/\/Users\/|!\[\[|{{[<%]\s*(?:figure|admonition)/.test(md), '发现本地嵌入或后台链接 '+dir);
  if (post.wechat) assert(md.includes(post.wechat) && page.includes(post.wechat),dir);
}

// 分享卡片须直接出现在 HTML 中，爬虫无需执行脚本。
const sizes = new Map();
for (const image of Object.values(shareImages)) {
  const path = new URL(image.url).pathname.slice(1);
  const size = await imageMetadata(readFileSync(join('dist', path)), path);
  assert.deepEqual([size.format, size.width, size.height], ['png', 1200, 630], path);
  sizes.set(path, size);
}
assert.equal(sizes.size, 4, '四季分享图应各有一个独立网址');
async function verifyHead(doc, file) {
  const head = doc.childNodes.find(n => n.tagName === 'html').childNodes.find(n => n.tagName === 'head');
  const metas = head.childNodes.filter(n => n.tagName === 'meta')
    .map(n => Object.fromEntries(n.attrs.map(a => [a.name, a.value])));
  if (metas.some(m => m['http-equiv'] === 'refresh')) return; // 旧网址跳转页
  const get = (key, media) => {
    const attr = /^(og|article):/.test(key) ? 'property' : 'name';
    const matches = metas.filter(m => m[attr] === key && m.media === media);
    assert.equal(matches.length, 1, file+' '+key);
    assert(matches[0].content?.trim(), file+' '+key);
    return matches[0].content;
  };
  const post = postByPage.get(file);
  const expected = {
    author, 'og:site_name': name, 'og:locale': 'zh_CN', 'og:type': post ? 'article' : 'website',
    'twitter:card': 'summary_large_image', 'twitter:site': twitter, 'twitter:creator': twitter,
    'og:description': get('description'),
  };
  for (const [key, value] of Object.entries(expected)) assert.equal(get(key), value, file+' '+key);
  for (const [mode, color] of Object.entries(paper)) assert.equal(get('theme-color', '(prefers-color-scheme: '+mode+')'), color, file);
  for (const key of ['title','description','image','image:alt']) assert.equal(get('twitter:'+key), get('og:'+key), file);
  const image = new URL(get('og:image'));
  assert(['http:', 'https:'].includes(image.protocol), file);
  assert.equal(image.href, post ? post.ogImage : defaultShareImage.url, file);
  if (image.origin === origin) {
    const path = decodeURIComponent(image.pathname).slice(1).normalize('NFC');
    assert(files.has(path), file+' → '+path);
    if (!sizes.has(path)) sizes.set(path, await imageMetadata(readFileSync(join('dist', path)), path));
    const {width, height} = sizes.get(path);
    assert.equal(get('og:image:width'), String(width), file);
    assert.equal(get('og:image:height'), String(height), file);
  }
  if (!post && file !== 'index.html') return;
  const script = head.childNodes.find(n => n.tagName === 'script' && n.attrs.some(a => a.name === 'type' && a.value === 'application/ld+json'));
  const ld = JSON.parse(script?.childNodes[0]?.value ?? '{}');
  assert.equal(ld.author?.name, author, file);
  assert.equal(ld.image, image.href, file);
  if (!post) return;
  assert.equal(get('og:url'), post.url, file);
  assert.equal(get('og:title'), post.title, file);
  assert.equal(get('og:description'), post.summary, file);
  assert.equal(get('article:author'), author, file);
  assert.equal(get('article:published_time'), post.date+'T00:00:00+08:00', file);
  assert.equal(get('article:modified_time'), post.updated+'T00:00:00+08:00', file);
  assert.deepEqual(metas.filter(m => m.property === 'article:tag').map(m => m.content), post.tags, file);
  const fields = { '@type':'BlogPosting', headline:post.title, url:post.url, description:post.summary, datePublished:post.date, dateModified:post.updated, keywords:post.tags, articleSection:post.categories, sameAs:post.wechat };
  for (const key in fields) assert.deepEqual(ld[key], fields[key], file+' '+key);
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
  if(file.endsWith('.html')) {
    const doc = parse(read(file));
    await verifyHead(doc, file);
    visit(doc,file,new Set());
  }
  if(file.endsWith('.xml')) assert.deepEqual(XMLValidator.validate(read(file)), true, file);
  if(file.startsWith('post/') && file.endsWith('/index.md')) {
    assert(urls.has(origin+'/'+file.slice(0,-8)), '发现不在索引中的文章 '+file);
  }
}
console.log(`通过检查。${posts.length} 篇文章，${links} 处站内引用，${sizes.size} 张站内分享图，Markdown、分享卡片、结构化数据、RSS、站点地图和搜索索引一致。`);
