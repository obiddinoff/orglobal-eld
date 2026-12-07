/* =========================================================
   OR Global ELD — storefront logic
   Edit CONFIG below to change contact details.
   (The real price is enforced on the server in api/checkout.js.)
   ========================================================= */
const CONFIG = {
  email: 'ogabekruzimurodovoh@gmail.com',
  phone: '+15135057103',
  phoneDisplay: '(513) 505-7103',
  unitPrice: 150,
  maxOnline: 19,
};

const MODELS = {
  pt30: { name: 'PT30', full: 'PT30 ELD device' },
};

// Real product photos per cable. tone: 'light' = white background, 'dark' = shot on a dark mat.
const PHOTOS = {
  device: { src: 'assets/pt30-device.webp', label: 'PT30 device', alt: 'PT30 ELD device, front view', tone: 'light' },
  j1939: [
    { src: 'assets/pt30-j1939-kit.webp', label: 'PT30 + J1939', alt: 'PT30 ELD device with green 9-pin J1939 cable', tone: 'light' },
    { src: 'assets/pt30-j1939-lifestyle.webp', label: 'Close-up', alt: 'PT30 with 9-pin J1939 cable, close-up', tone: 'dark' },
  ],
  obd2: [
    { src: 'assets/pt30-obd2-kit.webp', label: 'PT30 + OBD2', alt: 'PT30 ELD device with 16-pin OBD2 cable', tone: 'light' },
    { src: 'assets/obd2-cable.webp', label: 'OBD2 cable', alt: '16-pin OBD2 cable for PT30', tone: 'light' },
  ],
  j1708: [
    { src: 'assets/pt30-j1708-kit.webp', label: 'PT30 + J1708', alt: 'PT30 ELD device with grey 6-pin J1708 cable', tone: 'dark' },
  ],
  rp1226: [
    { src: 'assets/pt30-rp1226-kit.webp', label: 'PT30 + RP1226', alt: 'PT30 ELD device with 14-pin RP1226 cable', tone: 'light' },
  ],
};

const CABLES = {
  j1939: {
    short: 'J1939 9-pin', full: '9-pin J1939 cable', title: '9-pin J1939', code: 'SAE J1939 · 9-PIN',
    tag: 'Most common', sub: 'Freightliner, Kenworth, Peterbilt, International, Western Star',
    fits: ['Freightliner, Kenworth, Peterbilt', 'International, Western Star', 'Most heavy-duty trucks 2006+', 'Round port, black or green'],
  },
  obd2: {
    short: 'OBD2 16-pin', full: '16-pin OBD2 cable', title: '16-pin OBD2', code: 'OBD-II · 16-PIN',
    tag: '', sub: 'Volvo & Mack 2014+, light & medium-duty trucks',
    fits: ['Volvo & Mack 2014+', 'Light & medium-duty trucks', 'Box trucks, vans, pickups', 'Trapezoid-shaped port'],
  },
  rp1226: {
    short: 'RP1226 14-pin', full: '14-pin RP1226 cable', title: '14-pin RP1226', code: 'TMC RP1226 · 14-PIN',
    tag: 'Newer trucks', sub: 'Volvo 2025+ and other trucks with an RP1226 port',
    fits: ['Volvo 2025+', 'Newer trucks with an RP1226 port', 'Rectangular port, often behind the dash'],
  },
  j1708: {
    short: 'J1708 6-pin', full: '6-pin J1708 cable', title: '6-pin J1708', code: 'SAE J1708 · 6-PIN',
    tag: 'Older trucks', sub: 'Older heavy-duty trucks, roughly pre-2000',
    fits: ['Older heavy-duty trucks', 'Roughly pre-2000 models', 'Smaller round port, 6 pins'],
  },
};

/* ---------- SVG builders ---------- */
// Connector face drawn in a 60×60 box: shell outline + real pin layout for each cable type.
function pinParts(type) {
  const holes = [];
  let shell;
  let r = 2.4;
  if (type === 'j1939' || type === 'j1708') {
    // Deutsch round connectors: J1939 = 9 pins (8 around + centre), J1708 = 6 pins (5 around + centre)
    shell = `<circle cx="30" cy="30" r="27"/><rect x="26" y="0" width="8" height="6" rx="1"/>`;
    const n = type === 'j1939' ? 8 : 5;
    const ring = type === 'j1939' ? 15 : 13;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      holes.push([30 + ring * Math.cos(ang), 30 + ring * Math.sin(ang)]);
    }
    holes.push([30, 30]);
    r = type === 'j1939' ? 2.6 : 3;
  } else if (type === 'obd2') {
    // 16 pins: 2 rows of 8 in a trapezoid
    shell = `<path d="M3 16 H57 L51 46 H9 Z"/>`;
    for (let i = 0; i < 8; i++) { holes.push([10.5 + i * 5.6, 25]); holes.push([13 + i * 4.9, 37]); }
    r = 1.7;
  } else {
    // RP1226: 14 pins, 2 rows of 7
    shell = `<rect x="4" y="16" width="52" height="28" rx="5"/><rect x="24" y="11" width="12" height="6" rx="1"/>`;
    for (let i = 0; i < 7; i++) { holes.push([11 + i * 6.3, 25]); holes.push([11 + i * 6.3, 35]); }
    r = 1.8;
  }
  return { shell, holes, r };
}

function pinSVG(type) {
  const { shell, holes, r } = pinParts(type);
  const dots = holes.map(([x, y]) => `<circle class="hole" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('');
  return `<svg class="pin" viewBox="0 0 60 60" aria-hidden="true"><g class="shell">${shell}</g>${dots}</svg>`;
}

function connectorShape(type) {
  // Cable-end connector, face-on, centred near (318, 248); same pin layout as the cable icons.
  const { shell, holes, r } = pinParts(type);
  const dots = holes.map(([x, y]) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + 0.9}" fill="#0a0b0c"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#ffb400"/>`).join('');
  return `<g transform="translate(281 211) scale(1.25)">
      <g fill="#1d2226" stroke="#4a545a" stroke-width="1.2">${shell}</g>
      ${dots}
    </g>`;
}

function deviceSVG(model, cable) {
  const label = MODELS[model].name;
  // QR-ish pattern (deterministic)
  let qr = '';
  let seed = 7;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    seed = (seed * 9301 + 49297) % 233280;
    const corner = (x < 2 && y < 2) || (x > 4 && y < 2) || (x < 2 && y > 4);
    if (corner || seed / 233280 > 0.5) qr += `<rect x="${236 + x * 6}" y="${92 + y * 6}" width="5.4" height="5.4"/>`;
  }
  return `
  <svg viewBox="0 0 400 300" role="img" aria-label="${label} ELD device with ${CABLES[cable].full}">
    <defs>
      <linearGradient id="body-${model}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2d3337"/><stop offset="1" stop-color="#15181b"/>
      </linearGradient>
      <filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-opacity=".55"/></filter>
    </defs>
    <!-- cable -->
    <path d="M200 196 C200 250, 250 266, 290 250" fill="none" stroke="#0a0b0c" stroke-width="12" stroke-linecap="round"/>
    <path d="M200 196 C200 250, 250 266, 290 250" fill="none" stroke="#24292d" stroke-width="8" stroke-linecap="round"/>
    <g filter="url(#sh)">${connectorShape(cable)}</g>
    <!-- device -->
    <g filter="url(#sh)">
      <rect x="78" y="58" width="22" height="34" rx="6" fill="#1a1e21"/><circle cx="89" cy="75" r="5" fill="#0c0e10"/>
      <rect x="300" y="58" width="22" height="34" rx="6" fill="#1a1e21"/><circle cx="311" cy="75" r="5" fill="#0c0e10"/>
      <rect x="78" y="140" width="22" height="34" rx="6" fill="#1a1e21"/><circle cx="89" cy="157" r="5" fill="#0c0e10"/>
      <rect x="300" y="140" width="22" height="34" rx="6" fill="#1a1e21"/><circle cx="311" cy="157" r="5" fill="#0c0e10"/>
      <rect x="94" y="44" width="212" height="148" rx="20" fill="url(#body-${model})" stroke="#3a4247"/>
      <rect x="102" y="52" width="196" height="132" rx="14" fill="none" stroke="#000" stroke-opacity=".35"/>
      <!-- label -->
      <rect x="128" y="80" width="164" height="72" rx="6" fill="#f4f2ed"/>
      <text x="140" y="112" font-family="Archivo, sans-serif" font-weight="900" font-size="22" fill="#121516">${label}</text>
      <text x="140" y="130" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#6c7276" letter-spacing="1">ELD · BLE</text>
      <rect x="140" y="136" width="44" height="4" rx="2" fill="#ffb400"/>
      <g fill="#121516">${qr}</g>
      <!-- led -->
      <circle cx="116" cy="66" r="4" fill="#3ddc84"/><circle cx="116" cy="66" r="9" fill="#3ddc84" opacity=".18"/>
      <!-- port -->
      <rect x="176" y="184" width="48" height="14" rx="3" fill="#0c0e10" stroke="#3a4247"/>
      <path d="M182 191 H218" stroke="#5b6368" stroke-width="2" stroke-dasharray="2 3"/>
    </g>
  </svg>`;
}

/* ---------- State ---------- */
const state = { model: 'pt30', cable: 'j1939', qty: 1, cart: [] };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function orderItems() {
  return state.cart.length ? state.cart : [{ model: state.model, cable: state.cable, qty: state.qty }];
}
const totalQty = (items) => items.reduce((n, i) => n + i.qty, 0);

/* ---------- Render ---------- */
function renderCableChoices() {
  $('#cableChoices').innerHTML = Object.entries(CABLES).map(([id, c]) => `
    <label class="choice choice--cable">
      <input type="radio" name="cable" value="${id}" ${id === state.cable ? 'checked' : ''}/>
      <span class="choice__body">
        ${c.tag ? `<span class="choice__tag">${c.tag.toUpperCase()}</span>` : ''}
        <span class="choice__title">${c.title}</span>
        <span class="choice__sub">${c.sub}</span>
        ${pinSVG(id)}
      </span>
    </label>`).join('');
}

function renderCableGuide() {
  $('#cableGuide').innerHTML = Object.entries(CABLES).map(([id, c]) => `
    <article class="cg">
      ${pinSVG(id)}
      <span class="cg__code">${c.code}</span>
      <h3>${c.title}</h3>
      <ul>${c.fits.map((f) => `<li>${f}</li>`).join('')}</ul>
      <button class="cg__pick" type="button" data-pick="${id}">Choose this cable →</button>
    </article>`).join('');
}

function renderDevice() {
  const svg = deviceSVG(state.model, state.cable);
  $$('[data-device]').forEach((el) => (el.innerHTML = svg));
  $('#heroModel').textContent = MODELS[state.model].name;
  $('#pvModel').textContent = MODELS[state.model].name;
  $('#pvCable').textContent = CABLES[state.cable].short;
  $('#boxDevice').textContent = MODELS[state.model].full;
  $('#boxCable').textContent = CABLES[state.cable].full;
}

function renderSummary() {
  const items = orderItems();
  const qty = totalQty(items);
  const total = qty * CONFIG.unitPrice;
  const draft = state.cart.length === 0;

  $('#sumLines').innerHTML = items.map((i, idx) => `
    <li class="line ${draft ? 'line--draft' : ''}">
      <div class="line__name">
        <b>${i.qty}× ${MODELS[i.model].name} ELD</b>
        <span>+ ${CABLES[i.cable].full}</span>
      </div>
      <span class="line__price">${money(i.qty * CONFIG.unitPrice)}</span>
      ${draft ? '<span></span>' : `<button type="button" class="line__rm" data-rm="${idx}" aria-label="Remove line">×</button>`}
    </li>`).join('');

  $('#sumCount').textContent = `${qty} device${qty === 1 ? '' : 's'}`;
  $('#sumTotal').textContent = money(total);
  $('#checkoutLabel').textContent = `Secure checkout · ${money(total)}`;
  $('#bbTotal').textContent = money(total).replace('.00', '');
  $('#addLine').textContent = state.cart.length ? '+ Add another to order' : '+ Add to order';

  const nav = $('#navCount');
  nav.hidden = state.cart.length === 0;
  nav.textContent = qty;
}

function render() {
  if (state.cable !== galleryCable) { galleryCable = state.cable; buildGallery(); }
  renderDevice();
  renderSummary();
  hideError();
}

/* ---------- Errors ---------- */
function showError(msg) { const e = $('#checkoutError'); e.textContent = msg; e.hidden = false; }
function hideError() { $('#checkoutError').hidden = true; }

/* ---------- Events ---------- */
function bind() {
  $('#configForm').addEventListener('change', (e) => {
    if (e.target.name === 'cable') state.cable = e.target.value;
    render();
  });

  $('#thumbs').addEventListener('click', (e) => {
    const t = e.target.closest('[data-i]');
    if (t) showView(Number(t.dataset.i));
  });

  const qtyInput = $('#qty');
  const setQty = (n) => { state.qty = clamp(Number.isFinite(n) ? n : 1, 1, CONFIG.maxOnline); qtyInput.value = state.qty; render(); };
  $$('[data-qty]').forEach((b) => b.addEventListener('click', () => setQty(state.qty + Number(b.dataset.qty))));
  qtyInput.addEventListener('change', () => setQty(parseInt(qtyInput.value, 10)));

  $('#addLine').addEventListener('click', () => {
    const current = totalQty(state.cart);
    if (current + state.qty > CONFIG.maxOnline) {
      return showError(`Online orders are limited to ${CONFIG.maxOnline} devices. For 20+, request fleet pricing below.`);
    }
    const hit = state.cart.find((i) => i.model === state.model && i.cable === state.cable);
    if (hit) hit.qty += state.qty;
    else state.cart.push({ model: state.model, cable: state.cable, qty: state.qty });
    state.qty = 1; qtyInput.value = 1;
    render();
    flash($('.summary'));
  });

  $('#sumLines').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    state.cart.splice(Number(b.dataset.rm), 1);
    render();
  });

  $('#cableGuide').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    state.cable = b.dataset.pick;
    $(`input[name="cable"][value="${state.cable}"]`).checked = true;
    render();
    $('#order').scrollIntoView({ behavior: 'smooth' });
  });

  $('#configForm').addEventListener('submit', checkout);
  $('#fleetForm').addEventListener('submit', fleetQuote);
}

/* ---------- Product gallery ---------- */
let galleryCable = null;
let galleryItems = [];

function buildGallery() {
  const cablePhotos = PHOTOS[state.cable] || [];
  galleryItems = [
    ...cablePhotos.map((p) => ({ ...p, type: 'photo' })),
    { type: 'setup', label: 'Your setup' },
    { ...PHOTOS.device, type: 'photo' },
  ];
  const thumbs = $('#thumbs');
  thumbs.style.setProperty('--n', galleryItems.length);
  thumbs.innerHTML = galleryItems.map((it, i) => `
    <button type="button" class="thumb" data-i="${i}" role="tab" aria-selected="false" aria-label="${it.label}">
      ${it.type === 'setup'
        ? '<span class="thumb__img thumb__img--dark"><span class="device-svg" data-device></span></span>'
        : `<span class="thumb__img ${it.tone === 'dark' ? 'thumb__img--photo-dark' : ''}"><img src="${it.src}" alt="" loading="lazy" /></span>`}
      <span class="thumb__label">${it.label}</span>
    </button>`).join('');
  // Lead with a real photo of the chosen cable; fall back to the drawing when there is none.
  showView(0);
}

function showView(i) {
  const it = galleryItems[i];
  if (!it) return;
  const stage = $('#stage');
  stage.dataset.view = it.type;
  if (it.type === 'photo') {
    const img = $('#stageImg');
    const box = $('#stagePhoto');
    const swap = () => {
      img.src = it.src;
      img.alt = it.alt;
      box.classList.toggle('is-dark', it.tone === 'dark');
      box.style.setProperty('--bg', `url("${it.src}")`);
      img.classList.remove('is-swapping');
    };
    if (img.getAttribute('src') === it.src) swap();
    else { img.classList.add('is-swapping'); setTimeout(swap, 120); }
    $('#stageCaption').textContent = it.label;
  }
  $$('.thumb').forEach((t) => {
    const on = Number(t.dataset.i) === i;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', on);
  });
}

function flash(el) {
  el.animate([{ boxShadow: '0 0 0 0 rgba(255,180,0,.8)' }, { boxShadow: '0 0 0 14px rgba(255,180,0,0)' }], { duration: 600 });
}

/* ---------- Checkout (Stripe) ---------- */
async function checkout(e) {
  e.preventDefault();
  hideError();
  const items = orderItems();
  if (totalQty(items) > CONFIG.maxOnline) {
    return showError(`Online orders are limited to ${CONFIG.maxOnline} devices. For 20+, request fleet pricing below.`);
  }
  const btn = $('#checkoutBtn');
  const label = $('#checkoutLabel');
  const original = label.textContent;
  btn.disabled = true;
  label.textContent = 'Opening secure checkout…';
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      window.location.href = data.url;
      return;
    }
    if (res.status === 404 || res.status === 501 || data.code === 'not_configured') {
      throw new Error(`Online payment is opening soon. To order now, call ${CONFIG.phoneDisplay} or email ${CONFIG.email} with your cable type and quantity.`);
    }
    throw new Error(data.error || 'Something went wrong. Please try again.');
  } catch (err) {
    showError(err.message || 'Network error. Please try again.');
  } finally {
    btn.disabled = false;
    label.textContent = original;
  }
}

/* ---------- Fleet quote (opens email) ---------- */
function fleetQuote(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = `Fleet quote request: ${f.get('qty')} ELD devices`;
  const body = [
    `Name: ${f.get('name')}`,
    `Company: ${f.get('company') || '-'}`,
    `Email: ${f.get('email')}`,
    `Devices needed: ${f.get('qty')}`,
    `Device & cable mix: ${f.get('note') || '-'}`,
  ].join('\n');
  window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* ---------- Decorative + misc ---------- */
function hosTicks() {
  const g = $('.hos__ticks');
  let out = '';
  for (let h = 0; h <= 24; h++) {
    const x = h * 40;
    out += `<line x1="${x}" y1="0" x2="${x}" y2="${h % 6 === 0 ? 120 : 0}"/>`;
    for (const y of [15, 45, 75, 105]) out += `<line x1="${x}" y1="${y - 4}" x2="${x}" y2="${y + 4}"/>`;
  }
  g.innerHTML = out;
}

function buyBar() {
  const bar = $('#buybar');
  const hero = $('.hero');
  const order = $('#order');
  let heroVisible = true, orderVisible = false;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.target === hero) heroVisible = en.isIntersecting;
      if (en.target === order) orderVisible = en.isIntersecting;
    });
    bar.classList.toggle('is-on', !heroVisible && !orderVisible);
  }, { threshold: 0.05 });
  io.observe(hero); io.observe(order);
}

function contacts() {
  $$('[data-contact="email"]').forEach((a) => { a.href = `mailto:${CONFIG.email}`; a.textContent = CONFIG.email; });
  $$('[data-contact="phone"]').forEach((a) => { a.href = `tel:${CONFIG.phone}`; a.textContent = CONFIG.phoneDisplay; });
  $('#year').textContent = new Date().getFullYear();
}

/* ---------- VIN cable check ---------- */
const VIN_RE = /^[A-HJ-NPR-Z0-9]{17}$/; // VINs never use I, O or Q

function recommendCable(d) {
  const make = (d.Make || '').toUpperCase();
  const year = parseInt(d.ModelYear, 10);
  const cls = parseInt(((d.GVWR || '').match(/Class (\d)/) || [])[1], 10);
  if (!make || !year) return null;

  const isVolvo = make.includes('VOLVO');
  const isMack = make === 'MACK' || make.startsWith('MACK ');
  const heavyMakes = ['FREIGHTLINER', 'KENWORTH', 'PETERBILT', 'INTERNATIONAL', 'NAVISTAR', 'WESTERN STAR', 'STERLING', 'AUTOCAR'];
  const lightMakes = ['FORD', 'CHEVROLET', 'GMC', 'RAM', 'DODGE', 'ISUZU', 'NISSAN', 'TOYOTA', 'MERCEDES-BENZ', 'MITSUBISHI FUSO', 'HINO'];

  if (isVolvo || isMack) {
    if (isVolvo && year >= 2025) return { cable: 'rp1226', note: 'Volvo trucks from 2025 on use the 14-pin RP1226 port.' };
    if (year >= 2014) return { cable: 'obd2', note: `${isVolvo ? 'Volvo' : 'Mack'} trucks from 2014 on use the 16-pin OBD2 port.` };
    if (year >= 2000) return { cable: 'j1939', note: 'Volvo and Mack trucks from before 2014 usually use the 9-pin J1939 port.' };
    return { cable: 'j1708', note: 'Trucks from before 2000 usually have the 6-pin J1708 port.' };
  }
  if (heavyMakes.some((m) => make.includes(m)) || cls >= 7) {
    if (year < 2000) return { cable: 'j1708', note: 'Trucks from before 2000 usually have the 6-pin J1708 port.' };
    if (year < 2007) return { cable: 'j1939', note: 'Most trucks from 2000–2006 use the 9-pin J1939 port, but some have the 6-pin J1708 instead, so take a quick look to confirm.' };
    return { cable: 'j1939', note: 'Heavy-duty trucks from this make and year use the 9-pin J1939 port.' };
  }
  if ((cls && cls <= 6) || lightMakes.includes(make)) {
    if (year >= 1996) return { cable: 'obd2', note: 'Light and medium-duty trucks use the 16-pin OBD2 port.' };
  }
  return null;
}

function vinBind() {
  const dlg = $('#vinDialog');
  const input = $('#vinInput');
  const out = $('#vinResult');
  const count = $('#vinCount');

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-vin-open]')) {
      e.preventDefault();
      dlg.showModal();
      setTimeout(() => input.focus(), 50);
    }
    if (e.target.closest('[data-vin-close]')) dlg.close();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click backdrop

  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
    count.textContent = `${input.value.length} / 17`;
    count.classList.toggle('is-ok', input.value.length === 17);
  });

  $('#vinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const vin = input.value.trim();
    if (!VIN_RE.test(vin)) {
      out.innerHTML = `<p class="vin__msg vin__msg--err">Please enter all 17 characters. VINs never contain the letters I, O or Q.</p>`;
      return;
    }
    const btn = $('#vinBtn');
    btn.disabled = true; btn.textContent = 'Checking…';
    out.innerHTML = `<p class="vin__msg">Looking up your truck…</p>`;
    try {
      const res = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`);
      const data = await res.json();
      const d = (data.Results && data.Results[0]) || {};
      if (!d.Make) throw new Error('not-found');
      const truck = [d.ModelYear, d.Make, d.Model].filter(Boolean).map(esc).join(' ');
      const cls = (d.GVWR || '').match(/Class \d\w?/);
      const rec = recommendCable(d);
      if (!rec) {
        out.innerHTML = `
          <div class="vin__truck"><small>YOUR TRUCK</small><b>${truck}</b>${cls ? `<span>${cls[0]}</span>` : ''}</div>
          <p class="vin__msg">We couldn't match a cable for this truck automatically. Call <a href="tel:${CONFIG.phone}">${CONFIG.phoneDisplay}</a> and we'll check it for you.</p>`;
        return;
      }
      const c = CABLES[rec.cable];
      out.innerHTML = `
        <div class="vin__truck"><small>YOUR TRUCK</small><b>${truck}</b>${cls ? `<span>${cls[0]}</span>` : ''}</div>
        <div class="vin__match">
          ${pinSVG(rec.cable)}
          <div>
            <small>RECOMMENDED CABLE</small>
            <b>${c.title}</b>
            <p>${rec.note}</p>
          </div>
        </div>
        <button type="button" class="btn btn--amber btn--block" data-use-cable="${rec.cable}">Use ${c.title} cable</button>`;
    } catch (err) {
      out.innerHTML = `<p class="vin__msg vin__msg--err">We couldn't decode that VIN. Double-check it, or call <a href="tel:${CONFIG.phone}">${CONFIG.phoneDisplay}</a>.</p>`;
    } finally {
      btn.disabled = false; btn.textContent = 'Check';
    }
  });

  out.addEventListener('click', (e) => {
    const b = e.target.closest('[data-use-cable]');
    if (!b) return;
    state.cable = b.dataset.useCable;
    $(`input[name="cable"][value="${state.cable}"]`).checked = true;
    render();
    dlg.close();
    $('#order').scrollIntoView({ behavior: 'smooth' });
  });
}

function esc(t) { return String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

renderCableChoices();
renderCableGuide();
window.addEventListener('load', () => {
  Object.values(PHOTOS).flat().forEach((p) => { const i = new Image(); i.src = p.src; });
});
hosTicks();
contacts();
bind();
vinBind();
render();
buyBar();
