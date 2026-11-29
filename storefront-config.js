// ============================================
// STOREFRONT CONFIG - themes + site settings (Firestore: siteSettings/storefront)
// Backward compatible: if the document does not exist, the CURRENT design is used.
// Public pages only READ the published doc. Draft is admin-only (siteSettings/storefrontDraft).
// ============================================
import { db, doc, getDoc, setDoc, onSnapshot, serverTimestamp } from './firebase-config.js';

export const THEMES = {
  default: { label: 'Current (Blue)', primary: '#1A8CFF', secondary: '#FFC107', background: '#F8FAFC', text: '#2D1B18', card: '#FFFFFF', navBg: '#FFFFFF', navText: '#2D1B18' },
  maroon:  { label: 'Maroon & Gold', primary: '#7A1F2B', secondary: '#E8A317', background: '#FFFBF5', text: '#2B1A1A', card: '#FFFFFF', navBg: '#7A1F2B', navText: '#FFFFFF' },
  green:   { label: 'Green & Lemon', primary: '#1F6F43', secondary: '#FFD23F', background: '#FFFFFF', text: '#12301F', card: '#FFFFFF', navBg: '#1F6F43', navText: '#FFFFFF' },
  clean:   { label: 'Clean White with Red', primary: '#D62828', secondary: '#1A1A1A', background: '#FFFFFF', text: '#1A1A1A', card: '#FFFFFF', navBg: '#FFFFFF', navText: '#1A1A1A' }
};

export const SECTION_DEFS = [
  { id: 'bestSellers', title: 'Best Sellers', filter: 'bestSeller' },
  { id: 'newArrivals', title: 'New Arrivals', filter: 'newArrival' },
  { id: 'offers', title: 'Special Discounts', filter: 'discount' },
  { id: 'allProducts', title: 'All Products', filter: 'all' },
  { id: 'featured', title: 'Featured Products', filter: 'featured' },
  { id: 'trust', title: 'Why Choose Us', filter: null },
  { id: 'wholesale', title: 'Wholesale & Retail', filter: null },
  { id: 'reviews', title: 'Customer Reviews', filter: null },
  { id: 'store', title: 'Visit Our Store', filter: null }
];

export function defaultConfig() {
  return {
    schema: 1,
    activeTheme: 'default',
    previousTheme: 'default',
    colors: {},                       // custom overrides: primary, secondary, background, text, card
    button: { radius: 10, style: 'solid', text: 'Add +' },
    typography: { heading: 'Poppins', body: 'Poppins', baseSize: 16 },
    header: { height: 80, showSearchIcon: true },
    banner: { height: 280, fit: 'cover', position: 'center', interval: 5000, fadeMs: 900, first: 0,
              textPos: 'bottom-left', align: 'left', titleSize: 26, color: '#FFFFFF' },
    card: { layout: 'vertical', aspect: '1 / 1', imageFit: 'cover', radius: 14, borderColor: '#E2E8F0',
            bg: '', nameSize: 14, priceSize: 16, badge: true, perRowDesktop: 4, perRowMobile: 2 },
    sections: SECTION_DEFS.map((s, i) => ({ id: s.id, enabled: true, title: s.title, order: i, limit: 0, bg: '', spacing: 24, productIds: [] })),
    footer: { creatorName: 'Farhan', creatorWhatsapp: '918849668317' }
  };
}

function deepMerge(base, over) {
  if (!over || typeof over !== 'object') return base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const k of Object.keys(over)) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = deepMerge(base[k], over[k]);
    else out[k] = over[k];
  }
  return out;
}

export function normalizeConfig(raw) {
  const cfg = deepMerge(defaultConfig(), raw || {});
  // make sure every known section exists (new sections added later still show up)
  const have = new Set((cfg.sections || []).map(s => s.id));
  SECTION_DEFS.forEach((d, i) => { if (!have.has(d.id)) cfg.sections.push({ id: d.id, enabled: true, title: d.title, order: 100 + i, limit: 0, bg: '', spacing: 24, productIds: [] }); });
  cfg.sections = cfg.sections.filter(s => SECTION_DEFS.some(d => d.id === s.id)).sort((a, b) => a.order - b.order);
  return cfg;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export function safeColor(v, fb = '') { return typeof v === 'string' && HEX.test(v) ? v : fb; }

// Applies theme + customisation as CSS variables. data-ss-theme="default" => NO overrides (current look kept).
export function applyConfig(cfg, root = document.documentElement) {
  cfg = normalizeConfig(cfg);
  const t = THEMES[cfg.activeTheme] || THEMES.default;
  root.setAttribute('data-ss-theme', cfg.activeTheme in THEMES ? cfg.activeTheme : 'default');
  const c = { ...t, ...Object.fromEntries(Object.entries(cfg.colors || {}).filter(([, v]) => HEX.test(v))) };
  const rec = {};
  const set = (k, v) => { root.style.setProperty(k, v); rec[k] = v; };
  const customised = cfg.activeTheme !== 'default' || Object.keys(cfg.colors || {}).length > 0;
  if (customised) {
    set('--ss-primary', c.primary); set('--ss-secondary', c.secondary); set('--ss-bg', c.background);
    set('--ss-text', c.text); set('--ss-card', c.card); set('--ss-nav-bg', c.navBg); set('--ss-nav-text', c.navText);
    root.classList.add('ss-themed');
  } else {
    ['--ss-primary','--ss-secondary','--ss-bg','--ss-text','--ss-card','--ss-nav-bg','--ss-nav-text'].forEach(k => root.style.removeProperty(k));
    root.classList.remove('ss-themed');
  }
  root.setAttribute('data-ss-card', cfg.card.layout === 'compact' ? 'compact' : 'standard');
  set('--ss-btn-radius', (+cfg.button.radius || 0) + 'px');
  set('--ss-header-h', Math.min(120, Math.max(56, +cfg.header.height || 72)) + 'px');
  set('--ss-banner-h', Math.min(600, Math.max(140, +cfg.banner.height || 280)) + 'px');
  set('--ss-banner-fit', ['cover', 'contain'].includes(cfg.banner.fit) ? cfg.banner.fit : 'cover');
  set('--ss-banner-pos', String(cfg.banner.position || 'center').replace(/[^a-z% 0-9-]/gi, ''));
  set('--ss-banner-title', (+cfg.banner.titleSize || 26) + 'px');
  set('--ss-banner-color', safeColor(cfg.banner.color, '#FFFFFF'));
  set('--ss-card-aspect', String(cfg.card.aspect || '1 / 1').replace(/[^0-9 /.]/g, ''));
  set('--ss-card-fit', ['cover', 'contain'].includes(cfg.card.imageFit) ? cfg.card.imageFit : 'cover');
  set('--ss-card-radius', (+cfg.card.radius || 0) + 'px');
  set('--ss-card-border', safeColor(cfg.card.borderColor, '#E2E8F0'));
  if (safeColor(cfg.card.bg)) set('--ss-card-bg', cfg.card.bg); else root.style.removeProperty('--ss-card-bg');
  set('--ss-name-size', (+cfg.card.nameSize || 14) + 'px');
  set('--ss-price-size', (+cfg.card.priceSize || 16) + 'px');
  set('--ss-cols-d', Math.min(6, Math.max(2, +cfg.card.perRowDesktop || 4)));
  set('--ss-cols-m', Math.min(3, Math.max(1, +cfg.card.perRowMobile || 2)));
  const fonts = { Poppins: "'Poppins', sans-serif", Playfair: "'Playfair Display', 'Noto Sans Gujarati', serif" };
  set('--ss-font-head', fonts[cfg.typography.heading] || fonts.Poppins);
  set('--ss-font-body', fonts[cfg.typography.body] || fonts.Poppins);
  set('--ss-base-size', Math.min(18, Math.max(13, +cfg.typography.baseSize || 15)) + 'px');
  try { localStorage.setItem('ss_theme_vars_v1', JSON.stringify({ theme: root.getAttribute('data-ss-theme'), themed: customised, vars: rec })); } catch {}
  return cfg;
}

// ---- Firestore access ----
const PUB = () => doc(db, 'siteSettings', 'storefront');
const DRAFT = () => doc(db, 'siteSettings', 'storefrontDraft');
const CACHE_KEY = 'ss_storefront_cfg_v1';

export function cachedConfig() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; } }
export async function loadPublished() {
  try { const s = await getDoc(PUB()); const d = s.exists() ? s.data() : null; try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch {} return d; }
  catch (e) { console.warn('storefront config read failed:', e.code || e.message); return cachedConfig(); }
}
export function watchPublished(cb) { return onSnapshot(PUB(), s => { const d = s.exists() ? s.data() : null; try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch {} cb(d); }, e => console.warn('storefront watch:', e.code || e.message)); }
export async function loadDraft() { const s = await getDoc(DRAFT()); return s.exists() ? s.data() : null; }
export async function saveDraft(cfg) { await setDoc(DRAFT(), { ...cfg, updatedAt: serverTimestamp() }); }
// Publish: keeps the currently published theme as previousTheme so "Restore previous theme" works.
export async function publish(cfg) {
  const cur = await loadPublished();
  const prev = cur && cur.activeTheme ? cur.activeTheme : 'default';
  const out = { ...cfg, previousTheme: cfg.activeTheme !== prev ? prev : (cfg.previousTheme || 'default'), publishedAt: serverTimestamp() };
  await setDoc(PUB(), out); await setDoc(DRAFT(), { ...out, updatedAt: serverTimestamp() });
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...out, publishedAt: null })); } catch {}
  return out;
}
