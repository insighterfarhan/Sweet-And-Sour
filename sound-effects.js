/* Sweet & Sour – sound system v6 (rewritten)
   Fixes: sounds cut off halfway (old code called speechSynthesis.cancel() on every toast/click and
   restarted oscillators on top of each other), overlapping audio, duplicate listeners, autoplay errors.
   Design:
   - ONE shared AudioContext, created/resumed only after a real user gesture (autoplay-safe).
   - ONE playback queue: every sound (tone pattern or spoken phrase) plays to completion; the next starts after it ends.
   - Low-priority sounds (button tick, category slide) are DROPPED while anything is playing instead of cutting it off.
   - Speech never cancel()s a phrase in progress; stale queued phrases are dropped (max 2 waiting).
   - Smooth gain envelopes (no clicks/pops); master volume ramps.
   - Init guard: loading the script twice does not add listeners twice.
   Public API: window.ssSay(text), window.ssSound('slide'|'select'|'success'|'error'|'pop') */
(() => {
  if (window.__ssSoundInit) return; window.__ssSoundInit = true;
  const VOL = 0.5;
  let ctx = null, master = null, unlocked = false;
  let playing = false, endTimer = null, watchdog = null;
  const queue = [];                    // {kind:'tone'|'speech', ...}
  let lastSpoken = '', lastSpokenAt = 0, lastLow = 0;
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function audio() {
    if (!unlocked) return null;        // browsers block audio before a gesture – stay silent, no console errors
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(VOL, ctx.currentTime, 0.02);   // smooth volume transition
      return ctx;
    } catch (_) { return null; }
  }
  function unlock() { unlocked = true; audio(); document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true); document.removeEventListener('touchend', unlock, true); }
  document.addEventListener('pointerdown', unlock, true); document.addEventListener('keydown', unlock, true); document.addEventListener('touchend', unlock, true);

  // Tone patterns: [freq, startOffset, duration, type, volume]; total length = max(start+dur)
  const PATTERNS = {
    tick:    [[520, 0, .04, 'sine', .05]],
    pop:     [[740, 0, .07, 'triangle', .07]],
    slide:   [[480, 0, .05, 'sine', .06], [600, .05, .06, 'sine', .05]],
    select:  [[523, 0, .08, 'triangle', .09], [659, .08, .08, 'triangle', .09], [784, .16, .14, 'triangle', .08]],
    success: [[660, 0, .09, 'triangle', .09], [880, .09, .14, 'triangle', .09]],
    error:   [[300, 0, .13, 'sawtooth', .05], [220, .12, .18, 'sawtooth', .05]]
  };

  function finish() { clearTimeout(endTimer); clearTimeout(watchdog); endTimer = watchdog = null; playing = false; next(); }

  function playTone(name) {
    const c = audio(); if (!c) return finish();
    const pat = PATTERNS[name]; if (!pat) return finish();
    let total = 0;
    try {
      const t0 = c.currentTime + 0.01;
      pat.forEach(([f, st, d, type, v]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + st);
        g.gain.linearRampToValueAtTime(v, t0 + st + Math.min(0.012, d / 3));
        g.gain.linearRampToValueAtTime(0.0001, t0 + st + d);        // full envelope -> sound always ends naturally
        o.connect(g); g.connect(master);
        o.start(t0 + st); o.stop(t0 + st + d + 0.02);
        o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} };
        total = Math.max(total, st + d);
      });
    } catch (_) { return finish(); }
    endTimer = setTimeout(finish, (total + 0.06) * 1000);
  }

  function playSpeech(text) {
    if (!synth) return finish();
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN'; u.rate = 1; u.pitch = 1.05; u.volume = 1;
      const vs = synth.getVoices();
      const v = vs.find(x => /en[-_]IN/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)); if (v) u.voice = v;
      let done = false;
      const end = () => { if (done) return; done = true; clearInterval(keep); finish(); };
      u.onend = end;
      u.onerror = end;                                   // interrupted/cancelled -> carry on with queue, no throw
      const keep = setInterval(() => { try { if (synth.speaking && synth.paused) synth.resume(); } catch (_) {} }, 3000); // Chrome stalls long utterances
      // safety net: never block the queue if the engine never fires onend
      watchdog = setTimeout(end, Math.min(12000, 1500 + text.length * 120));
      synth.speak(u);
    } catch (_) { finish(); }
  }

  function next() {
    if (playing) return;
    const item = queue.shift(); if (!item) return;
    playing = true;
    if (item.kind === 'speech') playSpeech(item.text); else playTone(item.name);
  }

  function enqueue(item, low) {
    if (!unlocked || reduced) return;
    const now = Date.now();
    if (low) {                                           // low priority: never interrupt, never pile up
      if (playing || queue.length || now - lastLow < 140) return;
      lastLow = now;
    } else if (queue.length >= 3) queue.splice(0, queue.length - 2);  // drop stale, keep newest
    queue.push(item); next();
  }

  const sound = name => enqueue({ kind: 'tone', name }, name === 'tick' || name === 'slide');
  function say(text) {
    if (!text) return;
    const now = Date.now();
    if (text === lastSpoken && now - lastSpokenAt < 1500) return;
    lastSpoken = text; lastSpokenAt = now;
    enqueue({ kind: 'speech', text }, false);
  }
  window.ssSay = say; window.ssSound = sound;

  function phrase(msg) {
    const m = (msg || '').trim(), l = m.toLowerCase();
    if (/added .*to cart/.test(l)) return 'Product added to cart';
    if (/removed from cart/.test(l)) return 'Product removed from cart';
    if (/added to wishlist/.test(l)) return 'Added to wishlist';
    if (/removed from wishlist/.test(l)) return 'Removed from wishlist';
    if (/moved to wishlist/.test(l)) return 'Moved to wishlist';
    if (/login successful|sign in successful|welcome back/.test(l)) return 'Login successful. Welcome to Sweet and Sour';
    if (/account created|sign up successful/.test(l)) return 'Account created successfully';
    if (/please login/.test(l)) return 'Please login first';
    if (/order (placed|confirmed|success)/.test(l)) return 'Your order has been placed';
    if (/link copied/.test(l)) return 'Link copied';
    return m.replace(/[!₹]/g, s => s === '₹' ? ' rupees ' : '.').replace(/\s+/g, ' ').slice(0, 140);
  }

  const seen = new WeakMap();
  function check(el) {
    if (!el.classList || !el.classList.contains('toast-container')) return;
    if (!el.classList.contains('show')) { seen.delete(el); return; }
    const msg = el.textContent; if (seen.get(el) === msg) return; seen.set(el, msg);
    sound(el.classList.contains('error') ? 'error' : 'success');
    say(phrase(msg));
  }
  const mo = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'attributes') { check(r.target); popCheck(r.target); }
      else r.addedNodes.forEach(n => n.nodeType === 1 && (check(n), n.querySelectorAll && n.querySelectorAll('.toast-container').forEach(check)));
    }
  });
  function popCheck(el) {
    if (el.classList && (/modal-overlay|overlay/.test(el.className) && el.classList.contains('show') || (el.classList.contains('active') && /modal/.test(el.className)))) sound('pop');
  }
  function start() {
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    document.querySelectorAll('.toast-container').forEach(check);
    if (synth && synth.getVoices) synth.getVoices();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // very soft tick on buttons (low priority – skipped if anything else is playing). Category capsules/circles have their own sounds.
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ss-sound="none"], .cat-circle')) return;
    const t = e.target.closest('button, .btn-primary, .btn-secondary, .checkout-btn');
    if (!t || t.disabled) return;
    sound('tick');
  }, true);
  window.addEventListener('pagehide', () => { queue.length = 0; try { synth && synth.cancel(); } catch (_) {} });
})();
