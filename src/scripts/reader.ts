const lightbox = document.querySelector<HTMLDialogElement>('#lightbox')!;
const expanded = lightbox.querySelector('img')!;
lightbox.onclick = () => lightbox.close();
document.querySelectorAll<HTMLImageElement>('.prose img').forEach((img, index) => {
  if (index) img.loading = 'lazy';
  if (img.closest('a')) return;
  img.tabIndex = 0;
  img.setAttribute('role','button');
  img.setAttribute('aria-label','放大图片 ' + img.alt);
  img.onclick = () => {
    expanded.src = img.currentSrc;
    expanded.alt = img.alt;
    lightbox.showModal();
  };
  img.onkeydown = e => {
    if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); }
  };
});

const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc nav a')];
const headings = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
const progress = document.querySelector<HTMLElement>('.reading-progress')!;
let active = -1;

function currentSection(atEnd: boolean) {
  const marker = Math.min(160, innerHeight * 0.2);
  let index = -1;
  for (const [i, heading] of headings.entries()) {
    if (!heading) continue;
    if (heading.getBoundingClientRect().top > marker) break;
    index = i;
  }
  if (!atEnd) return index;

  // 短章节滚不到阅读线。页底优先保留点选的末段锚点，自然滚动则选最后一节。
  const target = headings.findIndex((heading, i) => i > index && heading?.matches(':target'));
  return target >= 0 ? target : headings.length - 1;
}

function updateReading() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  const fraction = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
  progress.style.transform = 'scaleX(' + fraction + ')';
  if (!links.length || !links[0].getClientRects().length) return;
  const index = currentSection(distance > 0 && scrollY >= distance - 1);
  if (index === active) return;
  links[active]?.removeAttribute('aria-current');
  active = index;
  if (index === -1) return;
  const link = links[index];
  link.setAttribute('aria-current', 'location');
  const nav = link.parentElement!;
  if (link.offsetTop < nav.scrollTop || link.offsetTop + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
    nav.scrollTop = link.offsetTop - (nav.clientHeight - link.offsetHeight) / 2;
  }
}
window.addEventListener('scroll', updateReading, {passive:true});
window.addEventListener('resize',updateReading);
window.addEventListener('hashchange', updateReading);
// 延迟加载的插图也会改变章节位置和阅读进度。
new ResizeObserver(updateReading).observe(document.querySelector('.prose')!);
updateReading();
