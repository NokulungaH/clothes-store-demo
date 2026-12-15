/* Demo admin: orders, stock, prices and model applications.
   Reads and writes the same browser storage as the shop (see js/data.js). */
const { SIZES, CAT_LABEL, STATUSES, APP_STATUSES, PAY_LABEL, LOW_STOCK, store, money, esc, emailOk, art } = CS;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
const fmtDate = (iso) => new Date(iso).toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const itemCount = (o) => (o.legacy ? (o.legacyItems || 0) : o.lines.reduce((n, l) => n + l.qty, 0));
const isDone = (s) => s === 'Collected' || s === 'Delivered';
const pillClass = (s) => ({
  New: 'pill-new', 'Being packed': 'pill-wip', 'Ready to collect': 'pill-ready', Shipped: 'pill-ready',
  Collected: 'pill-done', Delivered: 'pill-done', Cancelled: 'pill-cancel',
  Shortlisted: 'pill-wip', 'Booked for shoot': 'pill-ready', 'Not this time': 'pill-cancel',
}[s] || '');

/* ---------- Login (demo) ---------- */
function showApp() {
  const staff = CS.staff();
  $('#login-view').hidden = !!staff;
  $('#app-view').hidden = !staff;
  if (staff) { $('#hello').textContent = `Signed in as ${staff}`; renderAll(); }
}
$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (!emailOk(f.email.value.trim()) || !f.password.value) { $('.form-error', f).textContent = 'Enter an email and password.'; return; }
  CS.staffSignIn(f.email.value.trim().toLowerCase());
  f.reset();
  showApp();
  $('#admin-main').focus();
});
$('#logout').addEventListener('click', () => { CS.staffSignOut(); location.href = 'index.html'; });

/* ---------- Section nav ---------- */
function showView(v) {
  $$('.admin-nav button').forEach((b) => {
    if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== v; });
  history.replaceState(null, '', '#' + v);
}
$('.admin-nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (b) { showView(b.dataset.view); $('#admin-main').focus({ preventScroll: true }); window.scrollTo(0, 0); }
});
document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { e.preventDefault(); showView(go.dataset.go); window.scrollTo(0, 0); }
});

/* ---------- Overview ---------- */
function lowStockRows() {
  const rows = [];
  CS.products({ includeHidden: true }).forEach((p) => {
    SIZES[p.cat].forEach((sz) => {
      const n = CS.stockOf(p.id, sz);
      if (n <= LOW_STOCK) rows.push({ p, sz, n });
    });
  });
  return rows.sort((a, b) => a.n - b.n);
}
function renderOverview() {
  const orders = CS.orders();
  const apps = CS.apps();
  const low = lowStockRows();
  const count = (fn) => orders.filter(fn).length;
  const stats = [
    { n: count((o) => o.status === 'New'), t: 'New orders', go: 'orders', f: 'New' },
    { n: count((o) => o.status === 'Being packed'), t: 'Being packed', go: 'orders', f: 'Being packed' },
    { n: count((o) => o.status === 'Ready to collect'), t: 'Waiting for collection', go: 'orders', f: 'Ready to collect' },
    { n: count((o) => !o.paid && o.status !== 'Cancelled'), t: 'To be paid at counter', go: 'orders', f: 'all' },
    { n: low.filter((r) => r.n === 0).length, t: 'Sizes sold out', go: 'stock', f: 'low' },
    { n: apps.filter((a) => a.status === 'New').length, t: 'New model applications', go: 'models' },
  ];
  $('#stats').innerHTML = stats.map((s) => `
    <li><a class="stat${s.n ? ' stat-hot' : ''}" href="#${s.go}" data-go="${s.go}" ${s.f ? `data-filter-to="${s.f}"` : ''}>
      <span class="stat-n">${s.n}</span><span class="stat-t">${s.t}</span></a></li>`).join('');

  $('#latest-orders').innerHTML = orders.slice(0, 5).map((o) => `
    <li><span><strong>#${esc(o.ref)}</strong> ${esc(o.customer.name)}<br><small class="muted">${fmtDate(o.date)} · ${itemCount(o)} item${itemCount(o) === 1 ? '' : 's'} · ${o.mode === 'pickup' ? esc(o.branch) : 'Delivery'}</small></span>
      <span class="pill ${pillClass(o.status)}">${esc(o.status)}</span></li>`).join('')
    || '<li class="muted">No orders yet. Place one on the shop or add sample orders below.</li>';

  $('#low-stock').innerHTML = low.slice(0, 6).map((r) => `
    <li><span><strong>${esc(r.p.name)}</strong> ${esc(r.p.colour)}<br><small class="muted">Size ${esc(r.sz)}</small></span>
      <span class="pill ${r.n === 0 ? 'pill-cancel' : 'pill-wip'}">${r.n === 0 ? 'Sold out' : `${r.n} left`}</span></li>`).join('')
    + (low.length > 6 ? `<li><a href="#stock" data-go="stock" data-filter-to="low">See all ${low.length} →</a></li>` : '')
    || '<li class="muted">All sizes have more than 3 in stock.</li>';

  const newOrders = count((o) => o.status === 'New');
  const newApps = apps.filter((a) => a.status === 'New').length;
  setBadge('#badge-orders', newOrders);
  setBadge('#badge-stock', low.filter((r) => r.n === 0).length);
  setBadge('#badge-models', newApps);
}
function setBadge(sel, n) {
  const b = $(sel);
  b.hidden = !n;
  b.textContent = n;
  b.setAttribute('aria-label', `${n} need attention`);
}
$('#stats').addEventListener('click', (e) => {
  const a = e.target.closest('[data-filter-to]');
  if (a && a.dataset.go === 'orders') setOrderFilter(a.dataset.filterTo);
  if (a && a.dataset.go === 'stock') setStockFilter(a.dataset.filterTo);
});
$('#low-stock').addEventListener('click', (e) => {
  if (e.target.closest('[data-filter-to]')) setStockFilter('low');
});

/* ---------- Orders ---------- */
const ORDER_FILTERS = [
  ['all', 'All'], ['New', 'New'], ['Being packed', 'Being packed'], ['Ready to collect', 'Ready to collect'],
  ['Shipped', 'Shipped'], ['done', 'Completed'], ['Cancelled', 'Cancelled'],
];
let orderFilter = 'all';
$('#order-filters').innerHTML = ORDER_FILTERS.map(([v, t]) =>
  `<button type="button" class="chip${v === 'all' ? ' is-active' : ''}" data-filter="${v}" aria-pressed="${v === 'all'}">${t}</button>`).join('');
function setOrderFilter(v) {
  orderFilter = v;
  $$('#order-filters .chip').forEach((c) => {
    const on = c.dataset.filter === v;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  renderOrders();
}
$('#order-filters').addEventListener('click', (e) => {
  const c = e.target.closest('.chip');
  if (c) setOrderFilter(c.dataset.filter);
});
$('#order-search').addEventListener('input', renderOrders);

function nextStatus(o) {
  const flow = STATUSES[o.mode];
  const i = flow.indexOf(o.status);
  if (o.status === 'Cancelled' || i >= flow.length - 2) return null; // last real step is before "Cancelled"
  return flow[i + 1];
}
function renderOrders() {
  const q = $('#order-search').value.trim().toLowerCase();
  const list = CS.orders().filter((o) => {
    if (orderFilter === 'done' && !isDone(o.status)) return false;
    if (!['all', 'done'].includes(orderFilter) && o.status !== orderFilter) return false;
    if (!q) return true;
    return [o.ref, o.customer.name, o.customer.email].some((x) => String(x).toLowerCase().includes(q));
  });
  $('#order-count').textContent = `${list.length} order${list.length === 1 ? '' : 's'}`;
  $('#order-list').innerHTML = list.map((o) => {
    const next = nextStatus(o);
    return `<li class="order-card" data-ref="${esc(o.ref)}">
      <div class="oc-head">
        <div><strong class="oc-ref">#${esc(o.ref)}</strong> <span class="muted small">${fmtDate(o.date)}</span>${o.sample ? ' <span class="pill">Sample</span>' : ''}</div>
        <span class="pill ${pillClass(o.status)}">${esc(o.status)}</span>
      </div>
      <div class="oc-grid">
        <div>
          <h3 class="oc-h">Customer</h3>
          <p>${esc(o.customer.name)}<br>
            <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a><br>
            <a href="mailto:${esc(o.customer.email)}">${esc(o.customer.email)}</a></p>
        </div>
        <div>
          <h3 class="oc-h">${o.mode === 'pickup' ? 'Collect in store' : 'Delivery'}</h3>
          <p>${o.mode === 'pickup' ? esc(o.branch) : esc(o.address)}</p>
          <h3 class="oc-h">Payment</h3>
          <p>${esc(PAY_LABEL[o.pay] || o.pay)}<br>
            <span class="pill ${o.paid ? 'pill-done' : 'pill-wip'}">${o.paid ? 'Paid' : 'Not paid yet'}</span></p>
        </div>
        <div class="oc-items">
          <h3 class="oc-h">Items (${itemCount(o)})</h3>
          ${o.legacy ? '<p class="muted small">Item details weren&rsquo;t saved for orders placed in the first version of the demo.</p>' : ''}
          <ul>${o.lines.map((l) => `<li><span>${l.qty} × ${esc(l.name)} · ${esc(l.colour)} · ${esc(l.size)}</span><span>${l.price == null ? 'TBC' : money(l.price * l.qty)}</span></li>`).join('')}</ul>
          <p class="oc-total"><span>Total</span><strong>${o.total == null ? 'Price TBC' : money(o.total)}</strong></p>
        </div>
      </div>
      <div class="oc-actions">
        ${next ? `<button class="btn btn-small" type="button" data-next="${esc(next)}">Mark “${esc(next)}”</button>` : ''}
        ${!o.paid && o.status !== 'Cancelled' ? '<button class="btn btn-small btn-ghost" type="button" data-paid>Mark paid</button>' : ''}
        <label class="inline-select">Status
          <select data-status>${STATUSES[o.mode].map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </label>
      </div>
    </li>`;
  }).join('') || '<li class="empty">No orders match.</li>';
}
function updateOrder(ref, fn) {
  const orders = CS.orders();
  const o = orders.find((x) => x.ref === ref);
  if (!o) return;
  const before = o.status;
  fn(o);
  // Cancelling puts the items back in stock; un-cancelling takes them out again.
  if (before !== 'Cancelled' && o.status === 'Cancelled') o.lines.forEach((l) => CS.setStock(l.id, l.size, CS.stockOf(l.id, l.size) + l.qty));
  if (before === 'Cancelled' && o.status !== 'Cancelled') o.lines.forEach((l) => CS.setStock(l.id, l.size, CS.stockOf(l.id, l.size) - l.qty));
  CS.saveOrders(orders);
  renderAll();
  const status = o.status !== before ? `#${ref} is now “${o.status}”${o.status === 'Cancelled' ? ' (items restocked)' : ''}` : `#${ref} marked as paid`;
  toast(status);
  const card = $(`.order-card[data-ref="${ref}"]`);
  if (card) ($('[data-next]', card) || $('[data-status]', card)).focus();
}
$('#order-list').addEventListener('click', (e) => {
  const card = e.target.closest('.order-card');
  if (!card) return;
  if (e.target.closest('[data-next]')) updateOrder(card.dataset.ref, (o) => { o.status = e.target.closest('[data-next]').dataset.next; });
  if (e.target.closest('[data-paid]')) updateOrder(card.dataset.ref, (o) => { o.paid = true; });
});
$('#order-list').addEventListener('change', (e) => {
  if (!e.target.matches('[data-status]')) return;
  const ref = e.target.closest('.order-card').dataset.ref;
  updateOrder(ref, (o) => { o.status = e.target.value; });
});

/* ---------- Stock & prices ---------- */
let stockFilter = 'all';
function setStockFilter(v) {
  stockFilter = v;
  $$('#stock-filters .chip').forEach((c) => {
    const on = c.dataset.filter === v;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  renderStock();
}
$('#stock-filters').addEventListener('click', (e) => {
  const c = e.target.closest('.chip');
  if (c) setStockFilter(c.dataset.filter);
});
function renderStock() {
  const list = CS.products({ includeHidden: true }).filter((p) => {
    if (stockFilter === 'low') return SIZES[p.cat].some((sz) => CS.stockOf(p.id, sz) <= LOW_STOCK);
    return stockFilter === 'all' || p.cat === stockFilter;
  });
  $('#stock-list').innerHTML = list.map((p) => `
    <li class="stock-card${p.hidden ? ' is-hidden' : ''}" data-id="${p.id}">
      <div class="sc-art">${art(p.cat, p.hex)}</div>
      <div class="sc-body">
        <div class="sc-head">
          <div><h2 class="sc-name">${esc(p.name)}</h2><p class="muted small">${esc(p.colour)} · ${CAT_LABEL[p.cat]} · ${CS.totalStock(p)} in stock</p></div>
          <label class="check sc-visible"><input type="checkbox" data-visible ${p.hidden ? '' : 'checked'}> Show on shop</label>
        </div>
        <div class="sc-fields">
          <label class="price-field">Price (R)
            <input type="number" min="0" step="1" inputmode="decimal" data-price value="${p.price ?? ''}" placeholder="TBC">
          </label>
          <fieldset class="size-stock">
            <legend>Stock per size</legend>
            ${SIZES[p.cat].map((sz) => {
              const n = CS.stockOf(p.id, sz);
              return `<label class="${n === 0 ? 'is-out' : n <= LOW_STOCK ? 'is-low' : ''}">${sz}
                <input type="number" min="0" step="1" inputmode="numeric" data-size="${sz}" value="${n}"></label>`;
            }).join('')}
          </fieldset>
        </div>
      </div>
    </li>`).join('') || '<li class="empty">Nothing is low on stock.</li>';
}
$('#stock-list').addEventListener('change', (e) => {
  const card = e.target.closest('.stock-card');
  if (!card) return;
  const id = card.dataset.id;
  const p = CS.product(id);
  const t = e.target;
  if (t.matches('[data-size]')) {
    CS.setStock(id, t.dataset.size, t.value);
    toast(`${p.name} ${p.colour} (${t.dataset.size}): ${CS.stockOf(id, t.dataset.size)} in stock`);
  } else if (t.matches('[data-price]')) {
    const v = t.value === '' ? null : Math.max(0, Number(t.value));
    CS.editProduct(id, { price: v });
    toast(`${p.name} ${p.colour}: ${v == null ? 'Price TBC' : money(v)}`);
  } else if (t.matches('[data-visible]')) {
    CS.editProduct(id, { hidden: !t.checked });
    toast(`${p.name} ${p.colour} ${t.checked ? 'is showing on' : 'is hidden from'} the shop`);
  } else return;
  const focusSel = t.matches('[data-size]') ? `[data-size="${t.dataset.size}"]` : t.matches('[data-price]') ? '[data-price]' : '[data-visible]';
  renderStock(); renderOverview();
  const again = $(`.stock-card[data-id="${id}"] ${focusSel}`);
  if (again) again.focus();
});

/* ---------- Model applications ---------- */
function renderApps() {
  const apps = CS.apps();
  $('#app-list').innerHTML = apps.map((a) => `
    <li class="app-card" data-ref="${esc(a.ref)}">
      <div class="oc-head">
        <div><strong>${esc(a.name)}</strong> <span class="muted small">${fmtDate(a.date)}</span></div>
        <span class="pill ${pillClass(a.status)}">${esc(a.status)}</span>
      </div>
      <dl class="app-facts">
        <div><dt>Age</dt><dd>${esc(a.age)}${a.guardian ? ' (guardian consent)' : ''}</dd></div>
        <div><dt>Height</dt><dd>${a.height ? esc(a.height) + ' cm' : '–'}</dd></div>
        <div><dt>Size</dt><dd>${esc(a.size) || '–'}</dd></div>
        <div><dt>Photos</dt><dd>${a.photos} attached</dd></div>
        <div><dt>Social</dt><dd>${esc(a.social) || '–'}</dd></div>
        <div><dt>Contact</dt><dd><a href="tel:${esc(a.phone)}">${esc(a.phone)}</a> · <a href="mailto:${esc(a.email)}">${esc(a.email)}</a></dd></div>
      </dl>
      ${a.about ? `<p class="app-about">“${esc(a.about)}”</p>` : ''}
      <div class="oc-actions">
        <label class="inline-select">Status
          <select data-app-status>${APP_STATUSES.map((s) => `<option ${s === a.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </label>
      </div>
    </li>`).join('') || '<li class="empty">No applications yet. They appear here when someone sends the “Model for us” form on the shop.</li>';
}
$('#app-list').addEventListener('change', (e) => {
  if (!e.target.matches('[data-app-status]')) return;
  const ref = e.target.closest('.app-card').dataset.ref;
  const apps = CS.apps();
  const a = apps.find((x) => x.ref === ref);
  a.status = e.target.value;
  CS.saveApps(apps);
  renderApps(); renderOverview();
  toast(`${a.name}: ${a.status}`);
  $(`.app-card[data-ref="${ref}"] [data-app-status]`).focus();
});

/* ---------- Demo tools ---------- */
$('#add-samples').addEventListener('click', () => {
  const ps = CS.products();
  const pick = (i) => ps[(i * 5 + 3) % ps.length];
  const mk = (i, mode, pay, status) => {
    const p = pick(i); const q = pick(i + 4);
    const lines = [
      { id: p.id, name: p.name, colour: p.colour, size: SIZES[p.cat][Math.min(2, SIZES[p.cat].length - 1)], qty: 1, price: p.price },
      { id: q.id, name: q.name, colour: q.colour, size: SIZES[q.cat][0], qty: 1, price: q.price },
    ];
    lines.forEach((l) => CS.setStock(l.id, l.size, CS.stockOf(l.id, l.size) - l.qty));
    const total = lines.some((l) => l.price == null) ? null : lines.reduce((n, l) => n + l.price * l.qty, 0);
    return {
      ref: CS.newRef('A'), sample: true,
      date: new Date(Date.now() - i * 3600e3).toISOString(),
      status, mode, pay, paid: !pay.startsWith('counter'),
      customer: { name: `Sample customer ${i + 1}`, phone: '000 000 0000', email: `sample${i + 1}@example.com` },
      branch: mode === 'pickup' ? CS.BRANCHES[i % 3].name : null,
      address: mode === 'delivery' ? '[Sample street], [Suburb], 0000' : null,
      lines, total,
    };
  };
  const samples = [mk(0, 'pickup', 'counter-cash', 'New'), mk(1, 'delivery', 'card', 'Being packed'), mk(2, 'pickup', 'online', 'Ready to collect')];
  CS.saveOrders([...samples, ...CS.orders()]);
  renderAll();
  toast('Added 3 sample orders');
});
$('#reset-demo').addEventListener('click', () => {
  if (!confirm('Clear all demo orders, applications, stock and price changes in this browser?')) return;
  ['cs_orders', 'cs_apps', 'cs_stock', 'cs_catalog', 'cs_cart'].forEach((k) => store.remove(k));
  renderAll();
  toast('Demo data reset');
});

/* ---------- Render + live sync with the shop tab ---------- */
function renderAll() { renderOverview(); renderOrders(); renderStock(); renderApps(); }
window.addEventListener('storage', (e) => {
  if (e.key === 'cs_staff') { showApp(); return; }
  if (e.key && e.key.startsWith('cs_') && !$('#app-view').hidden) {
    const active = document.activeElement;
    if (active && active.matches('input, select') && active.closest('#admin-main')) return; // don't disrupt typing
    renderAll();
  }
});

showApp();
const start = location.hash.replace('#', '');
if (['overview', 'orders', 'stock', 'models'].includes(start)) showView(start);
