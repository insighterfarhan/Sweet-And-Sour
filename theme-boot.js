/* Sweet & Sour – theme boot (classic script, load in <head> of every customer page).
   1) Instantly re-applies the last published theme from cache (no colour flash).
   2) Loads fonts + storefront.css.
   3) In the background fetches the published config once and re-applies it (single Firestore read per page load).
   Default theme = no overrides, so the CURRENT design is untouched until an admin publishes another theme. */
(function () {
  try {
    var c = JSON.parse(localStorage.getItem('ss_theme_vars_v1') || 'null');
    if (c && c.vars) { var r = document.documentElement; r.setAttribute('data-ss-theme', c.theme || 'default'); if (c.themed) r.classList.add('ss-themed'); for (var k in c.vars) r.style.setProperty(k, c.vars[k]); }
  } catch (e) {}
  var h = document.head;
  if (!document.querySelector('link[data-ss-fonts]')) {
    var f = document.createElement('link'); f.rel = 'stylesheet'; f.setAttribute('data-ss-fonts', '1');
    f.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Poppins:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&display=swap';
    h.appendChild(f);
  }
  if (!document.querySelector('link[data-ss-css]')) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'storefront.css'; l.setAttribute('data-ss-css', '1'); h.appendChild(l);
  }
  if (location.search.indexOf('ssEditor=1') > -1 || window.__ssNoRemoteTheme) return;   // editor iframe gets its config via postMessage
  import('./storefront-config.js').then(function (m) {
    m.loadPublished().then(function (d) { if (d) m.applyConfig(d); }).catch(function () {});
  }).catch(function () {});
})();
