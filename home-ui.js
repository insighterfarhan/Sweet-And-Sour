// ============================================
// HOME UI helpers (v6) – hero fade slider, circular category row, product cards, section layout.
// Pure UI: all data comes from the existing Firestore listeners in index.html.
// ============================================
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { esc };
const snd = n => { try { window.ssSound && window.ssSound(n); } catch (_) {} };

/* ---------------- HERO: fade slider ---------------- */
export function createHero(carousel, track) {
  let slides = [], idx = 0, timer = null, busy = false, interval = 5000, fadeMs = 900, dots = null;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sx = 0, sy = 0, tracking = false;
  carousel.classList.add('ss-hero');

  function build(list, cfg) {
    stop(); slides = list; idx = 0;
    interval = Math.max(2500, +cfg.interval || 5000); fadeMs = reduced ? 1 : Math.min(2000, Math.max(300, +cfg.fadeMs || 900));
    carousel.style.setProperty('--ss-fade', fadeMs + 'ms');
    track.textContent = '';
    list.forEach((s, i) => {
      const el = document.createElement('div');
      el.className = 'hero-slide' + (i === 0 ? ' is-active' : '');
      el.dataset.pos = s.textPos || cfg.textPos || 'bottom-left';
      el.dataset.align = s.textAlign || cfg.align || 'left';
      if (s.image) {
        const img = document.createElement('img');
        img.className = 'ss-hero-img'; img.alt = s.title || 'Banner'; img.decoding = 'async';
        img.loading = i === 0 ? 'eager' : 'lazy'; if (i === 0) img.fetchPriority = 'high';
        img.src = window.optImg ? window.optImg(s.image, 1400) : s.image;
        img.addEventListener('error', () => { if (!img.dataset.t) { img.dataset.t = 1; img.src = s.image; } });
        if (s.fit) img.style.objectFit = s.fit; if (s.position) img.style.objectPosition = s.position;
        el.appendChild(img);
      } else el.style.background = s.bg || 'linear-gradient(135deg,#1A8CFF,#2ECC71)';
      const c = document.createElement('div'); c.className = 'hero-content';
      if (s.titleSize) c.style.setProperty('--ss-banner-title', s.titleSize + 'px');
      if (s.textColor && /^#[0-9a-f]{6}$/i.test(s.textColor)) c.style.setProperty('--ss-banner-color', s.textColor);
      if (s.title) { const h = document.createElement('h3'); h.textContent = s.title; c.appendChild(h); }
      const d = s.description || s.subtitle; if (d) { const p = document.createElement('p'); p.className = 'hero-desc'; p.textContent = d; c.appendChild(p); }
      if (s.cta) { const a = document.createElement('a'); a.className = 'hero-cta'; a.href = s.link || 'products.html'; a.textContent = s.cta + ' '; const ic = document.createElement('i'); ic.className = 'fas fa-arrow-right'; a.appendChild(ic); c.appendChild(a); }
      el.appendChild(c); track.appendChild(el);
    });
    carousel.querySelector('.ss-hero-dots')?.remove();
    if (list.length > 1) {
      dots = document.createElement('div'); dots.className = 'ss-hero-dots';
      list.forEach((_, i) => { const d = document.createElement('i'); if (!i) d.className = 'on'; dots.appendChild(d); });
      carousel.appendChild(dots); start();
    }
  }
  function decoded(el) { const img = el.querySelector('img'); if (!img || img.complete) return Promise.resolve(); return Promise.race([new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }), new Promise(r => setTimeout(r, 1500))]); }
  async function go(n) {
    if (slides.length < 2 || busy) return; busy = true;
    const els = track.children, to = (n + slides.length) % slides.length;
    try { await decoded(els[to]); } catch (_) {}
    els[idx]?.classList.remove('is-active'); els[to]?.classList.add('is-active');
    dots && [...dots.children].forEach((d, i) => d.classList.toggle('on', i === to));
    idx = to; setTimeout(() => { busy = false; }, Math.min(fadeMs, 600));
  }
  function start() { stop(); if (reduced || slides.length < 2) return; timer = setInterval(() => { if (!document.hidden) go(idx + 1); }, interval); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  const onDown = e => { tracking = true; sx = e.clientX; sy = e.clientY; };
  const onUp = e => { if (!tracking) return; tracking = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) { go(idx + (dx < 0 ? 1 : -1)); start(); } };
  carousel.addEventListener('pointerdown', onDown); carousel.addEventListener('pointerup', onUp); carousel.addEventListener('pointercancel', () => { tracking = false; });
  const vis = () => { document.hidden ? stop() : start(); };
  document.addEventListener('visibilitychange', vis);
  return { build, start, stop, destroy() { stop(); document.removeEventListener('visibilitychange', vis); } };
}

/* ---------------- CATEGORY ROW ---------------- */
export function createCategoryRow(row, onSelect) {
  let selected = 'all', lastTick = 0, drag = null, moved = false, built = false;
  const itemW = () => (row.querySelector('.cat-circle')?.offsetWidth || 80) + 14;

  function circle(id, name, imageUrl, icon, isLogo) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cat-circle' + (id === selected ? ' active' : '');
    b.dataset.category = id; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', id === selected ? 'true' : 'false');
    const w = document.createElement('span'); w.className = 'cc-img' + (isLogo ? ' logo' : '');
    if (imageUrl) { const i = document.createElement('img'); i.src = window.optImg ? window.optImg(imageUrl, 200) : imageUrl; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.draggable = false; i.addEventListener('error', () => { if (!i.dataset.t) { i.dataset.t = 1; i.src = imageUrl; } }); w.appendChild(i); }
    else { const ic = document.createElement('i'); ic.className = 'fas ' + (icon || 'fa-tag'); w.appendChild(ic); }
    const n = document.createElement('span'); n.className = 'cc-name'; n.textContent = name;
    b.append(w, n); return b;
  }
  function render(cats, logoUrl) {
    const frag = document.createDocumentFragment();
    frag.appendChild(circle('all', 'ALL', logoUrl, '', true));           // always first, brand logo inside
    cats.forEach(c => frag.appendChild(circle(c.id, c.name, c.imageUrl, c.icon, false)));
    row.textContent = ''; row.appendChild(frag);
    if (!built) bind(); built = true;
    if (selected !== 'all' && !cats.some(c => c.id === selected)) select('all', false);
  }
  function setActive(id) { selected = id; row.querySelectorAll('.cat-circle').forEach(el => { const on = el.dataset.category === id; el.classList.toggle('active', on); el.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
  function select(id, fromUser = true) {
    setActive(id);
    const el = row.querySelector(`.cat-circle[data-category="${CSS.escape(id)}"]`);
    if (el) row.scrollTo({ left: Math.max(0, el.offsetLeft - 6), behavior: 'smooth' });  // selected goes to first visible slot
    if (fromUser) snd('select');
    onSelect(id);
  }
  function bind() {
    row.addEventListener('click', e => { if (moved) { moved = false; return; } const b = e.target.closest('.cat-circle'); if (b) select(b.dataset.category); });
    // mouse drag (touch uses native momentum scrolling)
    row.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, left: row.scrollLeft }; moved = false; });
    window.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); } if (moved) row.scrollLeft = drag.left - dx; });
    const end = () => { if (!drag) return; drag = null; row.classList.remove('dragging'); setTimeout(() => { moved = false; }, 0); };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    row.addEventListener('dragstart', e => e.preventDefault());
    // slide sound: one short tick per item scrolled past (low-priority, never cuts other audio)
    let lastIdx = 0;
    row.addEventListener('scroll', () => { const i = Math.round(row.scrollLeft / itemW()); if (i !== lastIdx) { lastIdx = i; const t = Date.now(); if (t - lastTick > 160) { lastTick = t; snd('slide'); } } }, { passive: true });
    row.addEventListener('keydown', e => { if (e.key === 'ArrowRight') row.scrollBy({ left: itemW(), behavior: 'smooth' }); if (e.key === 'ArrowLeft') row.scrollBy({ left: -itemW(), behavior: 'smooth' }); });
  }
  return { render, select, setActive, get selected() { return selected; } };
}

/* ---------------- PRODUCT CARDS (chunked, lazy, animated) ---------------- */
let io = null;
function observer() {
  if (io) return io;
  io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('ss-in'); io.unobserve(en.target); } }), { rootMargin: '80px 0px', threshold: 0.01 });
  return io;
}
const tokens = new WeakMap();
export function renderCards(grid, products, ctx) {
  const token = {}; tokens.set(grid, token);
  grid.textContent = '';
  if (!products.length) { const d = document.createElement('div'); d.className = 'ss-empty'; d.innerHTML = '<i class="fas fa-box-open" style="font-size:2rem;opacity:.5"></i><br>' + esc(ctx.emptyText || 'No products found'); grid.appendChild(d); return; }
  const cfg = ctx.cfg.card || {}; const btnText = esc((ctx.cfg.button && ctx.cfg.button.text) || 'Add +');
  const outline = ctx.cfg.button && ctx.cfg.button.style === 'outline';
  const CHUNK = 16; let i = 0;
  const io = observer();
  function step() {
    if (tokens.get(grid) !== token) return;                    // a newer render started – stop this one
    const frag = document.createDocumentFragment(), end = Math.min(products.length, i + CHUNK);
    for (; i < end; i++) {
      const p = products[i];
      const card = document.createElement('div'); card.className = 'product-card ss-card ss-enter'; card.dataset.id = p.id || ''; card.style.setProperty('--i', String((i % CHUNK)));
      const disc = p.oldPrice && p.oldPrice > p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
      const raw = p.thumbnail || (p.images && p.images[0] && p.images[0].url) || 'placeholder-product.svg';
      const wl = ctx.isInWishlist(p.id); const out = p.inStock === false;
      const badge = cfg.badge === false ? '' : (p.badgeText ? `<span class="discount-badge">${esc(p.badgeText)}</span>` : disc > 0 ? `<span class="discount-badge">${disc}% OFF</span>` : '');
      card.innerHTML = `${badge}
        <div class="card-top-actions"><button type="button" class="wishlist-btn ${wl ? 'active' : ''}" data-id="${esc(p.id)}" aria-label="Wishlist"><i class="${wl ? 'fas' : 'far'} fa-heart"></i></button></div>
        <div class="product-img"><img alt="${esc(p.name)}" width="300" height="300" loading="lazy" decoding="async"></div>
        <div class="prod-name">${esc(p.name)}</div>
        ${p.nameGu ? `<div class="prod-name-gu">${esc(p.nameGu)}</div>` : ''}
        <div class="prod-category">${esc(p.categoryName || 'Product')}${p.sku ? ' · ' + esc(p.sku) : ''}</div>
        <div style="margin-bottom:.5rem"><span class="prod-price">₹${esc(p.price)}</span>${p.oldPrice && p.oldPrice > p.price ? `<span class="prod-oldprice">₹${esc(p.oldPrice)}</span>` : ''}</div>
        <button type="button" class="ss-add${outline ? ' outline' : ''}" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : btnText}</button>`;
      const img = card.querySelector('img'), box = card.querySelector('.product-img');
      img.addEventListener('load', () => { img.classList.add('ss-loaded'); box.classList.add('ss-done'); });
      img.addEventListener('error', () => { window.imgErr ? window.imgErr(img, raw) : (img.src = 'placeholder-product.svg'); });
      img.src = window.optImg ? window.optImg(raw, 400) : raw;
      card.addEventListener('click', e => { if (e.target.closest('button')) return; if (p.id) window.location.href = `product.html?id=${encodeURIComponent(p.id)}`; });
      card.querySelector('.wishlist-btn').addEventListener('click', e => { e.stopPropagation(); ctx.onWishlist(p.id, e.currentTarget); });
      const add = card.querySelector('.ss-add');
      add.addEventListener('click', e => { e.stopPropagation(); if (!out) ctx.onAdd(p, add); });
      frag.appendChild(card);
      requestAnimationFrame(() => io.observe(card));
    }
    grid.appendChild(frag);
    if (i < products.length) requestAnimationFrame(step);
  }
  step();
}

/* ---------------- SECTIONS: order / visibility / headings / products ---------------- */
export function applySections(cfg, root, getProducts) {
  const secs = cfg.sections || [];
  secs.forEach((s, i) => {
    const el = root.querySelector(`[data-sec="${s.id}"]`); if (!el) return;
    el.style.order = String(i);
    el.dataset.enabled = s.enabled === false ? '0' : '1';
    el.style.setProperty('--ss-sp', Math.min(80, Math.max(0, +s.spacing || 0)) + 'px');
    if (s.bg && /^#[0-9a-f]{6}$/i.test(s.bg)) { el.style.setProperty('--ss-secbg', s.bg); el.classList.add('ss-sec-bg'); } else { el.style.removeProperty('--ss-secbg'); el.classList.remove('ss-sec-bg'); }
    const h = el.querySelector('.ss-title-text'); if (h && s.title) h.textContent = s.title;
    // hidden when disabled by admin OR a product section that has nothing to show
    const empty = el.dataset.empty === '1';
    el.hidden = s.enabled === false || empty;
  });
}
