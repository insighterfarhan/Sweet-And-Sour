// ============================================
// PRESENCE / HEARTBEAT (anonymous live-visitor counter)
// - One doc per browser tab session: presence/{random id}. NO name, email, phone, uid or IP is stored.
// - Heartbeat every 45s while the tab is visible; stops when hidden; doc deleted on page leave.
// - The admin dashboard only counts sessions whose lastSeen is within the last 2 minutes (active)
//   or 5 minutes (recent), so crashed tabs / closed browsers expire automatically.
// ============================================
import { db, auth, doc, setDoc, deleteDoc, serverTimestamp, onAuthStateChanged } from './firebase-config.js';

if (!window.__ssPresence && !/admin\.html/.test(location.pathname)) {
  window.__ssPresence = true;
  const KEY = 'ss_sid_v1';
  let sid = sessionStorage.getItem(KEY);
  if (!sid || sid.length < 16) {
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    sid = 'v' + Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem(KEY, sid); } catch {}
  }
  const startedAt = Date.now();
  let timer = null, signedIn = false, failures = 0;
  const device = () => (window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop');
  const page = () => (location.pathname.split('/').pop() || 'index.html').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 40) || 'index.html';

  async function beat() {
    if (document.hidden || failures >= 3) return;                 // stop hammering if rules deny
    try {
      await setDoc(doc(db, 'presence', sid), { lastSeen: serverTimestamp(), startedAt: new Date(startedAt), page: page(), device: device(), signedIn });
      failures = 0;
    } catch (e) { failures++; if (failures === 1) console.warn('presence heartbeat skipped:', e.code || e.message); }
  }
  function start() { stop(); beat(); timer = setInterval(beat, 45000); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function leave() { stop(); deleteDoc(doc(db, 'presence', sid)).catch(() => {}); }

  onAuthStateChanged(auth, u => { signedIn = !!u; }, () => {});
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
  window.addEventListener('pagehide', leave);
  // delay first beat so it never competes with first paint
  setTimeout(() => { if (!document.hidden) start(); }, 2500);
}
