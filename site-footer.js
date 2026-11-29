/* Shared dropdown (accordion) footer with animation – injected on all customer pages. */
(() => {
  const S = window.SITE || {};
  const css = `
  .ssf{position:relative;margin-top:2rem;background:linear-gradient(135deg,#10243a 0%,#183b5c 55%,#10243a 100%);color:#f8fafc;overflow:hidden;font-family:Poppins,sans-serif}
  .ssf:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 12% 15%,rgba(255,255,255,.08),transparent 32%),radial-gradient(circle at 88% 80%,rgba(255,255,255,.06),transparent 30%)}
  .ssf-in{position:relative;max-width:900px;margin:0 auto;padding:1.6rem 1rem 5.5rem;animation:ssfUp .7s ease both}
  @keyframes ssfUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
  .ssf-brand{text-align:center;margin-bottom:1rem}
  .ssf-brand img{width:54px;height:54px;border-radius:50%;background:#fff;padding:3px;object-fit:contain}
  .ssf-brand h4{font-size:1.15rem;margin:.4rem 0 .1rem}.ssf-brand .a{color:#7ddc8a}.ssf-brand .b{color:#f8fafc}.ssf-brand .c{color:#7cc4ff}
  .ssf-brand p{font-size:.78rem;opacity:.75;margin:0}
  .ssf-acc{border:1px solid rgba(255,255,255,.14);border-radius:14px;margin:.55rem 0;background:rgba(255,255,255,.05);backdrop-filter:blur(6px);transition:background .3s,border-color .3s}
  .ssf-acc.open{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.3)}
  .ssf-hd{width:100%;display:flex;align-items:center;justify-content:space-between;gap:.6rem;background:none;border:0;color:#fff;font:600 .9rem Poppins,sans-serif;padding:.85rem 1rem;cursor:pointer;text-align:left}
  .ssf-hd i.l{width:22px;text-align:center;margin-right:.55rem;color:#9fd3ff}
  .ssf-hd .chev{transition:transform .35s cubic-bezier(.4,0,.2,1);font-size:.8rem;opacity:.85}
  .ssf-acc.open .chev{transform:rotate(180deg)}
  .ssf-bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.4,0,.2,1)}
  .ssf-acc.open .ssf-bd{grid-template-rows:1fr}
  .ssf-bd>div{overflow:hidden;min-height:0}
  .ssf-bd a,.ssf-bd span{display:block;color:rgba(248,250,252,.8);font-size:.82rem;padding:.38rem 1rem .38rem 2.6rem;text-decoration:none;opacity:0;transform:translateX(-10px);transition:opacity .35s ease,transform .35s ease,color .2s}
  .ssf-acc.open .ssf-bd a,.ssf-acc.open .ssf-bd span{opacity:1;transform:none}
  .ssf-acc.open .ssf-bd>div>*:nth-child(1){transition-delay:.05s}.ssf-acc.open .ssf-bd>div>*:nth-child(2){transition-delay:.1s}.ssf-acc.open .ssf-bd>div>*:nth-child(3){transition-delay:.15s}.ssf-acc.open .ssf-bd>div>*:nth-child(4){transition-delay:.2s}.ssf-acc.open .ssf-bd>div>*:nth-child(5){transition-delay:.25s}.ssf-acc.open .ssf-bd>div>*:nth-child(6){transition-delay:.3s}
  .ssf-bd a:hover{color:#fff}.ssf-bd>div>*:last-child{margin-bottom:.5rem}
  .ssf-copy{text-align:center;font-size:.74rem;opacity:.7;border-top:1px solid rgba(255,255,255,.15);margin-top:1.1rem;padding-top:.9rem}
  .ssf-creator{display:flex;flex-direction:column;align-items:center;gap:2px;margin:1rem auto 0;padding:.55rem 1rem;max-width:240px;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.07);color:#fff;text-decoration:none;transition:background .25s,transform .2s}.ssf-creator:hover{background:rgba(255,255,255,.14);transform:translateY(-1px)}.ssf-creator b{font:600 .82rem Poppins,sans-serif;letter-spacing:.02em}.ssf-creator span{font:500 .68rem Poppins,sans-serif;opacity:.85;display:inline-flex;gap:.35rem;align-items:center}.ssf-creator span i{color:#25D366}
  .ssf-brand h4{font-family:'Playfair Display',Poppins,serif;font-size:1.3rem;letter-spacing:.01em}
  html.ss-themed .ssf{background:var(--ss-primary)}
  @media(min-width:900px){.ssf-in{padding-bottom:2rem}}
  @media(prefers-reduced-motion:reduce){.ssf-in,.ssf-bd,.ssf-bd a,.ssf-bd span,.chev{animation:none!important;transition:none!important}}`;
  const a = (h, t, ext) => `<a href="${h}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  const sec = (icon, title, body, open) => `<div class="ssf-acc${open ? ' open' : ''}"><button type="button" class="ssf-hd" aria-expanded="${!!open}"><span><i class="fas ${icon} l"></i>${title}</span><i class="fas fa-chevron-down chev"></i></button><div class="ssf-bd"><div>${body}</div></div></div>`;
  const addr = [S.address, S.pincode].filter(Boolean).join(' – ');
  const contact = [
    S.phone && a('tel:' + S.phone, 'Call: ' + (S.phoneDisplay || S.phone)),
    S.whatsapp && a('https://wa.me/' + S.whatsapp, 'WhatsApp us', 1),
    S.email && a('mailto:' + S.email, S.email),
    addr && `<span>${addr}</span>`, S.hours && `<span>${S.hours}</span>`,
    S.delivery && `<span>${S.delivery}</span>`,
    S.instagram && a(S.instagram, 'Instagram', 1), S.facebook && a(S.facebook, 'Facebook', 1)
  ].filter(Boolean).join('');
  const html = `<footer class="ssf" id="mainFooter"><div class="ssf-in">
    <div class="ssf-brand"><img src="logo.png" alt="Sweet &amp; Sour logo" loading="lazy"><h4><span class="a">Sweet</span> <span class="b">&amp;</span> <span class="c">Sour</span></h4><p>Authentic khattu kharu since 1998</p></div>
    ${sec('fa-link', 'Quick Links', a('index.html', 'Home') + a('categories.html', 'Categories') + a('products.html', 'Products') + a('contact.html', 'Contact'))}
    ${sec('fa-user', 'My Account', a('account.html', 'My Account') + a('orders.html', 'My Orders') + a('wishlist.html', 'Wishlist') + a('cart.html', 'Cart'))}
    ${sec('fa-headset', 'Support & Policies', a('about.html', 'About Us') + a('privacy-policy.html', 'Privacy Policy') + a('refund-shipping-policy.html', 'Refund &amp; Shipping Policy') + a('contact.html', 'Contact Us'))}
    ${sec('fa-location-dot', 'Contact & Timings', contact)}
    <a class="ssf-creator" id="ssfCreator" href="#" target="_blank" rel="noopener noreferrer" aria-label="Contact Farhan on WhatsApp"><b>Created by Farhan</b><span><i class="fab fa-whatsapp"></i> Tap to Contact</span></a>
    <div class="ssf-copy">${S.fssai ? 'FSSAI Lic. No: ' + S.fssai + ' · ' : ''}&copy; ${new Date().getFullYear()} Sweet &amp; Sour · All rights reserved.</div>
  </div></footer>`;
  function mount() {
    if (document.querySelector('.ssf')) return;
    document.querySelectorAll('footer.footer, .site-policy-links').forEach(n => n.remove());
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const host = document.createElement('div'); host.innerHTML = html;
    const f = host.firstElementChild;
    const anchor = document.querySelector('#toast, .toast-container');
    document.body.insertBefore(f, document.body.querySelector('script') || null);
    try {
      const c = JSON.parse(localStorage.getItem('ss_storefront_cfg_v1') || 'null'), ft = c && c.footer;
      if (ft && ft.tagline) { const t = f.querySelector('.ssf-brand p'); if (t) t.textContent = String(ft.tagline).slice(0, 60); }
      if (ft && /^#[0-9a-f]{6}$/i.test(ft.bg || '')) f.style.background = ft.bg;
    } catch (_) {}
    const cr = f.querySelector('#ssfCreator');
    if (cr) cr.href = 'https://wa.me/918849668317?text=' + encodeURIComponent('Hello Farhan, I visited the Sweet & Sour website and would like to connect with you.');
    f.addEventListener('click', e => {
      const b = e.target.closest('.ssf-hd'); if (!b) return;
      const acc = b.parentElement, open = !acc.classList.contains('open');
      f.querySelectorAll('.ssf-acc.open').forEach(x => { x.classList.remove('open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
      if (open) { acc.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  // Google Analytics (only if ID provided)
  if (S.gaId) { const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + S.gaId; document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', S.gaId); }
})();
