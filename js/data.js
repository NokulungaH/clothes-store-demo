/* ==========================================================
   SHARED DATA for the shop (main.js) and the admin page (admin.js).
   Demo only: everything is kept in this browser's localStorage.
   A live store would keep this in a database behind a real login.
   ========================================================== */
const CS = (() => {
  /* Placeholder range. `price: null` shows "Price TBC" until a price is set
     (here, or from the admin page). */
  const BASE_PRODUCTS = [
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
  const DEFAULT_STOCK = 10;   // sample starting stock per size for the demo
  const LOW_STOCK = 3;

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
  const PAY_LABEL = {
    online: 'Paid online', card: 'Paid by card', eft: 'Paid by instant EFT', qr: 'Paid by QR',
    'counter-card': 'Pay at counter: card', 'counter-cash': 'Pay at counter: cash',
  };

  const STATUSES = {
    pickup: ['New', 'Being packed', 'Ready to collect', 'Collected', 'Cancelled'],
    delivery: ['New', 'Being packed', 'Shipped', 'Delivered', 'Cancelled'],
  };
  const APP_STATUSES = ['New', 'Shortlisted', 'Booked for shoot', 'Not this time'];

  /* ---------- Helpers ---------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
    remove(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const money = (n) => 'R' + Number(n).toLocaleString('en-ZA', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const priceText = (p) => (p == null ? 'Price TBC' : money(p));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  /* ---------- Catalogue (base + admin edits) ---------- */
  function products({ includeHidden = false } = {}) {
    const edits = store.get('cs_catalog', {});
    return BASE_PRODUCTS
      .map((p) => ({ ...p, ...(edits[p.id] || {}) }))
      .filter((p) => includeHidden || !p.hidden);
  }
  function product(id) { return products({ includeHidden: true }).find((p) => p.id === id); }
  function editProduct(id, patch) {
    const edits = store.get('cs_catalog', {});
    edits[id] = { ...(edits[id] || {}), ...patch };
    store.set('cs_catalog', edits);
  }

  /* ---------- Stock ---------- */
  function stockAll() { return store.get('cs_stock', {}); }
  function stockOf(id, size) {
    const s = stockAll();
    return s[id] && s[id][size] != null ? s[id][size] : DEFAULT_STOCK;
  }
  function setStock(id, size, n) {
    const s = stockAll();
    s[id] = s[id] || {};
    s[id][size] = Math.max(0, Math.floor(Number(n) || 0));
    store.set('cs_stock', s);
  }
  function totalStock(p) { return SIZES[p.cat].reduce((n, sz) => n + stockOf(p.id, sz), 0); }

  /* ---------- Orders & applications ---------- */
  // Orders saved by the first version of the demo had no customer or item details:
  // fill in safe defaults so they still show instead of breaking the page.
  function normaliseOrder(o) {
    if (!o || typeof o !== 'object' || !o.ref) return null;
    const mode = o.mode === 'delivery' ? 'delivery' : 'pickup';
    const lines = Array.isArray(o.lines) ? o.lines : [];
    return {
      ...o,
      mode,
      status: STATUSES[mode].includes(o.status) ? o.status : 'New',
      pay: o.pay || (mode === 'pickup' ? 'counter-card' : 'card'),
      paid: !!o.paid,
      date: o.date || new Date().toISOString(),
      customer: {
        name: (o.customer && o.customer.name) || 'Customer (older demo order)',
        phone: (o.customer && o.customer.phone) || '',
        email: (o.customer && o.customer.email) || o.email || '',
      },
      lines,
      legacy: !!o.legacy || !Array.isArray(o.lines),
      legacyItems: o.legacyItems ?? (Array.isArray(o.lines) ? null : (Number(o.items) || null)),
      total: o.total ?? null,
    };
  }
  const orders = () => {
    const raw = store.get('cs_orders', []);
    return (Array.isArray(raw) ? raw : []).map(normaliseOrder).filter(Boolean);
  };
  const saveOrders = (o) => store.set('cs_orders', o);
  const apps = () => store.get('cs_apps', []);
  const saveApps = (a) => store.set('cs_apps', a);
  function newRef(prefix) {
    const used = new Set([...orders().map((o) => o.ref), ...apps().map((a) => a.ref)]);
    let ref;
    do { ref = prefix + Math.floor(1000 + Math.random() * 9000); } while (used.has(ref));
    return ref;
  }

  /* ---------- Product drawings (stand-ins for photos) ---------- */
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

  /* ---------- Staff session (demo: any login, shared by shop and admin) ---------- */
  const staff = () => store.get('cs_staff', null);
  const staffSignIn = (email) => store.set('cs_staff', email);
  const staffSignOut = () => store.remove('cs_staff');

  return {
    staff, staffSignIn, staffSignOut,
    SIZES, CAT_LABEL, BRANCHES, HOURS, PAY, PAY_LABEL, STATUSES, APP_STATUSES, LOW_STOCK,
    store, money, priceText, esc, emailOk, art,
    products, product, editProduct,
    stockOf, setStock, totalStock,
    orders, saveOrders, apps, saveApps, newRef,
  };
})();
