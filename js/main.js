document.documentElement.classList.add('js');

/* ==========================================================
   DATA: placeholders for the store to replace.
   Set `price` (in Rand) on each product once confirmed; until then
   the site shows "Price TBC" and the cart total stays TBC.
   ========================================================== */
const PRODUCTS = [
  { id: 'tee-essential-black', cat: 'tees', name: 'Essential Tee', colour: 'Black', hex: '#1c1c1c', price: null, badge: 'Core', desc: 'Everyday crew-neck tee. Fabric and fit details to be confirmed by the store.' },
  { id: 'tee-essential-white', cat: 'tees', name: 'Essential Tee', colour: 'White', hex: '#f7f7f2', price: null, desc: 'Everyday crew-neck tee. Fabric and fit details to be confirmed by the store.' },
  { id: 'tee-oversized-sand', cat: 'tees', name: 'Oversized Tee', colour: 'Sand', hex: '#cdb994', price: null, badge: 'New', desc: 'Relaxed, dropped-shoulder fit. Details to be confirmed by the store.' },
  { id: 'tee-graphic-orange', cat: 'tees', name: 'Graphic Tee', colour: 'Burnt orange', hex: '#c2410c', price: null, desc: 'Printed graphic tee. Artwork shown here is a placeholder.' },
  { id: 'ts-classic-black', cat: 'tracksuits', name: 'Classic Tracksuit', colour: 'Black', hex: '#202020', price: null, badge: 'Core', desc: 'Zip jacket and matching pants. Sold as a set. Details to be confirmed.' },
  { id: 'ts-classic-grey', cat: 'tracksuits', name: 'Classic Tracksuit', colour: 'Heather grey', hex: '#9a9a96', price: null, desc: 'Zip jacket and matching pants. Sold as a set. Details to be confirmed.' },
  { id: 'ts-tapered-olive', cat: 'tracksuits', name: 'Tapered Tracksuit', colour: 'Olive', hex: '#5b6236', price: null, badge: 'New', desc: 'Slimmer tapered leg. Details to be confirmed by the store.' },
  { id: 'ts-fleece-navy', cat: 'tracksuits', name: 'Fleece Tracksuit', colour: 'Navy', hex: '#1f2a44', price: null, desc: 'Brushed fleece set for winter. Details to be confirmed.' },
  { id: 'cap-dad-black', cat: 'caps', name: 'Dad Cap', colour: 'Black', hex: '#1c1c1c', price: null, desc: 'Curved peak, adjustable strap.' },
  { id: 'cap-snapback-lime', cat: 'caps', name: 'Snapback', colour: 'Lime', hex: '#b9e02c', price: null, badge: 'New', desc: 'Flat peak, snap closure.' },
  { id: 'cap-trucker-stone', cat: 'caps', name: 'Trucker Cap', colour: 'Stone', hex: '#d8d1c2', price: null, desc: 'Mesh back, foam front.' },
  { id: 'cap-dad-orange', cat: 'caps', name: 'Dad Cap', colour: 'Burnt orange', hex: '#c2410c', price: null, desc: 'Curved peak, adjustable strap.' },
];

const SIZES = {
  tees: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  tracksuits: ['S', 'M', 'L', 'XL', 'XXL'],
  caps: ['One size'],
};
const CAT_LABEL = { tees: 'T-shirt', tracksuits: 'Tracksuit', caps: 'Cap' };

const BRANCHES = [
  { id: 'b1', name: 'Branch 1', address: '[Shop number, Mall or street]<br>[Suburb, City]' },
  { id: 'b2', name: 'Branch 2', address: '[Shop number, Mall or street]<br>[Suburb, City]' },
  { id: 'b3', name: 'Branch 3', address: '[Shop number, Mall or street]<br>[Suburb, City]' },
];
const HOURS = [['Mon–Fri', '[00:00 – 00:00]'], ['Saturday', '[00:00 – 00:00]'], ['Sun & public hols', '[00:00 – 00:00]']];

const PAY = {
  pickup: [
    { v: 'online', t: 'Pay online now', s: 'Card or instant EFT. Just collect.' },
    { v: 'counter-card', t: 'Pay at the counter: card', s: 'Pay when you collect.' },
    { v: 'counter-cash', t: 'Pay at the counter: cash', s: 'Pay when you collect.' },
  ],
  delivery: [
    { v: 'card', t: 'Card', s: 'Visa, Mastercard' },
    { v: 'eft', t: 'Instant EFT', s: 'Pay straight from your bank app' },
    { v: 'qr', t: 'QR / mobile pay', s: 'Scan with your banking or wallet app' },
  ],
};

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => 'R' + n.toLocaleString('en-ZA', { minimumFractionDigits: 0 });
const priceText = (p) => (p == null ? 'Price TBC' : money(p));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function art(cat, hex) {
  const stroke = 'rgba(0,0,0,.35)';
  if (cat === 'tees') {
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M35 12 50 18 65 12 88 24 80 42 70 38 70 90 30 90 30 38 20 42 12 24Z" fill="${hex}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/><path d="M42 14c2 5 14 5 16 0" fill="none" stroke="${stroke}" stroke-width="1.5"/></svg>`;
  }
  if (cat === 'tracksuits') {
    return `<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M30 6 50 10 70 6 88 16 84 50 74 48 72 56 28 56 26 48 16 50 12 16Z" fill="${hex}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 10V56" stroke="${stroke}" stroke-width="1.5"/><path d="M14 18 18 48M86 18 82 48" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/><path d="M30 60H70L72 106H55L50 74 45 106H28Z" fill="${hex}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/><path d="M33 62 31 104M67 62 69 104" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/></svg>`;
  }
  return `<svg viewBox="0 0 100 70" aria-hidden="true"><path d="M18 48C18 22 32 10 52 10S84 24 84 48Z" fill="${hex}" stroke="${stroke}" stroke-width="1.5"/><path d="M52 10V48M36 14C32 24 31 36 32 48M68 14C72 24 73 36 72 48" stroke="${stroke}" stroke-width="1.2" fill="none"/><circle cx="52" cy="10" r="3" fill="${hex}" stroke="${stroke}"/><path d="M14 48H84C90 48 98 52 96 58 94 62 84 60 70 58H14Z" fill="${hex}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function openDialog(d) {
  if (!d.open) d.showModal();
  document.body.classList.add('no-scroll');
}
$$('dialog').forEach((d) => {
  d.addEventListener('close', () => {
    if (!$$('dialog').some((x) => x.open)) document.body.classList.remove('no-scroll');
  });
  // Click on backdrop closes
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
});

/* ---------- Footer year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Mobile nav ---------- */
const toggle = $('.nav-toggle');
const nav = $('#site-nav');
if (toggle && nav) {
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
}

/* ---------- Category art ---------- */
$$('.cat-art').forEach((el) => {
  const map = { tee: ['tees', '#c2410c'], tracksuit: ['tracksuits', '#1c1c1c'], cap: ['caps', '#d6ff3d'] };
  const [cat, hex] = map[el.dataset.art];
  el.innerHTML = art(cat, hex);
});

/* ---------- Shop ---------- */
const grid = $('#product-grid');
function renderProducts(filter = 'all') {
  const list = PRODUCTS.filter((p) => filter === 'all' || p.cat === filter);
  grid.innerHTML = list.map((p) => `
    <li class="product">
      <div class="product-art">
        ${p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : ''}
        ${art(p.cat, p.hex)}
        <span class="ph-label">Photo placeholder</span>
      </div>
      <div class="product-info">
        <h3>${esc(p.name)}</h3>
        <div class="product-meta">
          <span>${esc(p.colour)}</span>
          <span class="${p.price == null ? 'price-tbc' : 'price'}">${priceText(p.price)}</span>
        </div>
        <button class="btn" type="button" data-view="${p.id}" aria-label="Choose size: ${esc(p.name)}, ${esc(p.colour)}">Choose size</button>
      </div>
    </li>`).join('');
}
renderProducts();

function setFilter(f) {
  $$('.chip').forEach((c) => {
    const on = c.dataset.filter === f;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  renderProducts(f);
}
$('.filters').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (b) setFilter(b.dataset.filter);
});
$$('[data-jump]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.jump)));

/* ---------- Product modal ---------- */
const pm = $('#product-modal');
let current = null;
grid.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  current = PRODUCTS.find((p) => p.id === b.dataset.view);
  $('#pm-art').innerHTML = art(current.cat, current.hex);
  $('#pm-cat').textContent = CAT_LABEL[current.cat];
  $('#pm-title').textContent = `${current.name} – ${current.colour}`;
  $('#pm-price').textContent = priceText(current.price);
  $('#pm-desc').textContent = current.desc;
  const sizes = SIZES[current.cat];
  $('#pm-sizes').innerHTML = sizes.map((s, i) => `
    <label class="size-opt"><input type="radio" name="pm-size" value="${s}" ${sizes.length === 1 && i === 0 ? 'checked' : ''}><span>${s}</span></label>`).join('');
  $('#pm-qty').value = 1;
  $('#pm-error').textContent = '';
  openDialog(pm);
});
$('#pm-add').addEventListener('click', () => {
  const size = $('input[name="pm-size"]:checked', pm);
  if (!size) { $('#pm-error').textContent = 'Please choose a size.'; return; }
  const qty = Math.min(10, Math.max(1, parseInt($('#pm-qty').value, 10) || 1));
  addToCart(current.id, size.value, qty);
  pm.close();
  toast(`Added ${current.name} (${size.value}) to cart`);
});

/* ---------- Cart ---------- */
let cart = store.get('cs_cart', []);
const saveCart = () => { store.set('cs_cart', cart); renderCart(); };
function addToCart(id, size, qty) {
  const line = cart.find((l) => l.id === id && l.size === size);
  if (line) line.qty = Math.min(10, line.qty + qty);
  else cart.push({ id, size, qty });
  saveCart();
  const c = $('#cart-count');
  c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
}
function cartTotals() {
  let total = 0; let tbc = false; let count = 0;
  cart.forEach((l) => {
    const p = PRODUCTS.find((x) => x.id === l.id);
    count += l.qty;
    if (!p || p.price == null) tbc = true; else total += p.price * l.qty;
  });
  return { total, tbc, count, label: tbc ? 'Price TBC' : money(total) };
}
function renderCart() {
  const { count, label } = cartTotals();
  const c = $('#cart-count');
  c.textContent = count;
  c.setAttribute('aria-label', `${count} item${count === 1 ? '' : 's'} in cart`);
  $('#cart-subtotal').textContent = label;
  $('#checkout-btn').disabled = !cart.length;
  $('#checkout-btn').hidden = !cart.length;
  const body = $('#cart-items');
  if (!cart.length) {
    body.innerHTML = '<div class="cart-empty"><p>Your cart is empty.</p><a class="btn btn-ghost" href="#shop" data-close-cart>Start shopping</a></div>';
    return;
  }
  body.innerHTML = cart.map((l, i) => {
    const p = PRODUCTS.find((x) => x.id === l.id);
    if (!p) return '';
    return `<div class="cart-line">
      <div class="cart-thumb">${art(p.cat, p.hex)}</div>
      <div>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.colour)} · ${esc(l.size)}</p>
        <div class="qty-ctrl">
          <button type="button" data-dec="${i}" aria-label="Decrease quantity">−</button>
          <span aria-live="polite">${l.qty}</span>
          <button type="button" data-inc="${i}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="line-right">
        <span>${p.price == null ? 'TBC' : money(p.price * l.qty)}</span>
        <button type="button" class="link-btn" data-remove="${i}">Remove</button>
      </div>
    </div>`;
  }).join('');
}
renderCart();

const drawer = $('#cart-drawer');
$('#cart-btn').addEventListener('click', () => openDialog(drawer));
$('#cart-items').addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-close-cart]')) { drawer.close(); return; }
  if (t.dataset.inc) cart[t.dataset.inc].qty = Math.min(10, cart[t.dataset.inc].qty + 1);
  else if (t.dataset.dec) { const l = cart[t.dataset.dec]; l.qty -= 1; if (l.qty < 1) cart.splice(t.dataset.dec, 1); }
  else if (t.dataset.remove) cart.splice(t.dataset.remove, 1);
  else return;
  saveCart();
});

/* ---------- Checkout ---------- */
const co = $('#checkout-modal');
const coForm = $('#checkout-form');
$('#co-branch').innerHTML = '<option value="">Choose a branch</option>' + BRANCHES.map((b) => `<option value="${b.id}">${b.name}</option>`).join('');

function renderPay() {
  const mode = coForm.fulfil.value;
  $('#pay-options').innerHTML = PAY[mode].map((o, i) => `
    <label class="choice"><input type="radio" name="pay" value="${o.v}" ${i === 0 ? 'checked' : ''}><span><strong>${o.t}</strong><small>${o.s}</small></span></label>`).join('');
  $$('[data-show]', coForm).forEach((el) => { el.hidden = el.dataset.show !== mode; });
  renderSummary();
}
function renderSummary() {
  const { label } = cartTotals();
  const mode = coForm.fulfil.value;
  const items = cart.map((l) => {
    const p = PRODUCTS.find((x) => x.id === l.id);
    return `<li><span>${l.qty} × ${esc(p.name)} (${esc(p.colour)}, ${esc(l.size)})</span><span>${p.price == null ? 'TBC' : money(p.price * l.qty)}</span></li>`;
  }).join('');
  $('#co-summary').innerHTML = `<ul>${items}<li><span>${mode === 'pickup' ? 'Collection' : 'Delivery fee'}</span><span>${mode === 'pickup' ? 'Free' : 'TBC'}</span></li></ul>
    <p class="total-row"><span>Total</span><strong>${label}</strong></p>`;
  const pay = coForm.pay ? coForm.pay.value : '';
  $('#co-submit').textContent = pay.startsWith('counter') ? 'Reserve order' : 'Place order & pay';
}
coForm.addEventListener('change', (e) => {
  if (e.target.name === 'fulfil') renderPay();
  if (e.target.name === 'pay') renderSummary();
});

$('#checkout-btn').addEventListener('click', () => {
  drawer.close();
  coForm.hidden = false;
  $('#co-done').hidden = true;
  $('#co-error').textContent = '';
  const u = store.get('cs_user', null);
  if (u) { coForm.name.value ||= u.name; coForm.email.value ||= u.email; }
  renderPay();
  openDialog(co);
});

function markInvalid(fields) {
  $$('[aria-invalid]', coForm).forEach((f) => f.removeAttribute('aria-invalid'));
  fields.forEach((f) => f.setAttribute('aria-invalid', 'true'));
  if (fields[0]) fields[0].focus();
}
coForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = coForm;
  const mode = f.fulfil.value;
  const bad = [];
  if (!f.name.value.trim()) bad.push(f.name);
  if (!f.phone.value.trim()) bad.push(f.phone);
  if (!emailOk(f.email.value.trim())) bad.push(f.email);
  if (mode === 'pickup' && !f.branch.value) bad.push(f.branch);
  if (mode === 'delivery') ['street', 'city', 'postcode'].forEach((n) => { if (!f[n].value.trim()) bad.push(f[n]); });
  markInvalid(bad);
  if (bad.length) { $('#co-error').textContent = 'Please fill in the highlighted fields.'; return; }
  $('#co-error').textContent = '';

  const ref = 'A' + Math.floor(1000 + Math.random() * 9000);
  const pay = f.pay.value;
  const branch = BRANCHES.find((b) => b.id === f.branch.value);
  const order = {
    ref, mode, pay, email: f.email.value.trim().toLowerCase(), date: new Date().toISOString(),
    items: cart.reduce((n, l) => n + l.qty, 0), branch: branch ? branch.name : null,
  };
  const orders = store.get('cs_orders', []);
  orders.unshift(order);
  store.set('cs_orders', orders);
  cart = []; saveCart();

  const payLine = pay.startsWith('counter')
    ? `Pay at the counter (${pay === 'counter-cash' ? 'cash' : 'card'}) when you collect.`
    : 'In the live site you would now be sent to the secure payment page.';
  const where = mode === 'pickup'
    ? `We'll let you know when it's ready to collect at <strong>${esc(order.branch)}</strong>. Bring your order number.`
    : `We'll email tracking details to <strong>${esc(order.email)}</strong> once it ships.`;
  const done = $('#co-done');
  done.innerHTML = `<p class="eyebrow">Order received (demo)</p><span class="ref">#${ref}</span>
    <p>${where}</p><p class="muted">${payLine}</p>
    <p class="form-note">Demo only: no payment was taken and nothing was sent.</p>
    <button class="btn" type="button" id="co-close">Keep shopping</button>`;
  coForm.hidden = true;
  done.hidden = false;
  done.focus();
  $('#co-close').addEventListener('click', () => co.close());
});

/* ---------- Branches ---------- */
$('#branch-list').innerHTML = BRANCHES.map((b) => `
  <li class="branch reveal">
    <div class="placeholder-img" role="img" aria-label="${b.name} storefront photo placeholder">Storefront photo</div>
    <div class="branch-body">
      <h3>${b.name}</h3>
      <address>${b.address}</address>
      <table class="hours">
        <caption class="visually-hidden">${b.name} opening hours</caption>
        <tbody>${HOURS.map(([d, h]) => `<tr><th scope="row">${d}</th><td>${h}</td></tr>`).join('')}</tbody>
      </table>
    </div>
  </li>`).join('');

/* ---------- Accounts (demo: stored in this browser, no passwords kept) ---------- */
const acc = $('#account-modal');
function renderAccount() {
  const u = store.get('cs_user', null);
  $('#account-label').textContent = u ? u.name.split(' ')[0] : 'Sign in';
  $('#acc-guest').hidden = !!u;
  $('#acc-user').hidden = !u;
  if (!u) return;
  $('#acc-hello').textContent = `Hi, ${u.name.split(' ')[0]}`;
  $('#acc-email').textContent = u.email;
  const mine = store.get('cs_orders', []).filter((o) => o.email === u.email);
  $('#acc-orders').innerHTML = mine.length
    ? mine.map((o) => `<li><strong>#${esc(o.ref)} · ${o.items} item${o.items === 1 ? '' : 's'}</strong>
        ${o.mode === 'pickup' ? `Collect at ${esc(o.branch)}` : 'Delivery'} · ${new Date(o.date).toLocaleDateString('en-ZA')}
        · <span class="status ${o.mode === 'pickup' ? 'status-ready' : ''}">${o.mode === 'pickup' ? 'Being packed' : 'Processing'}</span></li>`).join('')
    : '<li class="muted">No orders yet.</li>';
}
renderAccount();

function selectTab(which) {
  ['signin', 'register'].forEach((t) => {
    const on = t === which;
    const tab = $(`#tab-${t}`);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(`#panel-${t}`).hidden = !on;
  });
}
$('.tabs').addEventListener('click', (e) => {
  const t = e.target.closest('[role="tab"]');
  if (t) selectTab(t.id.replace('tab-', ''));
});
$('.tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const next = $('#tab-signin').getAttribute('aria-selected') === 'true' ? 'register' : 'signin';
  selectTab(next);
  $(`#tab-${next}`).focus();
});

function openAccount(tab = 'signin') {
  selectTab(tab);
  $$('.form-error', acc).forEach((el) => { el.textContent = ''; });
  renderAccount();
  openDialog(acc);
}
$('#account-btn').addEventListener('click', () => openAccount());
$$('[data-open-account]').forEach((b) => b.addEventListener('click', () => openAccount(b.dataset.openAccount)));

function signIn(name, email) {
  store.set('cs_user', { name, email });
  renderAccount();
  toast(`Welcome, ${name.split(' ')[0]}`);
}
$('#panel-signin').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const email = f.email.value.trim().toLowerCase();
  const err = $('.form-error', f);
  if (!emailOk(email) || !f.password.value) { err.textContent = 'Enter your email and password.'; return; }
  const known = store.get('cs_accounts', {});
  const name = known[email] || email.split('@')[0];
  f.reset();
  signIn(name, email);
});
$('#panel-register').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const email = f.email.value.trim().toLowerCase();
  const err = $('.form-error', f);
  if (!name) { err.textContent = 'Please enter your name.'; return; }
  if (!emailOk(email)) { err.textContent = 'Please enter a valid email.'; return; }
  if (f.password.value.length < 8) { err.textContent = 'Password needs at least 8 characters.'; return; }
  const known = store.get('cs_accounts', {});
  known[email] = name;
  store.set('cs_accounts', known);
  f.reset();
  signIn(name, email);
});
$('#sign-out').addEventListener('click', () => {
  localStorage.removeItem('cs_user');
  renderAccount();
  acc.close();
  toast('Signed out');
});

/* ---------- Model application ---------- */
const mf = $('#model-form');
mf.age.addEventListener('input', () => {
  const a = parseInt(mf.age.value, 10);
  $('.guardian', mf).hidden = !(a >= 16 && a < 18);
});
mf.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#model-error');
  const bad = [];
  const age = parseInt(mf.age.value, 10);
  if (!mf.name.value.trim()) bad.push(mf.name);
  if (!(age >= 16)) bad.push(mf.age);
  if (!emailOk(mf.email.value.trim())) bad.push(mf.email);
  if (!mf.phone.value.trim()) bad.push(mf.phone);
  $$('[aria-invalid]', mf).forEach((f) => f.removeAttribute('aria-invalid'));
  bad.forEach((f) => f.setAttribute('aria-invalid', 'true'));
  if (bad.length) { err.textContent = age < 16 ? 'Applicants must be 16 or older.' : 'Please fill in the highlighted fields.'; bad[0].focus(); return; }
  if (age < 18 && !mf.guardian.checked) { err.textContent = 'Applicants under 18 need a parent or guardian to agree.'; mf.guardian.focus(); return; }
  if (!mf.consent.checked) { err.textContent = 'Please tick the consent box.'; mf.consent.focus(); return; }
  err.textContent = '';
  const first = esc(mf.name.value.trim().split(' ')[0]);
  mf.innerHTML = `<div class="form-success" tabindex="-1"><p class="eyebrow">Application received (demo)</p>
    <h3>Thanks, ${first}!</h3><p>The team reviews applications before each shoot and will contact you if there's a match.</p>
    <p class="form-note">Demo form: nothing was sent or uploaded.</p></div>`;
  $('.form-success', mf).focus();
});

/* ---------- Reveal-on-scroll ---------- */
const revealEls = $$('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.15 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}
