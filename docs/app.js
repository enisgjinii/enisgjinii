const P = window.PROJECTS;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const gs = window.gsap && window.ScrollTrigger && window.SplitText && window.Flip;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shots = P.filter((p) => p.img);
const byImg = Object.fromEntries(shots.map((p) => [p.img, p]));

/* ---------- content ---------- */
const wall = $('#wall');
for (let c = 0; c < 4; c++) {
  const col = document.createElement('div');
  col.innerHTML = shots.filter((_, i) => i % 4 === c).slice(0, 12).map((p) => `<img src="img/${p.img}.jpg" alt="" loading="lazy" width="800" height="500">`).join('');
  wall.append(col);
}
$('#track').innerHTML = shots.filter((p) => p.cat === '3D').slice(0, 10).map((p) =>
  `<article data-id="${P.indexOf(p)}" tabindex="0" role="button"><div class="shot"><img src="img/${p.img}.jpg" alt="${esc(p.title)}" loading="lazy" width="800" height="500"></div><div class="txt"><p class="meta">${esc(p.kind)}</p><h3>${esc(p.title)}</h3><p>${esc(p.line)}</p></div></article>`).join('');
$('#stack').innerHTML = ['salonza', 'novodach', 'anen', 'ari', 'gkau', 'clickhome'].map((k) => byImg[k]).filter(Boolean).map((p) =>
  `<article><div><p class="meta">${esc(p.tech)}</p><h3>${esc(p.title)}</h3><p>${esc(p.line)}</p><a class="pill" href="${esc(p.url)}">Visit</a></div><img src="img/${p.img}.jpg" alt="${esc(p.title)}" loading="lazy" width="800" height="500"></article>`).join('');

/* ---------- quick look ---------- */
const look = $('#look');
function open(i) {
  const p = P[i];
  look.innerHTML = `<button class="close" aria-label="Close">✕</button>${p.img ? `<img src="img/${p.img}.jpg" alt="${esc(p.title)}">` : ''}<div class="txt"><p class="meta">${esc([p.kind, p.cat, p.tech].filter(Boolean).join(' · '))}</p><h3>${esc(p.title)}</h3><p>${esc(p.line)}</p><div class="row" style="justify-content:flex-start">${p.url ? `<a class="pill" href="${esc(p.url)}" target="_blank" rel="noopener">Open project</a>` : ''}${p.code ? `<a class="pill ghost" href="${esc(p.code)}" target="_blank" rel="noopener">View code</a>` : ''}</div></div>`;
  look.showModal();
  if (gs && !calm) gsap.from(look, { scale: 0.92, y: 30, opacity: 0, duration: 0.5, ease: 'expo.out' });
}
look.addEventListener('click', (e) => { if (e.target === look || e.target.closest('.close')) look.close(); });
document.addEventListener('click', (e) => { const el = e.target.closest('[data-id]'); if (el) open(+el.dataset.id); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('article[data-id]')) { e.preventDefault(); open(+e.target.dataset.id); } });

/* ---------- library ---------- */
const grid = $('#grid');
const cats = ['All', ...new Set(P.map((p) => p.cat))];
let cat = 'All', term = '', limit = 24;
$('#filters').innerHTML = cats.map((c) => `<button aria-pressed="${c === 'All'}">${c}</button>`).join('');
grid.innerHTML = P.map((p, i) =>
  `<button class="card" data-id="${i}" data-flip-id="p${i}"><span class="thumb">${p.img ? `<img src="img/${p.img}.jpg" alt="" loading="lazy" width="800" height="500">` : `<span class="mono">${esc(p.title.slice(0, 2))}</span>`}</span><span class="txt"><span class="meta">${esc(p.kind || p.cat)}</span><h3>${esc(p.title)}</h3><p>${esc(p.line)}</p></span></button>`).join('');
const cards = $$('.card', grid);
function render(animate) {
  const state = animate && gs && !calm ? Flip.getState(cards) : null;
  const hit = P.map((p) => (cat === 'All' || p.cat === cat) && `${p.title} ${p.line} ${p.tech}`.toLowerCase().includes(term));
  let shown = 0;
  cards.forEach((c, i) => { const on = hit[i] && shown < limit; if (on) shown++; c.style.display = on ? '' : 'none'; });
  const total = hit.filter(Boolean).length;
  $('#count').textContent = total ? `${shown} of ${total} projects` : 'No projects match.';
  $('#more').hidden = shown >= total;
  if (state) Flip.from(state, { duration: 0.55, ease: 'expo.out', absolute: false, onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.45 }), onComplete: () => ScrollTrigger.refresh() });
  else if (gs) ScrollTrigger.refresh();
}
$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  cat = b.textContent; limit = 24;
  $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render(true);
});
$('#q').addEventListener('input', (e) => { term = e.target.value.trim().toLowerCase(); limit = 24; render(true); });
$('#more').addEventListener('click', () => { limit += 24; render(true); });
render(false);

/* ---------- command palette ---------- */
const pal = $('#palette'), input = $('input', pal), list = $('ul', pal);
let sel = 0, found = [];
function search() {
  const t = input.value.toLowerCase();
  found = P.map((p, i) => [p, i]).filter(([p]) => `${p.title} ${p.line}`.toLowerCase().includes(t)).slice(0, 12);
  sel = Math.max(0, Math.min(sel, found.length - 1));
  list.innerHTML = found.map(([p], n) => `<li><button role="option" aria-selected="${n === sel}" data-n="${n}"><span>${esc(p.title)}</span><span>${esc(p.cat)}</span></button></li>`).join('');
  $('[aria-selected=true]', list)?.scrollIntoView({ block: 'nearest' });
}
const pick = (n) => { if (!found[n]) return; pal.close(); open(found[n][1]); };
const openPalette = () => { if (look.open) look.close(); input.value = ''; sel = 0; search(); pal.showModal(); };
$('#open-palette').addEventListener('click', openPalette);
input.addEventListener('input', () => { sel = 0; search(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel += e.key === 'ArrowDown' ? 1 : -1; search(); }
  if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
});
list.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) pick(+b.dataset.n); });
pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPalette(); } });

$('#theme').addEventListener('click', () => {
  const root = document.documentElement;
  const flip = () => { root.dataset.theme = localStorage.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; };
  document.startViewTransition && !calm ? document.startViewTransition(flip) : flip();
});

/* ---------- motion ---------- */
if (gs) {
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
  gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.defaults({ ease: 'expo.out' });
    const title = SplitText.create('.hero .line', { type: 'words,chars' });
    gsap.timeline()
      .from(title.chars, { yPercent: 70, opacity: 0, filter: 'blur(14px)', duration: 1.3, stagger: 0.022 })
      .from('.hero .rise', { y: 40, opacity: 0, duration: 1.1, stagger: 0.12 }, '-=1');
    gsap.to('.hero', { opacity: 0.1, scale: 0.94, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'bottom 80%', end: 'bottom 10%', scrub: true } });

    $$('#wall > div').forEach((col, i) => gsap.fromTo(col, { yPercent: i % 2 ? -38 : 0 }, { yPercent: i % 2 ? 0 : -38, ease: 'none', scrollTrigger: { trigger: wall, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }));

    gsap.timeline({ scrollTrigger: { trigger: '#zoom', start: 'top top', end: '+=120%', pin: true, scrub: 0.6 } })
      .fromTo('#zoom figure', { scale: 0.55, rotateX: 24, transformPerspective: 1200 }, { scale: 1, rotateX: 0, ease: 'none' })
      .from('#zoom .cap', { opacity: 0, y: 30, duration: 0.25 }, '-=0.2')
      .to({}, { duration: 0.3 });

    const words = SplitText.create('#statement', { type: 'words' });
    gsap.fromTo(words.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#statement', start: 'top 75%', end: 'bottom 45%', scrub: true } });

    $$('.head, .end').forEach((el) => gsap.from(el.children, { y: 60, opacity: 0, duration: 1.1, stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 85%' } }));

    $$('.marquee div').forEach((el, i) => {
      el.innerHTML += el.innerHTML + el.innerHTML;
      gsap.fromTo(el, { xPercent: i ? -45 : 0 }, { xPercent: i ? 0 : -45, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
    });

    gsap.set('.bento > div', { y: 70, opacity: 0, scale: 0.96 });
    ScrollTrigger.batch('.bento > div', { start: 'top 90%', once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, scale: 1, duration: 1, stagger: 0.09 }) });
    gsap.set('.cube', { rotateX: -22, transformPerspective: 700 });
    gsap.to('.cube', { rotateY: 360, duration: 14, repeat: -1, ease: 'none' });
    gsap.from('.draw', { strokeDasharray: 327, strokeDashoffset: 327, duration: 2, scrollTrigger: { trigger: '.dial', start: 'top 85%' } });
    gsap.set('.draw', { strokeDasharray: 327 });
    $$('[data-count]').forEach((el) => {
      const s = { n: 0 };
      gsap.to(s, { n: +el.dataset.count, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(s.n).toLocaleString('en-US'); }, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    gsap.from('.process .rail i', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.process', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    $$('.process li').forEach((li) => gsap.from(li, { x: 40, opacity: 0, duration: 1, scrollTrigger: { trigger: li, start: 'top 80%' } }));
  });

  mm.add('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)', () => {
    const gallery = $('#work'), track = $('#track');
    gallery.classList.add('pinned');
    const run = () => track.scrollWidth - innerWidth;
    const move = gsap.to(track, { x: () => -run(), ease: 'none', scrollTrigger: { trigger: gallery, start: 'top top', end: () => '+=' + run(), pin: true, scrub: 0.5, invalidateOnRefresh: true } });
    $$('.shot img', track).forEach((img) => gsap.fromTo(img, { xPercent: -10 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: img.closest('article'), containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }));
    const stack = $$('.stack article');
    stack.slice(0, -1).forEach((card, i) => gsap.to(card, { scale: 0.9, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: stack[i + 1], start: 'top bottom', end: 'top 90px', scrub: true } }));
    // Keyboard users: scroll the page so a focused card slides into view.
    const reveal = (e) => {
      const card = e.target.closest('article'); if (!card) return;
      gallery.scrollLeft = 0;
      const st = move.scrollTrigger;
      const x = card.offsetLeft - (innerWidth - card.offsetWidth) / 2;
      scrollTo(0, st.start + Math.max(0, Math.min(x, run())));
    };
    track.addEventListener('focusin', reveal);
    return () => { track.removeEventListener('focusin', reveal); gallery.classList.remove('pinned'); };
  });

  if (!calm && matchMedia('(pointer: fine)').matches) $$('.magnet').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.25); y((e.clientY - r.top - r.height / 2) * 0.35); });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
  addEventListener('load', () => ScrollTrigger.refresh());
}
