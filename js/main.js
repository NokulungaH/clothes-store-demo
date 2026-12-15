document.documentElement.classList.add('js');

/* Shop page. Catalogue, stock, orders and applications live in js/data.js (CS). */
const {
  SIZES, CAT_LABEL, BRANCHES, HOURS, PAY, LOW_STOCK,
  store, money, priceText, esc, emailOk, art,
} = CS;

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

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
let currentFilter = 'all';
function renderProducts() {
  const list = CS.products().filter((p) => currentFilter === 'all' || p.cat === currentFilter);
  grid.innerHTML = list.map((p) => {
    const soldOut = CS.totalStock(p) === 0;
    return `
    <li class="product${soldOut ? ' is-sold-out' : ''}">
      <div class="product-art">
        ${soldOut ? '<span class="product-badge badge-out">Sold out</span>' : p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : ''}
        ${art(p.cat, p.hex)}
        <span class="ph-label">Photo placeholder</span>
      </div>
      <div class="product-info">
        <h3>${esc(p.name)}</h3>
        <div class="product-meta">
          <span>${esc(p.colour)}</span>
          <span class="${p.price == null ? 'price-tbc' : 'price'}">${priceText(p.price)}</span>
        </div>
        <button class="btn" type="button" data-view="${p.id}" ${soldOut ? 'disabled' : ''}
          aria-label="${soldOut ? 'Sold out' : 'Choose size'}: ${esc(p.name)}, ${esc(p.colour)}">${soldOut ? 'Sold out' : 'Choose size'}</button>
      </div>
    </li>`;
  }).join('') || '<li class="muted">Nothing in this category right now.</li>';
}
renderProducts();

function setFilter(f) {
  currentFilter = f;
  $$('.chip').forEach((c) => {
    const on = c.dataset.filter === f;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  renderProducts();
}
$('.filters').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (b) setFilter(b.dataset.filter);
});
$$('[data-jump]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.jump)));

/* ---------- Product modal ---------- */
const pm = $('#product-modal');
let current = null;
const inCart = (id, size) => (cart.find((l) => l.id === id && l.size === size) || { qty: 0 }).qty;

grid.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  current = CS.product(b.dataset.view);
  $('#pm-art').innerHTML = art(current.cat, current.hex);
  $('#pm-cat').textContent = CAT_LABEL[current.cat];
  $('#pm-title').textContent = `${current.name} – ${current.colour}`;
  $('#pm-price').textContent = priceText(current.price);
  $('#pm-desc').textContent = current.desc;
  const sizes = SIZES[current.cat];
  $('#pm-sizes').innerHTML = sizes.map((s) => {
    const left = CS.stockOf(current.id, s);
    const out = left === 0;
    const only = sizes.length === 1 && !out;
    return `<label class="size-opt${out ? ' is-out' : ''}"><input type="radio" name="pm-size" value="${s}" ${out ? 'disabled' : ''} ${only ? 'checked' : ''}>
      <span>${s}${out ? '<small>Sold out</small>' : left <= LOW_STOCK ? `<small>${left} left</small>` : ''}</span></label>`;
  }).join('');
  $('#pm-qty').value = 1;
  $('#pm-error').textContent = '';
  openDialog(pm);
});
$('#pm-add').addEventListener('click', () => {
  const size = $('input[name="pm-size"]:checked', pm);
  if (!size) { $('#pm-error').textContent = 'Please choose a size.'; return; }
  const want = Math.min(10, Math.max(1, parseInt($('#pm-qty').value, 10) || 1));
  const room = CS.stockOf(current.id, size.value) - inCart(current.id, size.value);
  if (room <= 0) { $('#pm-error').textContent = 'You already have all the stock of this size in your cart.'; return; }
  const qty = Math.min(want, room);
  addToCart(current.id, size.value, qty);
  pm.close();
  toast(qty < want ? `Only ${qty} more available: added to cart` : `Added ${current.name} (${size.value}) to cart`);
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
    const p = CS.product(l.id);
    count += l.qty;
    if (!p || p.price == null) tbc = true; else total += p.price * l.qty;
  });
  return { total: tbc ? null : total, count, label: tbc ? 'Price TBC' : money(total) };
}
function renderCart() {
  cart = cart.filter((l) => CS.product(l.id));
  const { count, label } = cartTotals();
  const c = $('#cart-count');
  c.textContent = count;
  c.setAttribute('aria-label', `${count} item${count === 1 ? '' : 's'} in cart`);
  $('#cart-subtotal').textContent = label;
  $('#checkout-btn').hidden = !cart.length;
  const body = $('#cart-items');
  if (!cart.length) {
    body.innerHTML = '<div class="cart-empty"><p>Your cart is empty.</p><a class="btn btn-ghost" href="#shop" data-close-cart>Start shopping</a></div>';
    return;
  }
  body.innerHTML = cart.map((l, i) => {
    const p = CS.product(l.id);
    const left = CS.stockOf(l.id, l.size);
    return `<div class="cart-line">
      <div class="cart-thumb">${art(p.cat, p.hex)}</div>
      <div>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.colour)} · ${esc(l.size)}</p>
        ${l.qty > left ? `<p class="stock-warn">Only ${left} left in stock</p>` : ''}
        <div class="qty-ctrl">
          <button type="button" data-dec="${i}" aria-label="Decrease quantity">−</button>
          <span aria-live="polite">${l.qty}</span>
          <button type="button" data-inc="${i}" aria-label="Increase quantity" ${l.qty >= Math.min(10, left) ? 'disabled' : ''}>+</button>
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
$('#cart-btn').addEventListener('click', () => { renderCart(); openDialog(drawer); });
$('#cart-items').addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-close-cart]')) { drawer.close(); return; }
  if (t.dataset.inc) { const l = cart[t.dataset.inc]; l.qty = Math.min(10, CS.stockOf(l.id, l.size), l.qty + 1); }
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
    const p = CS.product(l.id);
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

function markInvalid(form, fields) {
  $$('[aria-invalid]', form).forEach((f) => f.removeAttribute('aria-invalid'));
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
  markInvalid(f, bad);
  if (bad.length) { $('#co-error').textContent = 'Please fill in the highlighted fields.'; return; }

  // Stock check (stock may have changed since the item went in the cart)
  const short = cart.find((l) => l.qty > CS.stockOf(l.id, l.size));
  if (short) {
    const p = CS.product(short.id);
    $('#co-error').textContent = `Sorry, only ${CS.stockOf(short.id, short.size)} × ${p.name} (${short.size}) left. Please update your cart.`;
    return;
  }
  $('#co-error').textContent = '';

  const pay = f.pay.value;
  const branch = BRANCHES.find((b) => b.id === f.branch.value);
  const { total } = cartTotals();
  const order = {
    ref: CS.newRef('A'),
    date: new Date().toISOString(),
    status: 'New',
    mode, pay,
    paid: !pay.startsWith('counter'),
    customer: { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim().toLowerCase() },
    branch: mode === 'pickup' && branch ? branch.name : null,
    address: mode === 'delivery' ? `${f.street.value.trim()}, ${f.city.value.trim()}, ${f.postcode.value.trim()}` : null,
    lines: cart.map((l) => {
      const p = CS.product(l.id);
      return { id: l.id, name: p.name, colour: p.colour, size: l.size, qty: l.qty, price: p.price };
    }),
    total,
  };
  cart.forEach((l) => CS.setStock(l.id, l.size, CS.stockOf(l.id, l.size) - l.qty));
  CS.saveOrders([order, ...CS.orders()]);
  cart = []; saveCart();
  renderProducts();

  const payLine = !order.paid
    ? `Pay at the counter (${pay === 'counter-cash' ? 'cash' : 'card'}) when you collect.`
    : 'In the live site you would now be sent to the secure payment page.';
  const where = mode === 'pickup'
    ? `We'll let you know when it's ready to collect at <strong>${esc(order.branch)}</strong>. Bring your order number.`
    : `We'll email tracking details to <strong>${esc(order.customer.email)}</strong> once it ships.`;
  const done = $('#co-done');
  done.innerHTML = `<p class="eyebrow">Order received (demo)</p><span class="ref">#${order.ref}</span>
    <p>${where}</p><p class="muted">${payLine}</p>
    <p class="muted small">Track it any time under <strong>Sign in / your account</strong> using this email.</p>
    <p class="form-note">Demo only: no payment was taken and nothing was sent.</p>
    <button class="btn" type="button" id="co-close">Keep shopping</button>`;
  coForm.hidden = true;
  done.hidden = false;
  done.focus();
  $('#co-close').addEventListener('click', () => co.close());
  renderAccount();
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
const statusClass = (s) => (s === 'Ready to collect' || s === 'Shipped' ? 'status-ready' : s === 'Cancelled' ? 'status-cancel' : '');
function renderAccount() {
  const u = store.get('cs_user', null);
  $('#account-label').textContent = u ? u.name.split(' ')[0] : 'Sign in';
  $('#acc-guest').hidden = !!u;
  $('#acc-user').hidden = !u;
  if (!u) return;
  $('#acc-hello').textContent = `Hi, ${u.name.split(' ')[0]}`;
  $('#acc-email').textContent = u.email;
  const mine = CS.orders().filter((o) => o.customer && o.customer.email === u.email);
  $('#acc-orders').innerHTML = mine.length
    ? mine.map((o) => {
      const n = o.legacy ? (o.legacyItems || 0) : o.lines.reduce((s, l) => s + l.qty, 0);
      return `<li><strong>#${esc(o.ref)} · ${n} item${n === 1 ? '' : 's'}${o.total != null ? ` · ${money(o.total)}` : ''}</strong>
        ${o.mode === 'pickup' ? `Collect at ${esc(o.branch)}` : 'Delivery'} · ${new Date(o.date).toLocaleDateString('en-ZA')}
        · <span class="status ${statusClass(o.status)}">${esc(o.status)}</span></li>`;
    }).join('')
    : '<li class="muted">No orders yet. Orders placed with this email show up here.</li>';
}
renderAccount();

const ACC_TABS = ['signin', 'register', 'staff'];
function selectTab(which) {
  ACC_TABS.forEach((t) => {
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
  const i = ACC_TABS.findIndex((t) => $(`#tab-${t}`).getAttribute('aria-selected') === 'true');
  const next = ACC_TABS[(i + (e.key === 'ArrowRight' ? 1 : ACC_TABS.length - 1)) % ACC_TABS.length];
  selectTab(next);
  $(`#tab-${next}`).focus();
});

/* ---------- Staff sign-in (demo) -> admin ---------- */
function renderStaff() { $('#admin-btn').hidden = !CS.staff(); }
renderStaff();
$('#panel-staff').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const email = f.email.value.trim().toLowerCase();
  if (!emailOk(email) || !f.password.value) { $('.form-error', f).textContent = 'Enter your staff email and password.'; return; }
  CS.staffSignIn(email);
  f.reset();
  location.href = 'admin.html';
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
  store.remove('cs_user');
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
  markInvalid(mf, bad);
  if (bad.length) { err.textContent = age < 16 ? 'Applicants must be 16 or older.' : 'Please fill in the highlighted fields.'; return; }
  if (age < 18 && !mf.guardian.checked) { err.textContent = 'Applicants under 18 need a parent or guardian to agree.'; mf.guardian.focus(); return; }
  if (!mf.consent.checked) { err.textContent = 'Please tick the consent box.'; mf.consent.focus(); return; }
  err.textContent = '';

  // Photos are not uploaded in the demo: only their count is kept.
  CS.saveApps([{
    ref: CS.newRef('M'),
    date: new Date().toISOString(),
    status: 'New',
    name: mf.name.value.trim(), age,
    email: mf.email.value.trim().toLowerCase(), phone: mf.phone.value.trim(),
    height: mf.height.value, size: mf.size.value, social: mf.social.value.trim(),
    about: mf.about.value.trim(), photos: mf.photos.files.length,
    guardian: age < 18,
  }, ...CS.apps()]);

  const first = esc(mf.name.value.trim().split(' ')[0]);
  mf.innerHTML = `<div class="form-success" tabindex="-1"><p class="eyebrow">Application received (demo)</p>
    <h3>Thanks, ${first}!</h3><p>The team reviews applications before each shoot and will contact you if there's a match.</p>
    <p class="form-note">Demo form: photos are not uploaded and nothing is sent.</p></div>`;
  $('.form-success', mf).focus();
});

/* ---------- Stay in step with the admin page (open in another tab) ---------- */
window.addEventListener('storage', (e) => {
  if (['cs_catalog', 'cs_stock'].includes(e.key)) { renderProducts(); renderCart(); }
  if (e.key === 'cs_orders' || e.key === 'cs_user') renderAccount();
  if (e.key === 'cs_staff') renderStaff();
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
