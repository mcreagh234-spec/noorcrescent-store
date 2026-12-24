/* NoorCrescent landing page: gallery, bundle picker, cart drawer, sticky bar, reviews.
   Cart format matches checkout.js: tt_cart_v2 = [{ handle, tier, units:[{}], addons:[], gifts:[], qty }] */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CART_KEY = 'tt_cart_v2';
  const money = (c) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(c / 100);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
  const writeCart = (c) => { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch {} renderCart(); };
  let CAT, P, TIERS = [], sel = 0;

  /* ---------- gallery ---------- */
  const track = $('.gal-track'), imgs = $$('img', track), dots = $('.gal-dots'), thumbs = $('.gal-thumbs');
  dots.innerHTML = imgs.map(() => '<i></i>').join('');
  thumbs.innerHTML = imgs.map((im, i) => `<button aria-label="Photo ${i + 1}"><img src="${im.getAttribute('src')}" alt="" loading="lazy"></button>`).join('');
  const go = (i) => track.scrollTo({ left: track.clientWidth * ((i + imgs.length) % imgs.length), behavior: 'smooth' });
  const cur = () => Math.round(track.scrollLeft / track.clientWidth);
  const mark = () => { const i = cur(); $$('i', dots).forEach((d, k) => d.classList.toggle('on', k === i)); $$('button', thumbs).forEach((b, k) => b.classList.toggle('on', k === i)); };
  track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
  $('.gal-nav.prev').onclick = () => go(cur() - 1);
  $('.gal-nav.next').onclick = () => go(cur() + 1);
  $$('button', thumbs).forEach((b, i) => (b.onclick = () => go(i)));
  mark();

  /* ---------- menu ---------- */
  $('#menu-btn').onclick = () => { const m = $('#menu'); m.hidden = !m.hidden; };
  $$('#menu a').forEach((a) => (a.onclick = () => ($('#menu').hidden = true)));

  /* ---------- bundles ---------- */
  function renderTiers() {
    $('#tiers').innerHTML = TIERS.map((t, i) => `
      <button class="tier${i === sel ? ' on' : ''}" role="radio" aria-checked="${i === sel}" data-i="${i}">
        ${t.badge ? `<span class="badge">${esc(t.badge)}</span>` : ''}
        <span class="rdo"></span>
        <span><b>${esc(t.title)}</b><small>${esc(t.subtitle || '')}</small>${t.qty > 1 ? `<span class="each">${money(Math.round(t.price_cents / t.qty))} each</span>` : ''}</span>
        <span class="tp"><b>${money(t.price_cents)}</b>${t.compare_at_cents ? `<s>${money(t.compare_at_cents)}</s>` : ''}</span>
      </button>`).join('');
    $$('#tiers .tier').forEach((b) => (b.onclick = () => { sel = +b.dataset.i; renderTiers(); }));
    const t = TIERS[sel];
    $('#price').textContent = money(t.price_cents);
    $('#compare').textContent = t.compare_at_cents ? money(t.compare_at_cents) : '';
    const pct = t.compare_at_cents ? Math.round((1 - t.price_cents / t.compare_at_cents) * 100) : 0;
    $('#save').hidden = !pct; $('#save').textContent = `Save ${pct}%`;
    $('#sticky-price').textContent = money(t.price_cents);
  }

  function addToCart() {
    if (!P) return;
    const t = TIERS[sel], c = readCart();
    const ex = c.find((l) => l.handle === P.handle && l.tier === t.id);
    if (ex) ex.qty = Math.min(10, (ex.qty || 1) + 1);
    else c.push({ handle: P.handle, tier: t.id, units: Array.from({ length: t.qty }, () => ({})), addons: [], gifts: [], qty: 1 });
    writeCart(c);
    window.ttPixel?.track('AddToCart', { content_ids: [P.handle], content_type: 'product', value: t.price_cents / 100, currency: 'USD' });
    openCart();
  }
  $('#atc').onclick = addToCart;
  $('#sticky-atc').onclick = addToCart;
  $$('.js-atc').forEach((b) => (b.onclick = () => $('#buy').scrollIntoView({ behavior: 'smooth' })));

  /* ---------- cart drawer ---------- */
  const tierOf = (l) => TIERS.find((t) => t.id === l.tier);
  function renderCart() {
    if (!P) return;
    const ls = readCart().filter((l) => l.handle === P.handle && tierOf(l));
    const n = ls.reduce((s, l) => s + (l.qty || 1), 0), total = ls.reduce((s, l) => s + tierOf(l).price_cents * (l.qty || 1), 0);
    const badge = $('.cart-n'); badge.hidden = !n; badge.textContent = n;
    $('#dr-total').textContent = money(total);
    $('#dr-checkout').disabled = !n;
    $('#dr-lines').innerHTML = n ? ls.map((l, i) => `
      <div class="dr-line"><img src="${esc(P.images[0])}" alt="">
        <div><b>${esc(P.title)}</b><small>${esc(tierOf(l).title)}</small>
          <div><span class="dr-qty"><button data-q="-1" data-i="${i}" aria-label="Decrease">−</button><span>${l.qty || 1}</span><button data-q="1" data-i="${i}" aria-label="Increase">+</button></span><button class="dr-rm" data-rm="${i}">Remove</button></div></div>
        <b>${money(tierOf(l).price_cents * (l.qty || 1))}</b></div>`).join('') : '<p class="dr-empty">Your cart is empty.</p>';
    $$('[data-q]', $('#dr-lines')).forEach((b) => (b.onclick = () => { const c = readCart().filter((l) => l.handle === P.handle && tierOf(l)); const l = c[+b.dataset.i]; l.qty = Math.max(0, Math.min(10, (l.qty || 1) + +b.dataset.q)); writeCart(c.filter((x) => x.qty > 0)); }));
    $$('[data-rm]', $('#dr-lines')).forEach((b) => (b.onclick = () => { const c = readCart().filter((l) => l.handle === P.handle && tierOf(l)); c.splice(+b.dataset.rm, 1); writeCart(c); }));
  }
  function openCart() { $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; }
  function closeCart() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; }
  $('#cart-btn').onclick = openCart; $('#dr-close').onclick = closeCart; $('#scrim').onclick = closeCart;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCart(); });
  $('#dr-checkout').onclick = () => { location.href = 'checkout.html'; };

  /* ---------- sticky bar: show once the main button scrolls away ---------- */
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => $('#sticky').classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('#atc'));

  /* ---------- reviews (real customer reviews from catalog.json → store.reviews) ---------- */
  function renderReviews(list) {
    if (!list?.length) return;
    const AR = /[\u0600-\u06FF]/;
    const lead = (t) => {
      t = String(t);
      const a = t.match(/^([\u0600-\u06FF][^A-Za-z]*?)(?=[A-Za-z])/); // review that opens in Arabic
      if (a) return `<bdi class="ar" dir="rtl"><b>${esc(a[1].trim())}</b></bdi>${esc(t.slice(a[1].length))}`;
      const m = t.match(/^(.+?[!.?])(\s|$)/);
      return m && !AR.test(m[1]) ? `<b>${esc(m[1])}</b>${esc(t.slice(m[1].length))}` : esc(t);
    };
    $('#rev-track').innerHTML = list.map((r) => `<article class="rev"><span class="st" aria-label="${r.stars || 5} out of 5 stars">${'★'.repeat(r.stars || 5)}</span><p>${lead(r.text)}</p><span class="who">✓ ${r.author ? esc(r.author) + ' · ' : ''}Verified customer</span></article>`).join('');
    $('#rev-dots').innerHTML = list.map(() => '<i></i>').join('');
    const tr = $('#rev-track'), cards = $$('.rev', tr);
    const idx = () => cards.reduce((best, c, i) => Math.abs(c.offsetLeft - tr.scrollLeft - (tr.clientWidth - c.clientWidth) / 2) < Math.abs(cards[best].offsetLeft - tr.scrollLeft - (tr.clientWidth - cards[best].clientWidth) / 2) ? i : best, 0);
    const show = () => { const k = idx(); $$('#rev-dots i').forEach((d, i) => d.classList.toggle('on', i === k)); };
    const to = (k) => { const c = cards[(k + cards.length) % cards.length]; tr.scrollTo({ left: c.offsetLeft - (tr.clientWidth - c.clientWidth) / 2, behavior: 'smooth' }); };
    tr.addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
    $('#rev-prev').onclick = () => to(idx() - 1); $('#rev-next').onclick = () => to(idx() + 1);
    show();
    $('#reviews').hidden = false;
  }

  /* ---------- newsletter confirmation ---------- */
  if (new URLSearchParams(location.search).has('subscribed')) { $('#subscribed').hidden = false; $('.news-form').hidden = true; }

  fetch('data/catalog.json').then((r) => r.json()).then((cat) => {
    CAT = cat; P = cat.products.find((p) => p.featured) || cat.products[0];
    TIERS = P.bundles.tiers; sel = Math.min(P.bundles.default || 0, TIERS.length - 1);
    renderTiers(); renderCart(); renderReviews(cat.store.reviews);
    window.ttPixel?.track('ViewContent', { content_ids: [P.handle], content_type: 'product', value: TIERS[sel].price_cents / 100, currency: 'USD' });
  });
})();
