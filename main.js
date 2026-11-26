// entry point of the exhibition: builds the dom from data.js and wires the scroll choreography
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (selector, root = document) => root.querySelector(selector);
const pad = (n) => String(n).padStart(2, '0');
let lenis = null;

// creates an element with optional class and html
function createEl(tag, className = '', html = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (html) el.innerHTML = html;
  return el;
}

// builds a mono paragraph carrying its own double-exposure copy
function createEchoText(text, tag = 'p') {
  const el = createEl(tag, 'mono echo');
  el.textContent = text;
  el.dataset.echo = text;
  return el;
}

// builds one polaroid: tries local assets/<file> first, falls back to Unsplash placeholder if missing
function createPolaroid(media, figureNumber, rotation) {
  const figure = createEl('figure', 'polaroid');
  figure.dataset.rotation = rotation;
  figure.dataset.photoSlot = PHOTO_DIR + media.file;
  figure.innerHTML = `<span class="slot-num">FIG. ${pad(figureNumber)}</span><div class="frame" data-file="${media.file}"><img alt="${media.caption}" loading="lazy"></div><figcaption>FIG. ${pad(figureNumber)} · ${media.caption}<br>${media.credit}</figcaption>`;
  const frame = $('.frame', figure);
  const img = $('img', figure);
  img.addEventListener('error', () => {
    if (!img.dataset.fallback && media.placeholder) {
      img.dataset.fallback = '1';
      img.src = media.placeholder;
    } else {
      frame.classList.add('missing');
    }
  });
  img.src = PHOTO_DIR + media.file;
  return figure;
}

// renders every chapter section
function buildChapters() {
  let figureNumber = 0;
  const wrapper = $('#chapters');
  CHAPTERS.forEach((chapter, index) => {
    const section = createEl('section', chapter.dark ? 'on-dark' : '');
    section.id = chapter.id;
    section.dataset.title = chapter.title;
    section.dataset.index = index + 1;
    section.dataset.theme = chapter.dark ? 'dark' : 'light';
    section.style.setProperty('--sec-bg', chapter.bg);
    section.style.setProperty('--sec-ink', chapter.ink);
    section.append(createEl('div', 'iris-ring'), createEl('div', 'iris'));
    const sil = createEl('div', 'silhouette', SILHOUETTES[chapter.sil]);
    sil.dataset.speed = '0.12';
    section.append(sil);
    section.append(createEl('p', 'mono-label', `${chapter.kicker} · 1960 a 1969`));
    section.append(createEl('h2', `chapter-title ${chapter.font}`, chapter.title));
    chapter.text.forEach((text) => section.append(createEchoText(text)));
    const facts = createEl('dl', 'ficha');
    facts.innerHTML = chapter.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    section.append(facts);
    if (chapter.feature && typeof buildVintageRadio === 'function') section.append(buildVintageRadio());
    const collage = createEl('div', chapter.film ? 'collage film' : 'collage');
    ARCHIVE_MEDIA[chapter.key].forEach((media, i) => {
      figureNumber += 1;
      collage.append(createPolaroid(media, figureNumber, (i % 2 ? 1 : -1) * (2 + (figureNumber % 3) * 1.4)));
    });
    section.append(collage);
    wrapper.append(section);
  });
}

// renders the closing colophon with share and return actions
function buildColophon() {
  const footer = $('#colophon');
  footer.append(createEl('p', 'mono-label', 'Colofão da exposição'));
  footer.append(createEl('h2', 'f-a', 'FACILIE'));
  footer.append(createEchoText('Palácio de Ciências e Línguas Estrangeiras de Sobral'));
  footer.append(createEchoText('Sobral nos Anos 60 · 1960 a 1969'));
  const actions = createEl('div', 'actions', '<button id="back-top">Voltar ao início (1960)</button><button id="share">Compartilhar página</button>');
  footer.append(actions);
  $('#back-top').addEventListener('click', () => scrollToTarget('#hero'));
  $('#share').addEventListener('click', sharePage);
}

// shares the page through the web share api, falling back to clipboard copy
async function sharePage() {
  const data = { title: 'Sobral nos Anos 60 · FACILIE', url: location.href };
  const button = $('#share');
  try {
    if (navigator.share) return await navigator.share(data);
    await navigator.clipboard.writeText(data.url);
    button.textContent = 'Link copiado';
  } catch (error) { /* share cancelled by the visitor */ }
}

// scrolls to a selector using lenis when available
function scrollToTarget(selector) {
  const el = $(selector);
  if (lenis) lenis.scrollTo(el, { duration: 1.4 });
  else el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}

// builds the catalog drawer and its toggle
function initDrawer() {
  const list = $('#drawer-list');
  const items = [{ id: 'hero', n: '00', t: 'Abertura' }, ...CHAPTERS.map((c, i) => ({ id: c.id, n: pad(i + 1), t: c.title })), { id: 'colophon', n: '08', t: 'Colofão' }];
  list.innerHTML = items.map((it) => `<li><button data-target="#${it.id}"><span>${it.n}</span><span>${it.t}</span></button></li>`).join('');
  const button = $('#menu-btn');
  const drawer = $('#drawer');
  const toggle = (open) => {
    drawer.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  button.addEventListener('click', () => toggle(drawer.hidden));
  list.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    toggle(false);
    scrollToTarget(target.dataset.target);
  });
}

// opens each chapter with a concentric iris reveal tied to scroll progress
function initIris() {
  document.querySelectorAll('#chapters section').forEach((section) => {
    const layers = [$('.iris', section), $('.iris-ring', section)];
    const setRadius = (progress) => {
      const y = window.innerHeight * 0.5 - section.getBoundingClientRect().top;
      layers[0].style.clipPath = `circle(${progress * 150}vmax at 50% ${y}px)`;
      layers[1].style.clipPath = `circle(${Math.min(1, progress * 1.12) * 150}vmax at 50% ${y}px)`;
    };
    if (reduceMotion) return layers.forEach((l) => (l.style.clipPath = 'none'));
    setRadius(0);
    ScrollTrigger.create({
      trigger: section,
      start: 'top 90%',
      end: 'top 15%',
      scrub: true,
      onUpdate: (self) => setRadius(self.progress),
      onLeave: () => layers.forEach((l) => (l.style.clipPath = 'none')),
      onLeaveBack: () => setRadius(0)
    });
  });
}

// applies parallax to polaroids and silhouettes using transform only
function initParallax() {
  document.querySelectorAll('.polaroid').forEach((el, i) => {
    gsap.set(el, { rotation: parseFloat(el.dataset.rotation) });
    if (reduceMotion) return;
    gsap.to(el, { yPercent: i % 2 ? -8 : 8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (reduceMotion) return;
  document.querySelectorAll('.silhouette').forEach((el) => {
    gsap.fromTo(el, { yPercent: 6 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

// updates the persistent counter as chapters enter the viewport center
function initCounter() {
  const counter = $('#counter');
  const sections = [$('#hero'), ...document.querySelectorAll('#chapters section'), $('#colophon')];
  sections.forEach((section, i) => {
    ScrollTrigger.create({ trigger: section, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) counter.textContent = `${pad(Math.min(i, 7))}/07`; } });
  });
}

// maps scroll velocity to the vertical offset of the double-exposure echo
function initEcho(velocity) {
  if (Math.abs(velocity) < 0.15) {
    document.documentElement.style.setProperty('--echo', '0px');
    document.documentElement.style.setProperty('--echo-opacity', '0');
    return;
  }
  const offset = Math.max(-8, Math.min(8, velocity * 0.7));
  document.documentElement.style.setProperty('--echo', `${offset.toFixed(1)}px`);
  document.documentElement.style.setProperty('--echo-opacity', '0.22');
}

// runs the typographic slot-machine opening and releases the page quickly
function runPreloader() {
  const loader = $('#loader');
  const yearEl = $('#loader-year');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((evt) => window.removeEventListener(evt, finish));
    gsap.to(loader, { clipPath: 'circle(0vmax at 50% 50%)', duration: reduceMotion ? 0.01 : 0.7, ease: 'power3.inOut', onComplete: () => loader.remove() });
  };
  if (reduceMotion) return finish();
  const timeline = gsap.timeline({ onComplete: finish });
  timeline.fromTo('.rings i', { scale: 1.6, opacity: 0 }, { scale: 0.2, opacity: 1, duration: 2.1, stagger: 0.12, ease: 'power2.in' }, 0);
  PRELOADER_STEPS.forEach(([year, font], i) => {
    timeline.call(() => { yearEl.textContent = year; yearEl.className = font; }, null, i * 0.3);
  });
  timeline.to({}, { duration: 0.2 });
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((evt) => window.addEventListener(evt, finish, { passive: true }));
}

// configures lenis and keeps it in sync with the scrolltrigger ticker
function initScroll() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (reduceMotion) return;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', (e) => { ScrollTrigger.update(); initEcho(e.velocity); });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// starts the whole experience
function init() {
  $('#hero-text').textContent = HERO_TEXT;
  $('#hero-text').dataset.echo = HERO_TEXT;
  $('.silhouette[data-sil=river]').innerHTML = SILHOUETTES.river;
  buildChapters();
  buildColophon();
  initDrawer();
  initScroll();
  runPreloader();
  initIris();
  initParallax();
  initCounter();
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    ScrollTrigger.refresh();
  });
  // draws the thread and refreshes ScrollTrigger after fonts and layout settle
  const scrollThread = typeof initScrollThread === 'function' ? initScrollThread('#app', '#scroll-thread') : null;
  const refreshLayout = () => {
    if (scrollThread) scrollThread.refresh();
    ScrollTrigger.refresh();
  };
  window.addEventListener('load', refreshLayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshLayout);
}

document.addEventListener('DOMContentLoaded', init);
