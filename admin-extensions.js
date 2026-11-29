// ============================================
// ADMIN EXTENSIONS v6: Live dashboard, Appearance & Themes, Store Editor, reorder helpers.
// Loaded by admin.html AFTER its own module; talks to it through window.__adminApi.
// All data is real (Firestore). Config is saved to siteSettings/storefrontDraft (Save) and
// siteSettings/storefront (Publish). Nothing here is a mock-up.
// ============================================
import { db, collection, doc, getDocs, deleteDoc, onSnapshot, query, where, limit, writeBatch, Timestamp } from './firebase-config.js';
import { THEMES, SECTION_DEFS, defaultConfig, normalizeConfig, loadDraft, loadPublished, saveDraft, publish, safeColor } from './storefront-config.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let api = window.__adminApi || null;
window.addEventListener('admin-api-ready', () => { api = window.__adminApi; });
const toast = (m, t = 'success') => api && api.showToast(m, t);

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.ed-bar{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:.9rem;position:sticky;top:0;z-index:20;background:var(--white,#fff);padding:.6rem;border:1px solid var(--gray-200);border-radius:12px}
.ed-bar .sp{flex:1}.ed-dirty{font-size:.75rem;color:#b45309;background:#fef3c7;border-radius:20px;padding:.15rem .6rem}.ed-clean{font-size:.75rem;color:#065f46;background:#d1fae5;border-radius:20px;padding:.15rem .6rem}
.ed-btn{border:1px solid var(--gray-300);background:#fff;border-radius:10px;padding:.45rem .9rem;font:500 .8rem Poppins,sans-serif;cursor:pointer}.ed-btn.pri{background:var(--primary-blue);color:#fff;border-color:transparent}.ed-btn:disabled{opacity:.6;cursor:default}
.ed-btn.loading::after{content:"";display:inline-block;width:12px;height:12px;margin-left:.45rem;border:2px solid rgba(128,128,128,.5);border-top-color:currentColor;border-radius:50%;animation:edSpin .7s linear infinite;vertical-align:-2px}@keyframes edSpin{to{transform:rotate(360deg)}}
.ed-grid{display:grid;grid-template-columns:minmax(300px,380px) 1fr;gap:1rem;align-items:start}@media(max-width:1000px){.ed-grid{grid-template-columns:1fr}}
.ed-panel{border:1px solid var(--gray-200);border-radius:12px;background:#fff;margin-bottom:.7rem;overflow:hidden}
.ed-panel>summary{padding:.7rem .9rem;font-weight:600;font-size:.88rem;cursor:pointer;list-style:none;display:flex;justify-content:space-between}.ed-panel>summary::-webkit-details-marker{display:none}
.ed-body{padding:.2rem .9rem .9rem;display:grid;gap:.6rem}
.ed-f{display:grid;gap:.2rem;font-size:.75rem;color:var(--gray-600)}.ed-f input[type=text],.ed-f input[type=number],.ed-f select{width:100%;padding:.45rem .55rem;border:1px solid var(--gray-300);border-radius:8px;font:400 .82rem Poppins,sans-serif}.ed-f input[type=color]{width:100%;height:34px;padding:2px;border:1px solid var(--gray-300);border-radius:8px}.ed-f input[type=range]{width:100%}
.ed-row2{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.ed-sec{display:flex;gap:.4rem;align-items:center;border:1px solid var(--gray-200);border-radius:10px;padding:.45rem .55rem;background:#fafafa;cursor:grab}.ed-sec.drag{opacity:.4}.ed-sec.over{outline:2px dashed var(--gray-400)}
.ed-sec .h{font-size:.82rem;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ed-sec button{border:0;background:none;cursor:pointer;padding:.25rem .4rem;font-size:.85rem}
.ed-secset{border:1px solid var(--gray-200);border-radius:10px;padding:.6rem;display:none;gap:.5rem}.ed-secset.open{display:grid}
.ed-preview{position:sticky;top:64px;border:1px solid var(--gray-200);border-radius:12px;background:#f3f4f6;padding:.6rem}
.ed-devs{display:flex;gap:.4rem;margin-bottom:.5rem}.ed-devs .on{background:#111;color:#fff}
.ed-frame-wrap{display:flex;justify-content:center;overflow:auto}.ed-frame-wrap iframe{border:1px solid var(--gray-300);border-radius:10px;background:#fff;height:calc(100vh - 190px);min-height:520px;width:100%;max-width:100%}.ed-frame-wrap.mobile iframe{width:390px}
.th-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.8rem}.th-card{border:2px solid var(--gray-200);border-radius:14px;padding:.8rem;background:#fff}.th-card.sel{border-color:#111}.th-mini{border-radius:10px;overflow:hidden;border:1px solid var(--gray-200);margin-bottom:.6rem}.th-mini .nv{height:22px;display:flex;align-items:center;justify-content:center;font-size:.62rem;font-weight:600}.th-mini .bd{padding:8px;display:grid;gap:6px}.th-mini .pc{border:1px solid #e5e7eb;border-radius:6px;padding:6px;background:#fff;font-size:.6rem}.th-mini .ab{margin-top:4px;border-radius:5px;color:#fff;text-align:center;padding:3px 0;font-size:.6rem}.th-sw{display:flex;gap:4px;margin:.3rem 0}.th-sw i{width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}
.lv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin-bottom:.9rem}.lv-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;margin-right:6px;animation:lvp 1.6s infinite}@keyframes lvp{0%,100%{opacity:1}50%{opacity:.35}}
.dx-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:.9rem;margin-bottom:.9rem}.dx-bar{height:8px;border-radius:5px;background:var(--gray-200);overflow:hidden}.dx-bar i{display:block;height:100%;background:var(--primary-blue)}
.dx-li{display:flex;justify-content:space-between;gap:.6rem;font-size:.8rem;padding:.35rem 0;border-bottom:1px solid var(--gray-100)}.dx-li:last-child{border:0}.dx-muted{color:var(--gray-500);font-size:.75rem}
`;
document.head.appendChild(css);

/* ============================================================
   DASHBOARD V2 (real data only)
   ============================================================ */
const toMs = t => { try { return t?.toMillis ? t.toMillis() : t?.toDate ? t.toDate().getTime() : t ? new Date(t).getTime() : 0; } catch { return 0; } };
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const inr = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const ago = ms => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 60 ? s + 's ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago'; };
let presence = [], presenceUnsub = null, presenceTimer = null;

function dashboardHtml() {
  const O = api.orders, P = api.products, U = api.users;
  const live = O.filter(o => o.status !== 'cancelled');
  const now = Date.now(), cnt = s => O.filter(o => (o.status || 'pending') === s).length;
  const todays = O.filter(o => sameDay(toMs(o.createdAt || o.date), now));
  const rev = list => list.reduce((a, o) => a + (+o.total || 0), 0);
  const card = (n, l) => `<div class="admin-stat-card"><div class="stat-number">${n}</div><div class="stat-label">${l}</div></div>`;
  // best sellers (non-cancelled orders)
  const sold = {};
  live.forEach(o => (o.items || []).forEach(i => { const k = i.id || i.name; if (!k) return; (sold[k] = sold[k] || { name: i.name || 'Product', qty: 0 }).qty += +i.qty || 1; }));
  const best = Object.values(sold).sort((a, b) => b.qty - a.qty).slice(0, 5);
  const recentO = O.slice().sort((a, b) => toMs(b.createdAt || b.date) - toMs(a.createdAt || a.date)).slice(0, 5);
  const recentU = U.filter(u => u.role !== 'admin').slice().sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)).slice(0, 5);
  // 7 day sales
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d; });
  const sales = days.map(d => rev(live.filter(o => sameDay(toMs(o.createdAt || o.date), d))));
  const max = Math.max(1, ...sales);
  const bars = sales.map((v, i) => { const h = Math.round((v / max) * 70); return `<g><rect x="${i * 44 + 8}" y="${80 - h}" width="28" height="${h}" rx="4" fill="var(--primary-blue)"/><text x="${i * 44 + 22}" y="94" font-size="9" text-anchor="middle" fill="#6b7280">${days[i].toLocaleDateString('en-IN', { weekday: 'short' })}</text><text x="${i * 44 + 22}" y="${76 - h}" font-size="8" text-anchor="middle" fill="#374151">${v ? Math.round(v) : ''}</text></g>`; }).join('');
  const statuses = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'];
  const tot = Math.max(1, O.length);
  const out = P.filter(p => p.inStock === false);
  const active = P.filter(p => p.isActive !== false);
  return `
  <div class="admin-panel" id="lvPanel"><div class="panel-title"><span><span class="lv-dot"></span>Live visitors</span><span class="dx-muted" id="lvUpdated">connecting…</span></div>
    <div class="lv-grid">
      <div class="admin-stat-card"><div class="stat-number" id="lvNow">–</div><div class="stat-label">Active now (2 min)</div></div>
      <div class="admin-stat-card"><div class="stat-number" id="lv5">–</div><div class="stat-label">Last 5 minutes</div></div>
      <div class="admin-stat-card"><div class="stat-number" id="lvMobile">–</div><div class="stat-label">On mobile now</div></div>
    </div>
    <div id="lvList" class="dx-muted">Waiting for visitor data…</div>
    <div class="dx-muted" style="margin-top:.4rem">Anonymous sessions only – no names, emails or phone numbers. Sessions expire automatically 2 minutes after the last heartbeat.</div>
  </div>
  <div class="admin-stats">
    ${card(O.length, 'Total orders')}${card(todays.length, "Today's orders")}${card(cnt('pending'), 'Pending')}${card(cnt('processing'), 'Processing')}
    ${card(cnt('dispatched'), 'Dispatched')}${card(cnt('delivered'), 'Delivered')}${card(cnt('cancelled'), 'Cancelled')}
    ${card(P.length, 'Total products')}${card(active.length, 'Active products')}${card(out.length, 'Out of stock')}
    ${card(U.filter(u => u.role !== 'admin').length, 'Total customers')}${card(inr(rev(todays.filter(o => o.status !== 'cancelled')) ), "Today's revenue")}${card(inr(rev(live)), 'Total revenue')}
  </div>
  <div class="dx-2">
    <div class="admin-panel"><div class="panel-title">Sales – last 7 days</div><svg viewBox="0 0 316 100" width="100%" role="img" aria-label="Sales last 7 days">${bars}</svg></div>
    <div class="admin-panel"><div class="panel-title">Order analytics</div>${statuses.map(s => `<div style="margin:.4rem 0"><div class="dx-li" style="border:0;padding:0"><span style="text-transform:capitalize">${s}</span><b>${cnt(s)}</b></div><div class="dx-bar"><i style="width:${Math.round(cnt(s) / tot * 100)}%"></i></div></div>`).join('')}</div>
  </div>
  <div class="dx-2">
    <div class="admin-panel"><div class="panel-title">Best-selling products</div>${best.length ? best.map(b => `<div class="dx-li"><span>${esc(b.name)}</span><b>${b.qty} sold</b></div>`).join('') : '<div class="dx-muted">No sales yet.</div>'}</div>
    <div class="admin-panel"><div class="panel-title">Inventory alerts</div>${out.length ? out.slice(0, 8).map(p => `<div class="dx-li"><span>${esc(p.name)}</span><b style="color:#b91c1c">Out of stock</b></div>`).join('') + (out.length > 8 ? `<div class="dx-muted">+${out.length - 8} more</div>` : '') : '<div class="dx-muted">No out-of-stock products.</div>'}</div>
  </div>
  <div class="dx-2">
    <div class="admin-panel"><div class="panel-title">Recent orders</div>${recentO.length ? recentO.map(o => `<div class="dx-li"><span>${esc(o.orderId || o.id)} <span class="dx-muted">· ${esc(o.status || 'pending')}</span></span><b>${inr(o.total)}</b></div>`).join('') : '<div class="dx-muted">No orders yet.</div>'}</div>
    <div class="admin-panel"><div class="panel-title">Recent registrations</div>${recentU.length ? recentU.map(u => `<div class="dx-li"><span>${esc(String(u.name || 'Customer').split(' ')[0])}</span><span class="dx-muted">${toMs(u.createdAt) ? new Date(toMs(u.createdAt)).toLocaleDateString('en-IN') : ''}</span></div>`).join('') : '<div class="dx-muted">No customers yet.</div>'}</div>
  </div>`;
}

function paintPresence() {
  const now = Date.now();
  const rows = presence.map(d => ({ ...d, ms: d.ms || now })).filter(d => now - d.ms <= 5 * 60000).sort((a, b) => b.ms - a.ms);
  const act = rows.filter(d => now - d.ms <= 2 * 60000);
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('lvNow', act.length); set('lv5', rows.length); set('lvMobile', act.filter(d => d.device === 'mobile').length);
  set('lvUpdated', 'updated ' + new Date().toLocaleTimeString('en-IN'));
  const list = document.getElementById('lvList');
  if (list) list.innerHTML = rows.length ? rows.slice(0, 8).map(d => `<div class="dx-li"><span>${esc(d.page)} <span class="dx-muted">· ${d.device === 'mobile' ? 'Mobile' : 'Desktop'} · ${d.signedIn ? 'Member' : 'Guest'}</span></span><span class="dx-muted">${ago(d.ms)}</span></div>`).join('') : '<span class="dx-muted">No visitors in the last 5 minutes.</span>';
  if (api.tab !== 'dashboard') stopPresence();
}
function stopPresence() { if (presenceUnsub) { presenceUnsub(); presenceUnsub = null; } if (presenceTimer) { clearInterval(presenceTimer); presenceTimer = null; } }
function afterDashboard() {
  if (presenceUnsub) { paintPresence(); return; }
  try {
    const since = Timestamp.fromMillis(Date.now() - 5 * 60000);
    presenceUnsub = onSnapshot(query(collection(db, 'presence'), where('lastSeen', '>', since)), snap => {
      presence = snap.docs.map(d => { const x = d.data(); return { id: d.id, page: x.page || '', device: x.device, signedIn: !!x.signedIn, ms: toMs(x.lastSeen) }; });
      paintPresence();
    }, e => { const l = document.getElementById('lvList'); if (l) l.textContent = e.code === 'permission-denied' ? 'Live visitors need the updated Firestore rules (see setup guide).' : 'Live visitors unavailable: ' + (e.message || e.code); });
    presenceTimer = setInterval(paintPresence, 15000);       // re-evaluates expiry even if no new snapshot arrives
    // housekeeping: remove stale sessions (> 30 min old)
    getDocs(query(collection(db, 'presence'), where('lastSeen', '<', Timestamp.fromMillis(Date.now() - 30 * 60000)), limit(40))).then(s => s.forEach(d => deleteDoc(d.ref).catch(() => {}))).catch(() => {});
  } catch (e) { console.warn('presence listener failed', e); }
  paintPresence();
}
window.addEventListener('beforeunload', stopPresence);

/* ============================================================
   CONFIG STATE (draft)
   ============================================================ */
let draft = null, published = null, snapshot = '', dirty = false, pushT = null, loading = false, previewCfg = null;
const clone = o => JSON.parse(JSON.stringify(o));
async function ensureLoaded(force) {
  if (draft && !force) return;
  loading = true;
  try {
    published = await loadPublished();
    let d = null; try { d = await loadDraft(); } catch (e) { console.warn('draft read', e.code || e.message); }
    draft = normalizeConfig(d || published);
  } catch (e) { draft = normalizeConfig(null); toast('Could not load saved settings – showing defaults', 'warning'); }
  snapshot = JSON.stringify(draft); dirty = false; loading = false;
}
function markDirty() { dirty = JSON.stringify(draft) !== snapshot; const b = document.getElementById('edState'); if (b) { b.className = dirty ? 'ed-dirty' : 'ed-clean'; b.textContent = dirty ? 'Unsaved changes' : 'All changes saved'; } schedulePush(); }
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(pushPreview, 120); }
function pushPreview() { const th = document.getElementById('thFrame'), f = th || document.getElementById('edFrame'); if (!th) previewCfg = null; if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'ss-preview', config: previewCfg || draft }, location.origin); }
window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.type === 'ss-ready') pushPreview(); });
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
// warn when leaving the editor tabs with unsaved changes
document.addEventListener('click', e => {
  const a = e.target.closest('.admin-nav a[data-tab]'); if (!a || !dirty) return;
  if (!['editor', 'appearance'].includes(api.tab) || ['editor', 'appearance'].includes(a.dataset.tab)) return;
  if (!confirm('You have unsaved changes in the editor. Leave without saving?')) { e.preventDefault(); e.stopImmediatePropagation(); } else { dirty = false; }
}, true);

const getPath = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
function setPath(o, p, v) { const ks = p.split('.'); let x = o; ks.slice(0, -1).forEach(k => { x[k] = x[k] || {}; x = x[k]; }); x[ks[ks.length - 1]] = v; }
function effColor(k) { const t = THEMES[draft.activeTheme] || THEMES.default; return (draft.colors && draft.colors[k]) || t[k]; }

async function act(btn, fn) {          // loader that can never get stuck
  if (btn.disabled) return; btn.disabled = true; btn.classList.add('loading');
  try { await fn(); } catch (e) { console.error(e); toast(e.code === 'permission-denied' ? 'Permission denied – deploy the updated firestore.rules' : ('Failed: ' + (e.message || e)), 'error'); }
  finally { btn.disabled = false; btn.classList.remove('loading'); }
}
async function doSave() { await saveDraft(draft); snapshot = JSON.stringify(draft); dirty = false; markDirty(); toast('Draft saved'); }
async function doPublish() {
  if (!confirm('Publish these changes to the live website?')) return;
  await saveDraft(draft); const out = await publish(draft); published = out; snapshot = JSON.stringify(draft); dirty = false; markDirty(); toast('Published – live on the website');
}
function actionBar() {
  return `<div class="ed-bar"><span id="edState" class="ed-clean">All changes saved</span><span class="sp"></span>
    <button class="ed-btn" id="edReset">Reset to default</button><button class="ed-btn" id="edSave">Save changes</button><button class="ed-btn pri" id="edPublish">Publish changes</button></div>`;
}
function bindBar() {
  document.getElementById('edSave')?.addEventListener('click', e => act(e.currentTarget, doSave));
  document.getElementById('edPublish')?.addEventListener('click', e => act(e.currentTarget, doPublish));
  document.getElementById('edReset')?.addEventListener('click', () => { if (!confirm('Reset all storefront settings to the default (current) design? Nothing is published until you press Publish.')) return; draft = defaultConfig(); markDirty(); render(api.tab); });
}
const F = (label, path, type = 'text', extra = '') => {
  const v = getPath(draft, path);
  if (type === 'bool') return `<label class="ed-f" style="grid-template-columns:auto 1fr;align-items:center;gap:.5rem"><input type="checkbox" data-path="${path}" data-type="bool" ${v ? 'checked' : ''}/> ${label}</label>`;
  const val = type === 'color' ? safeColor(v, '#ffffff') : (v ?? '');
  return `<label class="ed-f">${label}<input type="${type}" data-path="${path}" data-type="${type}" value="${esc(val)}" ${extra}/></label>`;
};
const S = (label, path, opts) => `<label class="ed-f">${label}<select data-path="${path}" data-type="text">${opts.map(([v, l]) => `<option value="${v}" ${String(getPath(draft, path)) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
function bindInputs(root) {
  root.querySelectorAll('[data-path]').forEach(el => {
    const h = () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.type === 'number' || el.type === 'range') v = parseFloat(v) || 0;
      if (el.type === 'color' && !safeColor(v)) return;
      setPath(draft, el.dataset.path, v); markDirty();
    };
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'color' ? 'change' : 'input', h);
  });
}

/* ============================================================
   APPEARANCE & THEMES TAB
   ============================================================ */
function themeCard(id) {
  const t = THEMES[id], sel = draft.activeTheme === id, live = (published?.activeTheme || 'default') === id;
  return `<div class="th-card ${sel ? 'sel' : ''}" data-theme="${id}">
    <div class="th-mini" style="background:${t.background}"><div class="nv" style="background:${t.navBg};color:${t.navText}">Sweet &amp; Sour</div><div class="bd"><div class="pc"><b style="color:${t.text}">Imli</b><div style="color:${t.primary};font-weight:700">₹30</div><div class="ab" style="background:${t.primary}">Add +</div></div></div></div>
    <div style="font-weight:600;font-size:.88rem">${esc(t.label)} ${live ? '<span class="ed-clean">Live</span>' : ''}</div>
    <div class="th-sw"><i style="background:${t.primary}"></i><i style="background:${t.secondary}"></i><i style="background:${t.background}"></i></div>
    <div style="display:flex;gap:.4rem;margin-top:.5rem"><button class="ed-btn" data-act="pick">${sel ? 'Selected' : 'Select'}</button><button class="ed-btn" data-act="prev">Preview</button></div></div>`;
}
function renderAppearance() {
  const html = `${actionBar()}
  <div class="admin-panel"><div class="panel-title">Themes</div>
    <div class="dx-muted" style="margin-bottom:.6rem">Published theme: <b>${esc((THEMES[published?.activeTheme || 'default'] || THEMES.default).label)}</b>. Select a theme, preview it on the real site, then press <b>Publish changes</b>.</div>
    <div class="th-grid">${Object.keys(THEMES).map(themeCard).join('')}</div>
    <div style="margin-top:.8rem"><button class="ed-btn" id="thRestore">Restore previous theme (${esc((THEMES[published?.previousTheme || 'default'] || THEMES.default).label)})</button></div>
  </div>
  <div class="admin-panel"><div class="panel-title">Colors</div>
    <div class="ed-body" style="padding:0;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
      ${['primary', 'secondary', 'background', 'text', 'card'].map(k => `<label class="ed-f">${k[0].toUpperCase() + k.slice(1)}<input type="color" data-color="${k}" value="${effColor(k)}"/></label>`).join('')}
    </div><div style="margin-top:.6rem"><button class="ed-btn" id="thClearColors">Clear custom colors</button></div></div>
  <div class="admin-panel"><div class="panel-title">Buttons &amp; typography</div>
    <div class="ed-body" style="padding:0;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      ${F('Button corner radius (px)', 'button.radius', 'number', 'min="0" max="30"')}${S('Button style', 'button.style', [['solid', 'Solid'], ['outline', 'Outline']])}${F('Add button text', 'button.text', 'text', 'maxlength="16"')}
      ${S('Heading font', 'typography.heading', [['Poppins', 'Poppins'], ['Playfair', 'Playfair Display']])}${S('Body font', 'typography.body', [['Poppins', 'Poppins']])}${F('Base font size (px)', 'typography.baseSize', 'number', 'min="13" max="18"')}
    </div></div>`;
  api.renderLayout(html); bindBar(); const root = document.getElementById('adminContent'); bindInputs(root);
  root.querySelectorAll('.th-card').forEach(c => {
    c.querySelector('[data-act="pick"]').addEventListener('click', () => { draft.activeTheme = c.dataset.theme; draft.colors = {}; markDirty(); renderAppearance(); });
    c.querySelector('[data-act="prev"]').addEventListener('click', () => openPreviewModal(THEMES[c.dataset.theme].label, c.dataset.theme));
  });
  root.querySelectorAll('[data-color]').forEach(i => i.addEventListener('change', () => { draft.colors = draft.colors || {}; draft.colors[i.dataset.color] = i.value; markDirty(); }));
  document.getElementById('thClearColors')?.addEventListener('click', () => { draft.colors = {}; markDirty(); renderAppearance(); });
  document.getElementById('thRestore')?.addEventListener('click', e => act(e.currentTarget, async () => {
    const prev = published?.previousTheme || 'default';
    if (!confirm('Publish the previous theme (' + (THEMES[prev] || THEMES.default).label + ') now?')) return;
    draft.activeTheme = prev; draft.colors = {}; await saveDraft(draft); published = await publish(draft); snapshot = JSON.stringify(draft); dirty = false; toast('Previous theme restored and published'); renderAppearance();
  }));
  markDirty();
}
function openPreviewModal(label, themeId) {
  previewCfg = { ...clone(draft), activeTheme: themeId, colors: {} };      // draft itself is NOT changed by previewing
  api.openModal('Preview: ' + label + ' (not published)', `<div class="ed-frame-wrap"><iframe id="thFrame" src="index.html?ssEditor=1" title="Theme preview" style="height:70vh"></iframe></div><div class="dx-muted" style="margin-top:.5rem">This is the real homepage with the theme applied temporarily. Close this window, then use <b>Select</b> and <b>Publish changes</b> to make it live.</div>`);
}

/* ============================================================
   STORE EDITOR TAB
   ============================================================ */
function sectionRows() {
  return draft.sections.map((s, i) => {
    const def = SECTION_DEFS.find(d => d.id === s.id) || {};
    const curated = !!def.filter;
    return `<div class="ed-secwrap" data-i="${i}">
      <div class="ed-sec" draggable="true" data-i="${i}"><span aria-hidden="true">⠿</span><input type="checkbox" class="sx-en" ${s.enabled !== false ? 'checked' : ''} aria-label="Show section"/><span class="h">${esc(s.title || def.title)}</span>
        <button class="sx-up" aria-label="Move up">↑</button><button class="sx-dn" aria-label="Move down">↓</button><button class="sx-ed" aria-label="Settings">⚙</button></div>
      <div class="ed-secset" data-i="${i}">
        <label class="ed-f">Heading<input type="text" class="sx-title" maxlength="40" value="${esc(s.title)}"/></label>
        <div class="ed-row2"><label class="ed-f">Products shown (0 = default)<input type="number" class="sx-limit" min="0" max="200" value="${+s.limit || 0}" ${curated || s.id === 'allProducts' ? '' : 'disabled'}/></label>
        <label class="ed-f">Spacing (px)<input type="number" class="sx-sp" min="0" max="80" value="${+s.spacing || 0}"/></label></div>
        <label class="ed-f">Background<input type="color" class="sx-bg" value="${safeColor(s.bg, '#ffffff')}"/></label>
        <div><button class="ed-btn sx-nobg">No background</button> ${curated ? `<button class="ed-btn sx-pick">Choose products (${(s.productIds || []).length})</button>` : ''}</div>
      </div></div>`;
  }).join('');
}
function renderEditor() {
  const html = `${actionBar()}
  <div class="ed-grid">
    <div>
      <details class="ed-panel" open><summary>Homepage sections <span class="dx-muted">drag to reorder</span></summary><div class="ed-body" id="edSections">${sectionRows()}</div></details>
      <details class="ed-panel"><summary>Theme &amp; colors</summary><div class="ed-body">${S('Theme', 'activeTheme', Object.keys(THEMES).map(k => [k, THEMES[k].label]))}<div class="dx-muted">Custom colors, buttons and fonts: <a href="#" id="goAppearance">Appearance &amp; Themes</a></div></div></details>
      <details class="ed-panel"><summary>Banners</summary><div class="ed-body">
        ${F('Banner height (px)', 'banner.height', 'range', 'min="140" max="600" step="10"')}${S('Image fit', 'banner.fit', [['cover', 'Cover'], ['contain', 'Contain']])}
        ${S('Image position', 'banner.position', ['center', 'top', 'bottom', 'left', 'right'].map(v => [v, v]))}
        <div class="ed-row2">${F('Seconds per slide', 'banner.interval', 'number', 'min="2500" max="15000" step="500" title="milliseconds"')}${F('Fade (ms)', 'banner.fadeMs', 'number', 'min="300" max="2000" step="100"')}</div>
        ${S('Default text position', 'banner.textPos', [['bottom-left', 'Bottom left'], ['bottom-center', 'Bottom center'], ['bottom-right', 'Bottom right'], ['center', 'Center'], ['top-left', 'Top left']])}
        <div class="ed-row2">${F('Heading size (px)', 'banner.titleSize', 'number', 'min="14" max="64"')}${F('Text color', 'banner.color', 'color')}</div>
        <div class="dx-muted">Interval is in milliseconds (5000 = 5 s). Upload, edit, reorder and ★ set-first in <a href="#" id="goBanners">Banners</a>.</div></div></details>
      <details class="ed-panel"><summary>Categories</summary><div class="ed-body"><div class="dx-muted">Add, rename, reorder, hide and upload images in <a href="#" id="goCats">Categories</a>. The first circle is always <b>ALL</b> (your logo).</div></div></details>
      <details class="ed-panel"><summary>Product cards</summary><div class="ed-body">
        ${S('Image shape', 'card.aspect', [['1 / 1', 'Square'], ['4 / 5', 'Portrait'], ['4 / 3', 'Landscape']])}${S('Image fit', 'card.imageFit', [['cover', 'Fill (crop)'], ['contain', 'Whole image']])}
        ${S('Layout', 'card.layout', [['vertical', 'Standard'], ['compact', 'Compact (hide category line)']])}
        ${F('Corner radius (px)', 'card.radius', 'range', 'min="0" max="30"')}<div class="ed-row2">${F('Border color', 'card.borderColor', 'color')}${F('Card background', 'card.bg', 'color')}</div>
        <div class="ed-row2">${F('Name size (px)', 'card.nameSize', 'number', 'min="11" max="20"')}${F('Price size (px)', 'card.priceSize', 'number', 'min="12" max="24"')}</div>
        <div class="ed-row2">${F('Per row – desktop', 'card.perRowDesktop', 'number', 'min="2" max="6"')}${F('Per row – mobile', 'card.perRowMobile', 'number', 'min="1" max="3"')}</div>
        ${F('Show discount badge', 'card.badge', 'bool')}${F('Add button text', 'button.text', 'text', 'maxlength="16"')}${S('Add button style', 'button.style', [['solid', 'Solid'], ['outline', 'Outline']])}${F('Button radius (px)', 'button.radius', 'range', 'min="0" max="30"')}
        <div class="dx-muted">Per-product badge, order and flags are set in Products.</div></div></details>
      <details class="ed-panel"><summary>Header</summary><div class="ed-body">${F('Header height (px)', 'header.height', 'range', 'min="56" max="120"')}</div></details>
      <details class="ed-panel"><summary>Footer</summary><div class="ed-body">${F('Footer tagline', 'footer.tagline', 'text', 'maxlength="60" placeholder="Authentic khattu kharu since 1998"')}${F('Footer background (optional)', 'footer.bg', 'color')}<div class="dx-muted">Footer tagline/background apply on next page load.</div></div></details>
      <details class="ed-panel"><summary>Typography</summary><div class="ed-body">${S('Heading font', 'typography.heading', [['Poppins', 'Poppins'], ['Playfair', 'Playfair Display']])}${F('Base font size (px)', 'typography.baseSize', 'number', 'min="13" max="18"')}</div></details>
    </div>
    <div class="ed-preview"><div class="ed-devs"><button class="ed-btn on" data-dev="desktop">Desktop</button><button class="ed-btn" data-dev="mobile">Mobile</button><span class="sp" style="flex:1"></span><button class="ed-btn" id="edOpen">Open site</button></div>
      <div class="ed-frame-wrap" id="edWrap"><iframe id="edFrame" src="index.html?ssEditor=1" title="Live preview"></iframe></div></div>
  </div>`;
  api.renderLayout(html); bindBar();
  const root = document.getElementById('adminContent'); bindInputs(root); bindSections(root);
  root.querySelectorAll('[data-path="activeTheme"]').forEach(el => el.addEventListener('change', () => { draft.colors = {}; markDirty(); }));
  document.getElementById('goAppearance')?.addEventListener('click', e => { e.preventDefault(); api.switchTab('appearance'); });
  document.getElementById('goBanners')?.addEventListener('click', e => { e.preventDefault(); api.switchTab('banners'); });
  document.getElementById('goCats')?.addEventListener('click', e => { e.preventDefault(); api.switchTab('categories'); });
  document.getElementById('edOpen')?.addEventListener('click', () => window.open('index.html', '_blank', 'noopener'));
  root.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => { root.querySelectorAll('[data-dev]').forEach(x => x.classList.toggle('on', x === b)); document.getElementById('edWrap').classList.toggle('mobile', b.dataset.dev === 'mobile'); }));
  markDirty();
}
function bindSections(root) {
  const host = root.querySelector('#edSections'); if (!host) return;
  const redraw = () => { host.innerHTML = sectionRows(); bindSections(root); markDirty(); };
  const reorder = (from, to) => { if (to < 0 || to >= draft.sections.length || from === to) return; const [m] = draft.sections.splice(from, 1); draft.sections.splice(to, 0, m); draft.sections.forEach((s, i) => { s.order = i; }); redraw(); };
  host.querySelectorAll('.ed-secwrap').forEach(w => {
    const i = +w.dataset.i, s = draft.sections[i], box = w.querySelector('.ed-sec'), set = w.querySelector('.ed-secset');
    w.querySelector('.sx-en').addEventListener('change', e => { s.enabled = e.target.checked; markDirty(); });
    w.querySelector('.sx-up').addEventListener('click', () => reorder(i, i - 1));
    w.querySelector('.sx-dn').addEventListener('click', () => reorder(i, i + 1));
    w.querySelector('.sx-ed').addEventListener('click', () => set.classList.toggle('open'));
    w.querySelector('.sx-title').addEventListener('input', e => { s.title = e.target.value.slice(0, 40); w.querySelector('.h').textContent = s.title; markDirty(); });
    w.querySelector('.sx-limit').addEventListener('input', e => { s.limit = Math.max(0, parseInt(e.target.value, 10) || 0); markDirty(); });
    w.querySelector('.sx-sp').addEventListener('input', e => { s.spacing = Math.min(80, Math.max(0, parseInt(e.target.value, 10) || 0)); markDirty(); });
    w.querySelector('.sx-bg').addEventListener('change', e => { s.bg = e.target.value; markDirty(); });
    w.querySelector('.sx-nobg').addEventListener('click', () => { s.bg = ''; markDirty(); });
    w.querySelector('.sx-pick')?.addEventListener('click', () => pickProducts(s, i));
    box.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; box.classList.add('drag'); });
    box.addEventListener('dragend', () => box.classList.remove('drag'));
    box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('over'); });
    box.addEventListener('dragleave', () => box.classList.remove('over'));
    box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('over'); reorder(parseInt(e.dataTransfer.getData('text/plain'), 10), i); });
  });
}
function pickProducts(sec, idx) {
  const P = api.products.filter(p => p.isActive !== false); const sel = new Set(sec.productIds || []);
  const order = (sec.productIds || []).slice();
  api.openModal('Choose products – ' + (sec.title || sec.id), `<input type="search" id="pkSearch" placeholder="Search products…" style="width:100%;padding:.5rem;border:1px solid var(--gray-300);border-radius:8px;margin-bottom:.6rem"/>
    <div id="pkList" style="max-height:50vh;overflow:auto"></div>
    <div class="dx-muted" style="margin:.5rem 0">Leave empty to use the automatic rule (product flags). Products show in the order you tick them.</div>
    <button class="ed-btn pri" id="pkDone">Done</button> <button class="ed-btn" id="pkClear">Use automatic rule</button>`);
  const list = document.getElementById('pkList');
  const draw = () => { const q = (document.getElementById('pkSearch').value || '').toLowerCase(); list.innerHTML = P.filter(p => !q || String(p.name).toLowerCase().includes(q)).map(p => `<label class="dx-li" style="cursor:pointer"><span><input type="checkbox" data-id="${esc(p.id)}" ${sel.has(p.id) ? 'checked' : ''}/> ${esc(p.name)}</span><span class="dx-muted">₹${esc(p.price)}</span></label>`).join('') || '<div class="dx-muted">No products.</div>'; };
  draw();
  document.getElementById('pkSearch').addEventListener('input', draw);
  list.addEventListener('change', e => { const id = e.target.dataset.id; if (!id) return; if (e.target.checked) { sel.add(id); order.push(id); } else { sel.delete(id); const k = order.indexOf(id); if (k > -1) order.splice(k, 1); } });
  document.getElementById('pkDone').addEventListener('click', () => { sec.productIds = order.filter(id => sel.has(id)); api.closeModal(); markDirty(); renderEditor(); });
  document.getElementById('pkClear').addEventListener('click', () => { sec.productIds = []; api.closeModal(); markDirty(); renderEditor(); });
}

/* ============================================================
   Reorder helpers for Categories / Banners (↑ ↓ ★ First buttons added in admin.html)
   ============================================================ */
document.addEventListener('click', async e => {
  const mv = e.target.closest('[data-move]'), first = e.target.closest('[data-first]');
  if (!mv && !first || !api) return;
  const kind = mv ? mv.dataset.move : 'banners', id = mv ? mv.dataset.id : first.dataset.first;
  const list = (kind === 'banners' ? api.banners : api.categories).slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const i = list.findIndex(x => x.id === id); if (i < 0) return;
  if (mv) { const j = i + parseInt(mv.dataset.dir, 10); if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; }
  else { const [m] = list.splice(i, 1); list.unshift(m); }
  const btn = mv || first; btn.disabled = true;
  try {
    const batch = writeBatch(db); let n = 0;
    list.forEach((x, k) => { if ((x.sortOrder || 0) !== k * 10) { batch.update(doc(db, kind, x.id), { sortOrder: k * 10, updatedAt: Timestamp.now() }); n++; } });
    if (n) await batch.commit(); toast('Order updated');
  } catch (err) { toast('Could not reorder: ' + (err.message || err.code), 'error'); }
  finally { btn.disabled = false; }
});

/* ============================================================
   Public API for admin.html
   ============================================================ */
async function render(tab) {
  if (!api) api = window.__adminApi;
  stopPresence();
  api.renderLayout('<div class="admin-panel"><div class="dx-muted"><span class="lv-dot"></span>Loading editor…</div></div>');
  await ensureLoaded();
  if (api.tab !== tab) return;                       // user navigated away while loading
  if (tab === 'appearance') renderAppearance(); else renderEditor();
}
window.__adminExt = { render, dashboardHtml, afterDashboard };
