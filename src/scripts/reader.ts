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
function updateReading() {
  const distance = Math.max(1,document.documentElement.scrollHeight - innerHeight);
  progress.style.transform = 'scaleX(' + Math.min(1, scrollY/distance) + ')';
  if (!links.length || !links[0].getClientRects().length) return;
  let index = -1;
  for (const [i, el] of headings.entries()) {
    if (el && el.getBoundingClientRect().top <= 90) index = i;
  }
  if (index === active) return;
  links[active]?.removeAttribute('aria-current');
  active = index;
  if (index === -1) return;
  const link = links[index];
  link.setAttribute('aria-current', 'location');
  const nav = link.parentElement!;
  nav.scrollTop = Math.max(0,link.offsetTop - nav.clientHeight/2);
}
window.addEventListener('scroll', updateReading, {passive:true});
window.addEventListener('resize',updateReading);
updateReading();
