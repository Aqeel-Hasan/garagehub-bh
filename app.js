// GarageHub BH – MVP prototype. Runs fully in the browser; data is saved in localStorage only.
const app = document.getElementById('app');
const store = {
  load() { try { return JSON.parse(localStorage.getItem('ghbh')) || { requests: [], bookings: [], car: {} }; } catch { return { requests: [], bookings: [], car: {} }; } },
  save(s) { try { localStorage.setItem('ghbh', JSON.stringify(s)); } catch { /* private mode: keep working without saving */ } },
};
let state = store.load();
let compare = new Set();
let filtersOpen = false; // phones only: filters start closed so the garages are visible
// Prices changed by a garage in the dashboard (demo) are kept in the browser and used everywhere on the site
const BASE_PRICES = Object.fromEntries(GARAGES.map((g) => [g.id, g.prices]));
function applyPrices() { GARAGES.forEach((g) => { g.prices = { ...BASE_PRICES[g.id], ...((state.prices || {})[g.id] || {}) }; }); }
applyPrices();
const REPAIR_STEPS = ['Confirmed', 'Car received', 'Being repaired', 'Ready to collect'];
const stepOf = (b) => Math.min(Math.max(Number(b.step) || 0, 0), REPAIR_STEPS.length - 1);
const isNew = (gid, id) => !((state.seen || {})[gid] || []).includes(id);
const newTag = (gid, id) => (isNew(gid, id) ? ' <span class="tag feat">New</span>' : '');

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svc = (id) => SERVICES.find((s) => s.id === id) || SERVICES[0];
const gar = (id) => GARAGES.find((g) => g.id === id);
const sid = (id) => (SERVICES.some((s) => s.id === id) ? id : 'oil'); // invalid service in a link falls back safely
const bhd = (n) => `${Number(n).toFixed(3)} BHD`;
const stars = (r) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
const timeText = (t) => (t < 1 ? `${Math.round(t * 60)} min` : t === 1 ? "1 hr" : t < 8 ? `${t} hrs` : t === 8 ? '1 day' : `${Math.round(t / 4) / 2} days`);
const waitText = (d) => (d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`);
// Closed days, read from the opening hours text (0 = Sunday ... 5 = Friday, 6 = Saturday)
const closedDays = (g) => (g.open.startsWith('Daily') ? [] : g.open.startsWith('Sun–Thu') ? [5, 6] : [5]);
const isClosed = (g, date) => closedDays(g).includes(new Date(date + 'T00:00Z').getUTCDay());
const SLOTS = ['08:00', '09:30', '11:00', '13:00', '15:00', '17:00'];
// Bahrain time is UTC+3. Times that have already passed today are not offered.
const freeSlots = (date) => { const now = new Date(Date.now() + 108e5).toISOString(); return SLOTS.filter((s) => date > now.slice(0, 10) || s > now.slice(11, 16)); };
const typeOf = (x) => (x.type ? ` · ${esc(x.type)}` : ''); // car type, if the driver chose one
const ref = (p) => `${p}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
const opts = (list, sel, ph) => (ph ? `<option value="">${ph}</option>` : '') + list.map((v) => {
  const [val, lab] = Array.isArray(v) ? v : [v, v];
  return `<option value="${esc(val)}" ${val === sel ? 'selected' : ''}>${esc(lab)}</option>`;
}).join('');
const svcOpts = (sel) => opts(SERVICES.map((s) => [s.id, `${s.icon} ${s.name}`]), sel);

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}
function parseHash() {
  const [path, qs] = location.hash.replace(/^#/, '').split('?');
  return { parts: (path || '/').split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
function go(path) { location.hash = path; }

// ---------------- HOME ----------------
function home() {
  const c = state.car;
  return `
  <section class="hero">
    <div>
      <h1>Find a trusted garage in Bahrain – compare before you pay</h1>
      <p>Compare garages by estimated price, customer rating and repair time. Request quotes from several garages at once and book online.</p>
      <ul><li>Verified customer reviews</li><li>Prices shown before you choose</li><li>Free for car owners</li></ul>
    </div>
    <form class="search-card" id="searchForm">
      <h3>What does your car need?</h3>
      <div class="row">
        <div><label>Car make</label><select name="make" required>${opts(MAKES, c.make, 'Select make')}</select></div>
        <div><label>Year</label><input name="year" type="number" min="1990" max="2027" placeholder="e.g. 2019" value="${esc(c.year)}"></div>
      </div>
      <label>Car type (optional)</label><select name="type">${opts(CAR_TYPES, c.type, 'Any type')}</select>
      <label>Service</label><select name="service">${svcOpts(state.service || 'oil')}</select>
      <label>Your area</label><select name="area">${opts(AREAS, c.area, 'Any area')}</select>
      <button class="btn accent block">Compare garages</button>
    </form>
  </section>
  <section class="section">
    <h2>How it works</h2>
    <div class="steps">
      <div class="step"><div class="num">1</div><b>Tell us your car</b><p class="muted">Choose your car and the service you need.</p></div>
      <div class="step"><div class="num">2</div><b>Compare garages</b><p class="muted">See prices, ratings and repair times side by side.</p></div>
      <div class="step"><div class="num">3</div><b>Get quotes</b><p class="muted">Ask several garages for a quote with one request.</p></div>
      <div class="step"><div class="num">4</div><b>Book online</b><p class="muted">Pick a time and get an instant confirmation.</p></div>
    </div>
  </section>
  <section class="section">
    <h2>Popular services</h2>
    <div class="services">${SERVICES.map((s) => `<div class="service-chip" data-svc="${s.id}"><div class="ic">${s.icon}</div>${esc(s.name)}<div class="muted">from ${bhd(Math.min(...GARAGES.map((g) => g.prices[s.id][0])))}</div></div>`).join('')}</div>
  </section>`;
}
function bindHome() {
  document.getElementById('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    state.car = { ...state.car, make: f.make, year: f.year, type: f.type, area: f.area }; store.save(state);
    go(`/results?service=${f.service}&area=${encodeURIComponent(f.area)}`);
  });
  document.querySelectorAll('.service-chip').forEach((el) => el.addEventListener('click', () => go(`/results?service=${el.dataset.svc}`)));
}

// ---------------- RESULTS ----------------
function results(q) {
  const service = sid(q.service);
  const f = { area: q.area || '', max: q.max || '', rating: q.rating || '0', verified: q.verified === '1', spec: q.spec === '1', sort: q.sort || 'match' };
  const make = state.car.make;
  let list = GARAGES.map((g) => ({ g, price: g.prices[service][0], time: g.prices[service][1], spec: make && g.specialties.includes(make) }));
  // No demo garage in the chosen area: show the other areas with a clear message
  const noneInArea = f.area && !GARAGES.some((g) => g.area === f.area);
  if (f.area && !noneInArea) list = list.filter((x) => x.g.area === f.area);
  if (f.max) list = list.filter((x) => x.price <= Number(f.max));
  list = list.filter((x) => x.g.rating >= Number(f.rating));
  if (f.verified) list = list.filter((x) => x.g.verified);
  if (f.spec && make) list = list.filter((x) => x.spec);
  const sorters = {
    match: (a, b) => (b.g.featured - a.g.featured) || (b.spec - a.spec) || (b.g.rating - a.g.rating),
    price: (a, b) => a.price - b.price,
    rating: (a, b) => b.g.rating - a.g.rating,
    time: (a, b) => (a.g.waitDays + a.time / 8) - (b.g.waitDays + b.time / 8),
  };
  list.sort(sorters[f.sort]);
  const cheapest = list.length ? Math.min(...list.map((x) => x.price)) : 0;
  const s = svc(service);
  return `
  <div class="layout">
    <form class="filters${filtersOpen ? ' open' : ''}" id="filters">
      <h3><button type="button" id="filterToggle" aria-expanded="${filtersOpen}">Filters</button></h3>
      <label>Service</label><select name="service">${svcOpts(service)}</select>
      <label>Area</label><select name="area">${opts(AREAS, f.area, 'Any area')}</select>
      <label>Max price (BHD)</label><input name="max" type="number" min="0" value="${esc(f.max)}" placeholder="No limit">
      <label>Minimum rating</label><select name="rating">${opts([['0', 'Any'], ['4', '4.0+'], ['4.5', '4.5+']], f.rating)}</select>
      <label class="check"><input type="checkbox" name="verified" value="1" ${f.verified ? 'checked' : ''}> Verified garages only</label>
      <label class="check"><input type="checkbox" name="spec" value="1" ${f.spec ? 'checked' : ''} ${make ? '' : 'disabled'}> Specialist for ${esc(make || 'my car')}</label>
      <input type="hidden" name="sort" value="${f.sort}">
      <button class="btn block">Apply filters</button>
    </form>
    <div>
      <div class="toolbar">
        <div><h2 style="margin:0">${s.icon} ${esc(s.name)}</h2><span class="muted">${list.length} garage${list.length === 1 ? '' : 's'} found${make ? ` · for your ${esc(make)} ${esc(state.car.year || '')}${state.car.type ? ` (${esc(state.car.type)})` : ''}` : ''}</span></div>
        <select id="sort">${opts([['match', 'Sort: recommended (sponsored first)'], ['price', 'Sort: lowest price'], ['rating', 'Sort: highest rating'], ['time', 'Sort: fastest']], f.sort)}</select>
      </div>
      <p class="muted" style="font-size:.85rem;margin-top:0">Sponsored garages are paid placements and are always labelled. Ratings come only from customers. All garages here are demo data.</p>
      ${noneInArea ? `<div class="card" style="background:#fef3c7">No demo garages in ${esc(f.area)} yet. Showing garages in other areas.</div>` : ''}
      ${list.length ? list.map((x) => garageCard(x, service, cheapest)).join('') : '<div class="card empty">No garages match these filters. Try removing a filter.</div>'}
      ${list.length > 1 ? `<button class="btn accent" id="quoteAll">Request quotes from all ${list.length} garages</button>` : ''}
    </div>
  </div>
  <div class="compare-bar" id="cmpBar" style="display:none"><span id="cmpText"></span><span><button class="btn small ghost" id="cmpClear">Clear</button> <button class="btn small accent" id="cmpGo">Compare</button></span></div>`;
}
function garageCard({ g, price, time, spec }, service, cheapest) {
  return `
  <div class="card garage ${g.featured ? 'featured' : ''}">
    <div>
      <h3><a href="#/garage/${g.id}?service=${service}">${esc(g.name)}</a></h3>
      <div class="meta"><span><span class="stars">${stars(g.rating)}</span> ${g.rating} (${g.reviews} reviews)</span><span>📍 ${esc(g.area)}</span><span>⏱️ ${timeText(time)}</span><span>📅 Next slot: ${waitText(g.waitDays)}</span></div>
      <div class="tags">
        ${g.featured ? '<span class="tag feat" title="Paid placement – not based on ratings">Sponsored</span>' : ''}<span class="tag">Demo garage</span>
        ${g.verified ? '<span class="tag ok">✔ Verified</span>' : ''}
        ${spec ? `<span class="tag ok">${esc(state.car.make)} specialist</span>` : ''}
        ${price === cheapest ? '<span class="tag ok">Lowest price</span>' : ''}
        <span class="tag">Warranty ${esc(g.warranty)}</span>
      </div>
      <label class="check" style="margin-top:.6rem"><input type="checkbox" class="cmp" value="${g.id}" ${compare.has(g.id) ? 'checked' : ''}> Add to compare</label>
    </div>
    <div class="price-box">
      <div class="price">${bhd(price)}</div><small class="muted">estimated price</small>
      <div class="actions">
        <a class="btn small ghost" href="#/garage/${g.id}?service=${service}">Details</a>
        <a class="btn small ghost" href="#/quote?ids=${g.id}&service=${service}">Get quote</a>
        <a class="btn small accent" href="#/book/${g.id}?service=${service}">Book</a>
      </div>
    </div>
  </div>`;
}
function bindResults(q) {
  const form = document.getElementById('filters');
  document.getElementById('filterToggle').onclick = (e) => { filtersOpen = form.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', filtersOpen); };
  const apply = () => {
    const f = Object.fromEntries(new FormData(form));
    go('/results?' + new URLSearchParams(f).toString());
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  form.querySelectorAll('select, input[type=checkbox]').forEach((el) => el.addEventListener('change', apply));
  document.getElementById('sort').addEventListener('change', (e) => { form.sort.value = e.target.value; apply(); });
  const bar = document.getElementById('cmpBar');
  const refresh = () => {
    bar.style.display = compare.size ? 'flex' : 'none';
    document.getElementById('cmpText').textContent = `${compare.size} garage(s) selected to compare`;
    document.getElementById('cmpGo').disabled = compare.size < 2;
  };
  document.querySelectorAll('.cmp').forEach((cb) => cb.addEventListener('change', () => {
    if (cb.checked) { if (compare.size >= 3) { cb.checked = false; toast('You can compare up to 3 garages'); return; } compare.add(cb.value); } else compare.delete(cb.value);
    refresh();
  }));
  document.getElementById('cmpClear').onclick = () => { compare.clear(); document.querySelectorAll('.cmp').forEach((c) => (c.checked = false)); refresh(); };
  document.getElementById('cmpGo').onclick = () => go(`/compare?ids=${[...compare].join(',')}&service=${sid(q.service)}`);
  const all = document.getElementById('quoteAll');
  if (all) all.onclick = () => go(`/quote?ids=${[...document.querySelectorAll('.cmp')].map((c) => c.value).join(',')}&service=${sid(q.service)}`);
  refresh();
}

// ---------------- COMPARE ----------------
function comparePage(q) {
  const service = sid(q.service);
  const gs = (q.ids || '').split(',').map(gar).filter(Boolean);
  if (gs.length < 2) return '<div class="card empty">Select at least two garages to compare. <a href="#/results">Back to garages</a></div>';
  const minP = Math.min(...gs.map((g) => g.prices[service][0]));
  const maxR = Math.max(...gs.map((g) => g.rating));
  const minT = Math.min(...gs.map((g) => g.prices[service][1]));
  const minW = Math.min(...gs.map((g) => g.waitDays));
  const row = (label, fn) => `<tr><th>${label}</th>${gs.map((g) => `<td>${fn(g)}</td>`).join('')}</tr>`;
  return `
  <p><a href="#/results?service=${service}">← Back to results</a></p>
  <h2>Compare garages – ${esc(svc(service).name)}</h2>
  <div class="cmp-wrap"><table class="cmp">
    <tr><th></th>${gs.map((g) => `<th>${esc(g.name)}</th>`).join('')}</tr>
    ${row('Estimated price', (g) => `<span class="${g.prices[service][0] === minP ? 'best' : ''}">${bhd(g.prices[service][0])}</span>`)}
    ${row('Rating', (g) => `<span class="${g.rating === maxR ? 'best' : ''}">${g.rating} ★</span> <span class="muted">(${g.reviews})</span>`)}
    ${row('Repair time', (g) => `<span class="${g.prices[service][1] === minT ? 'best' : ''}">${timeText(g.prices[service][1])}</span>`)}
    ${row('Next available', (g) => `<span class="${g.waitDays === minW ? 'best' : ''}">${waitText(g.waitDays)}</span>`)}
    ${row('Customer review (demo)', (g) => { const [n, r, t] = g.reviewList[0]; return `<span class="stars">${stars(r)}</span><div>“${esc(t)}”</div><div class="muted">${esc(n)}</div><a href="#/garage/${g.id}?service=${service}">All reviews</a>`; })}
    ${row('Area', (g) => esc(g.area))}
    ${row('Specialises in', (g) => esc(g.specialties.join(', ')))}
    ${row('Warranty', (g) => esc(g.warranty))}
    ${row('Verified', (g) => (g.verified ? '✔ Yes' : 'Not yet'))}
    ${row('', (g) => `<a class="btn small accent" href="#/book/${g.id}?service=${service}">Book</a>`)}
  </table></div>
  <p><a class="btn" href="#/quote?ids=${gs.map((g) => g.id).join(',')}&service=${service}">Request quotes from these garages</a></p>
  <p class="muted">Green = best value in each row.</p>`;
}

// ---------------- GARAGE DETAILS ----------------
function garagePage(id, q) {
  const g = gar(id); if (!g) return '<div class="card empty">Garage not found.</div>';
  const service = sid(q.service);
  return `
  <p><a href="#/results?service=${service}">← Back to results</a></p>
  <div class="detail">
    <div>
      <div class="card">
        <h1>${esc(g.name)}</h1>
        <div class="meta"><span><span class="stars">${stars(g.rating)}</span> ${g.rating} (${g.reviews} reviews)</span><span>📍 ${esc(g.area)}</span><span>🕒 ${esc(g.open)}</span><span>Since ${g.since}</span></div>
        <div class="tags">${g.verified ? '<span class="tag ok">✔ Verified garage</span>' : ''}${g.specialties.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
        <p>${esc(g.about)}</p>
      </div>
      <div class="card">
        <h3>Estimated prices</h3>
        <table class="price-table"><tr><th>Service</th><th>Price</th><th>Time</th><th></th></tr>
        ${SERVICES.map((s) => `<tr ${s.id === service ? 'style="background:#fffbeb"' : ''}><td>${s.icon} ${esc(s.name)}</td><td><b>${bhd(g.prices[s.id][0])}</b></td><td>${timeText(g.prices[s.id][1])}</td><td><a class="btn small ghost" href="#/book/${g.id}?service=${s.id}">Book</a></td></tr>`).join('')}
        </table>
        <p class="muted">Final price is confirmed by the garage after inspection. Parts may vary by car model.</p>
      </div>
      <div class="card">
        <h3>Customer reviews</h3>
        <p class="muted">How reviews are verified: only customers with a confirmed GarageHub BH booking can leave a review. Paying for a sponsored listing does not change a garage's rating.</p>
        <p class="muted" style="font-size:.85rem;background:#fef3c7;padding:.5rem;border-radius:8px">The reviews and ratings in this prototype are examples written by the project team, not real customer reviews.</p>
        ${g.reviewList.map(([n, r, t]) => `<div class="review"><b>${esc(n)}</b> <span class="stars">${stars(r)}</span> <span class="tag feat">Demo review</span><div>${esc(t)}</div></div>`).join('')}
      </div>
    </div>
    <div class="card">
      <h3>${esc(svc(service).name)}</h3>
      <div class="price">${bhd(g.prices[service][0])}</div>
      <p class="muted">Estimated time: ${timeText(g.prices[service][1])} · Next slot: ${waitText(g.waitDays)} · Warranty: ${esc(g.warranty)}</p>
      <a class="btn accent block" href="#/book/${g.id}?service=${service}">Book this garage</a>
      <a class="btn ghost block" href="#/quote?ids=${g.id}&service=${service}">Request a quote</a>
    </div>
  </div>`;
}

// ---------------- QUOTE REQUEST ----------------
function quotePage(q) {
  const service = sid(q.service);
  const gs = (q.ids || '').split(',').map(gar).filter(Boolean);
  if (!gs.length) return '<div class="card empty">No garage selected. <a href="#/results">Choose garages</a></div>';
  const c = state.car;
  return `
  <div class="card" style="max-width:720px;margin:0 auto">
    <h2>Request quotations</h2>
    <p class="muted">Your request will be sent to: <b>${gs.map((g) => esc(g.name)).join(', ')}</b>. Garages usually reply within a few hours.</p>
    <p class="muted" style="font-size:.85rem;background:#fef3c7;padding:.5rem;border-radius:8px">Demo only: please use a fictional name and phone number. Details are saved only in this browser (clear them in My requests).</p>
    <form id="quoteForm">
      <label>Service needed</label><select name="service">${svcOpts(service)}</select>
      <div class="row">
        <div><label>Car make</label><select name="make" required>${opts(MAKES, c.make, 'Select make')}</select></div>
        <div><label>Model and year</label><input name="model" required placeholder="e.g. Camry 2019" value="${esc(c.model)}"></div>
      </div>
      <label>Car type (optional)</label><select name="type">${opts(CAR_TYPES, c.type, 'Any type')}</select>
      <label>Describe the problem</label><textarea name="desc" rows="3" required placeholder="e.g. Squeaking noise when braking"></textarea>
      <div class="row">
        <div><label>Your name</label><input name="name" required value="${esc(c.name)}"></div>
        <div><label>Mobile number</label><input name="phone" required pattern="[0-9 +]{8,15}" placeholder="3xxx xxxx" value="${esc(c.phone)}"></div>
      </div>
      <label>Preferred date</label><input name="date" type="date" required min="${new Date(Date.now() + 108e5).toISOString().slice(0, 10)}">
      <input type="hidden" name="ids" value="${gs.map((g) => g.id).join(',')}">
      <button class="btn accent block">Send request to ${gs.length} garage${gs.length > 1 ? 's' : ''}</button>
    </form>
  </div>`;
}
function bindQuote() {
  document.getElementById('quoteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    state.car = { ...state.car, make: f.make, model: f.model, type: f.type, name: f.name, phone: f.phone };
    const id = ref('Q');
    // Simulated garage replies (demo): estimated price adjusted slightly per garage
    const quotes = f.ids.split(',').map((gid, i) => {
      const base = gar(gid).prices[f.service][0];
      return { gid, price: Math.round(base * (0.95 + ((i * 7) % 10) / 100) * 1000) / 1000, status: 'quoted' };
    });
    state.requests.unshift({ id, ...f, quotes, created: new Date().toISOString(), status: 'quoted' });
    store.save(state);
    go(`/my?new=${id}`);
  });
}

// ---------------- BOOKING ----------------
function bookPage(id, q) {
  const g = gar(id); if (!g) return '<div class="card empty">Garage not found.</div>';
  const req = q.req ? state.requests.find((r) => r.id === q.req && r.quotes.some((x) => x.gid === id)) : null;
  const service = req ? req.service : sid(q.service);
  const price = req ? req.quotes.find((x) => x.gid === id).price : g.prices[service][0];
  if (req && req.bookedRef) return `<div class="card empty">This quotation was already booked (reference <a href="#/confirm/${esc(req.bookedRef)}">${esc(req.bookedRef)}</a>). It cannot be booked twice.</div>`;
  const c = state.car;
  let first = Date.now() + 108e5 + g.waitDays * 864e5;
  if (!freeSlots(new Date(first).toISOString().slice(0, 10)).length) first += 864e5; // today is over
  while (isClosed(g, new Date(first).toISOString().slice(0, 10))) first += 864e5;
  const minDate = new Date(first).toISOString().slice(0, 10);
  return `
  <div class="detail">
    <div class="card">
      <h2>Book ${esc(g.name)}</h2>
      <p class="muted" style="font-size:.85rem;background:#fef3c7;padding:.5rem;border-radius:8px">Demo only: please use a fictional name and phone number. Details are saved only in this browser (clear them in My requests).</p>
      <form id="bookForm">
        <label>Service${req ? ' (from your accepted quotation)' : ''}</label><select name="service" ${req ? 'disabled' : ''}>${svcOpts(service)}</select>${req ? `<input type="hidden" name="service" value="${service}">` : ''}
        <div class="row">
          <div><label>Date</label><input name="date" type="date" required min="${minDate}" value="${minDate}"></div>
          <div><label>Time</label><select name="time" required>${opts(freeSlots(minDate), '09:30')}</select></div>
        </div>
        <div class="row">
          <div><label>Car make</label><select name="make" required>${opts(MAKES, c.make, 'Select make')}</select></div>
          <div><label>Model and year</label><input name="model" required placeholder="e.g. Camry 2019" value="${esc(c.model)}"></div>
        </div>
        <label>Car type (optional)</label><select name="type">${opts(CAR_TYPES, c.type, 'Any type')}</select>
        <div class="row">
          <div><label>Your name</label><input name="name" required value="${esc(c.name)}"></div>
          <div><label>Mobile number</label><input name="phone" required pattern="[0-9 +]{8,15}" placeholder="3xxx xxxx" value="${esc(c.phone)}"></div>
        </div>
        <label class="check"><input type="checkbox" name="pickup" value="yes"> I need pick-up and drop-off (extra charge set by garage)</label>
        <label>Notes for the garage (optional)</label><textarea name="notes" rows="2"></textarea>
        <input type="hidden" name="gid" value="${g.id}"><input type="hidden" name="price" value="${price}"><input type="hidden" name="req" value="${esc(req ? req.id : '')}">
        <button class="btn accent block">Confirm booking</button>
        <p class="muted" style="font-size:.85rem">No payment now – you pay the garage after the work is done.</p>
      </form>
    </div>
    <div class="card">
      <h3>Booking summary</h3>
      <div class="summary">
        <div><span>Garage</span><b>${esc(g.name)}</b></div>
        <div><span>Area</span><span>${esc(g.area)}</span></div>
        <div><span>Service</span><span id="sumSvc">${esc(svc(service).name)}</span></div>
        <div><span>${req ? 'Quoted price' : 'Estimated price'}</span><b id="sumPrice">${bhd(price)}</b></div>
        <div><span>Estimated time</span><span id="sumTime">${timeText(g.prices[service][1])}</span></div>
      </div>
    </div>
  </div>`;
}
function bindBook(id) {
  const form = document.getElementById('bookForm');
  const sel = form.querySelector('select[name=service]');
  sel.addEventListener('change', () => {
    const g = gar(id), s = sel.value;
    form.price.value = g.prices[s][0];
    document.getElementById('sumSvc').textContent = svc(s).name;
    document.getElementById('sumPrice').textContent = bhd(g.prices[s][0]);
    document.getElementById('sumTime').textContent = timeText(g.prices[s][1]);
  });
  const checkDate = () => form.date.setCustomValidity(form.date.value && isClosed(gar(id), form.date.value) ? `This garage is closed on that day (open ${gar(id).open}).` : '');
  form.date.addEventListener('input', () => { checkDate(); form.time.innerHTML = opts(freeSlots(form.date.value), form.time.value); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    state.car = { ...state.car, make: f.make, model: f.model, type: f.type, name: f.name, phone: f.phone };
    const btn = form.querySelector('button'); btn.disabled = true; // stop double submission
    const req = f.req ? state.requests.find((r) => r.id === f.req) : null;
    if (req && req.bookedRef) { go(`/confirm/${req.bookedRef}`); return; }
    const b = { id: ref('GH'), ...f, created: new Date().toISOString(), status: 'booked' };
    if (req) { req.bookedRef = b.id; req.bookedGid = f.gid; req.status = 'booked'; }
    state.bookings.unshift(b); store.save(state);
    go(`/confirm/${b.id}`);
  });
}
function confirmPage(id) {
  const b = state.bookings.find((x) => x.id === id); if (!b || !gar(b.gid)) return '<div class="card empty">Booking not found. <a href="#/my">My requests</a></div>';
  const g = gar(b.gid);
  const date = new Date(b.date + 'T00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return `
  <div class="card confirm">
    <div class="tick">✓</div>
    <h1>Booking confirmed!</h1>
    <p>Your booking reference is <span class="ref">${esc(b.id)}</span></p>
    <div class="summary">
      <div><span>Garage</span><b>${esc(g.name)}</b></div>
      <div><span>Location</span><span>${esc(g.area)}</span></div>
      <div><span>Service</span><span>${esc(svc(b.service).name)}</span></div>
      <div><span>Date and time</span><span>${esc(date)}, ${esc(b.time)}</span></div>
      <div><span>Car</span><span>${esc(b.make)} ${esc(b.model)}${typeOf(b)}</span></div>
      <div><span>Estimated price</span><b>${bhd(b.price)}</b></div>
      <div><span>Pick-up</span><span>${b.pickup ? 'Yes' : 'No'}</span></div>
    </div>
    <p class="muted">SIMULATED booking for the prototype – no garage has been contacted and no SMS is sent. In the real service, a confirmation would go to ${esc(b.phone)}.</p>
    <a class="btn" href="#/my">View my bookings</a> <a class="btn ghost" href="#/">Back to home</a>
  </div>`;
}

// ---------------- MY REQUESTS ----------------
// Shows how a quote differs from the listed estimate, with the garage's reason if it is higher (simulated)
function quoteChange(x, service) {
  const diff = x.price - gar(x.gid).prices[service][0];
  if (Math.abs(diff) < 0.001) return '<div class="muted">Same as the estimate</div>';
  if (diff < 0) return `<div class="muted">${bhd(-diff)} below the estimate</div>`;
  return `<div class="muted">${bhd(diff)} above the estimate. Reason: parts cost more for this model (demo)</div>`;
}
function myPage(q) {
  const reqs = state.requests, bks = state.bookings;
  return `
  <h2>My requests and bookings</h2>
  ${q.new ? '<div class="card" style="background:#ecfdf5;border-color:#86efac">✔ Your quote request was sent. Garage replies are shown below (simulated for the demo).</div>' : ''}
  <h3>Quotations</h3>
  ${reqs.length ? reqs.map((r) => `
    <div class="card">
      <div class="toolbar"><b>${esc(svc(r.service).name)} – ${esc(r.make)} ${esc(r.model)}${typeOf(r)}</b><span class="muted">Ref ${esc(r.id)} · ${new Date(r.created).toLocaleDateString('en-GB')}</span></div>
      <p class="muted">"${esc(r.desc)}"</p>
      ${r.bookedRef ? `<p><span class="status booked">Booked with ${esc(gar(r.bookedGid)?.name || '')}</span> · reference <a href="#/confirm/${esc(r.bookedRef)}">${esc(r.bookedRef)}</a></p>` : ''}
      <div class="cmp-wrap"><table class="cmp stack"><tr><th>Garage</th><th>Quoted price (simulated reply)</th><th>Rating</th><th>Repair time</th><th>Next available</th><th></th></tr>
      ${r.quotes.filter((x) => gar(x.gid)).slice().sort((a, b) => a.price - b.price).map((x, i) => `<tr><td>${esc(gar(x.gid).name)} ${i === 0 && r.quotes.length > 1 ? '<span class="tag ok">Best price</span>' : ''}</td><td><b>${bhd(x.price)}</b>${quoteChange(x, r.service)}</td><td data-l="Rating">${gar(x.gid).rating} ★</td><td data-l="Repair time">${timeText(gar(x.gid).prices[r.service][1])}</td><td data-l="Next available">${waitText(gar(x.gid).waitDays)}</td><td>${r.bookedRef ? (x.gid === r.bookedGid ? '<span class="status booked">Booked</span>' : '<span class="muted">–</span>') : `<a class="btn small accent" href="#/book/${x.gid}?service=${r.service}&price=${x.price}&req=${esc(r.id)}">Accept & book</a>`}</td></tr>`).join('')}
      </table></div>
      <p class="muted">Prices are estimates until the garage inspects the car. A garage must give a reason before it raises a price.</p>
    </div>`).join('') : '<div class="card empty">No quote requests yet.</div>'}
  <h3>Bookings</h3>
  ${bks.length ? bks.map((b) => `<div class="card toolbar"><span><b>${esc(gar(b.gid).name)}</b> · ${esc(svc(b.service).name)} · ${esc(b.date)} ${esc(b.time)}</span><span><span class="status booked">${REPAIR_STEPS[stepOf(b)]}</span> <a href="#/confirm/${b.id}">${esc(b.id)}</a></span>
    <span class="muted" style="flex-basis:100%">Repair status: ${REPAIR_STEPS.map((x, i) => (i === stepOf(b) ? `<b>${x}</b>` : x)).join(' → ')} (updated by the garage, demo)</span></div>`).join('') : '<div class="card empty">No bookings yet.</div>'}
  ${reqs.length || bks.length || state.prices ? '<button class="btn ghost small" id="reset">Clear demo data</button>' : ''}`;
}
function bindMy() {
  const r = document.getElementById('reset');
  if (r) r.onclick = () => { if (confirm('Clear all demo requests, bookings and price changes?')) { state = { requests: [], bookings: [], car: {} }; compare.clear(); store.save(state); applyPrices(); render(); } };
}

// ---------------- GARAGE DASHBOARD ----------------
function dashboard(q) {
  const g = gar(q.g) || GARAGES[0];
  const gid = g.id;
  const reqs = state.requests.filter((r) => r.ids.split(',').includes(gid));
  const bks = state.bookings.filter((b) => b.gid === gid);
  const fresh = [...reqs, ...bks].filter((x) => isNew(gid, x.id));
  const revenue = bks.reduce((s, b) => s + Number(b.price), 0);
  return `
  <div class="toolbar">
    <div><h2 style="margin:0">Garage dashboard</h2><span class="muted">How a partner garage would see GarageHub BH (demo)</span></div>
    <select id="gsel">${opts(GARAGES.map((x) => [x.id, x.name]), gid)}</select>
  </div>
  <div class="card toolbar" id="notes"${fresh.length ? ' style="background:#fffbeb;border-color:#fcd34d"' : ''}>
    <span><b>🔔 Notifications:</b> ${fresh.length ? `${reqs.filter((r) => isNew(gid, r.id)).length} new quote request(s) and ${bks.filter((b) => isNew(gid, b.id)).length} new booking(s)` : 'nothing new'}</span>
    ${fresh.length ? '<button class="btn small" id="seen">Mark as read</button>' : ''}
  </div>
  <div class="stats">
    <div class="stat"><span class="muted">Quote requests</span><b>${reqs.length}</b></div>
    <div class="stat"><span class="muted">Bookings</span><b>${bks.length}</b></div>
    <div class="stat"><span class="muted">Booking value</span><b>${revenue.toFixed(3)}</b><span class="muted">BHD</span></div>
    <div class="stat"><span class="muted">Rating</span><b>${g.rating} ★</b><span class="muted">${g.reviews} reviews</span></div>
  </div>
  <div class="card">
    <h3>Incoming quote requests</h3>
    ${reqs.length ? `<div class="cmp-wrap"><table class="cmp"><tr><th>Ref</th><th>Customer car</th><th>Service</th><th>Problem</th><th>Preferred date</th><th>Status</th></tr>
      ${reqs.map((r) => `<tr><td>${esc(r.id)}${newTag(gid, r.id)}</td><td>${esc(r.make)} ${esc(r.model)}${typeOf(r)}</td><td>${esc(svc(r.service).name)}</td><td>${esc(r.desc)}</td><td>${esc(r.date)}</td><td><span class="status quoted">Quote sent: ${bhd(r.quotes.find((x) => x.gid === gid).price)}</span></td></tr>`).join('')}</table></div>`
      : '<p class="empty">No quote requests yet. Make a request on the customer side to see it here.</p>'}
  </div>
  <div class="card">
    <h3>Upcoming bookings</h3>
    ${bks.length ? `<div class="cmp-wrap"><table class="cmp"><tr><th>Ref</th><th>Date</th><th>Customer</th><th>Car</th><th>Service</th><th>Price</th><th>Repair status</th></tr>
      ${bks.map((b) => `<tr><td>${esc(b.id)}${newTag(gid, b.id)}</td><td>${esc(b.date)} ${esc(b.time)}</td><td>${esc(b.name)}</td><td>${esc(b.make)} ${esc(b.model)}${typeOf(b)}</td><td>${esc(svc(b.service).name)}</td><td>${bhd(b.price)}</td><td><select style="min-width:150px" data-step="${esc(b.id)}" aria-label="Repair status">${REPAIR_STEPS.map((x, i) => `<option value="${i}" ${i === stepOf(b) ? 'selected' : ''}>${x}</option>`).join('')}</select></td></tr>`).join('')}</table></div>
      <p class="muted">The customer sees the repair status in "My requests".</p>`
      : '<p class="empty">No bookings yet.</p>'}
  </div>
  <div class="card">
    <h3>Your prices and repair times</h3>
    <p class="muted">These are estimates. Changes appear on the customer side straight away. Quotes already sent do not change.</p>
    <form id="priceForm">
      <div class="cmp-wrap"><table class="cmp"><tr><th>Service</th><th>Estimated price (BHD)</th><th>Repair time (hours)</th></tr>
      ${SERVICES.map((x) => `<tr><td>${esc(x.name)}</td><td><input name="p_${x.id}" aria-label="${esc(x.name)} price" type="number" min="1" max="2000" step="0.5" required value="${g.prices[x.id][0]}"></td><td><input name="t_${x.id}" aria-label="${esc(x.name)} time" type="number" min="0.25" max="80" step="0.25" required value="${g.prices[x.id][1]}"></td></tr>`).join('')}</table></div>
      <p><button class="btn small">Save prices</button></p>
    </form>
  </div>
  <div class="card">
    <h3>Your plan</h3>
    <p>${g.featured ? '<span class="tag feat">Sponsored listing (25 BHD/month)</span> ' : ''}Premium subscription · 15 BHD/month · 1 BHD commission per confirmed booking. First month free for garages that join before launch.</p>
  </div>`;
}

function bindDashboard(q) {
  const gid = (gar(q.g) || GARAGES[0]).id;
  document.getElementById('gsel').onchange = (e) => go(`/dashboard?g=${e.target.value}`);
  const seen = document.getElementById('seen');
  if (seen) seen.onclick = () => {
    const ids = [...state.requests.filter((r) => r.ids.split(',').includes(gid)), ...state.bookings.filter((b) => b.gid === gid)].map((x) => x.id);
    state.seen = { ...(state.seen || {}), [gid]: ids }; store.save(state); render();
  };
  document.querySelectorAll('[data-step]').forEach((el) => {
    el.onchange = () => { const b = state.bookings.find((x) => x.id === el.dataset.step); if (b) { b.step = Number(el.value); store.save(state); toast('Repair status updated'); } };
  });
  document.getElementById('priceForm').onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    state.prices = { ...(state.prices || {}), [gid]: Object.fromEntries(SERVICES.map((x) => [x.id, [Number(f['p_' + x.id]), Number(f['t_' + x.id])]])) };
    store.save(state); applyPrices(); toast('Prices saved');
  };
}

// ---------------- ROUTER ----------------
function render() {
  const { parts, q } = parseHash();
  const [page, id] = parts;
  // The "Garages" menu link keeps the service the driver searched for
  if (page === 'results') { if (q.service) { state.service = sid(q.service); store.save(state); } else if (state.service) q.service = state.service; }
  let html, bind;
  switch (page) {
    case 'results': html = results(q); bind = () => bindResults(q); break;
    case 'compare': html = comparePage(q); break;
    case 'garage': html = garagePage(id, q); break;
    case 'quote': html = quotePage(q); bind = () => document.getElementById('quoteForm') && bindQuote(); break;
    case 'book': html = bookPage(id, q); bind = () => document.getElementById('bookForm') && bindBook(id); break;
    case 'confirm': html = confirmPage(id); break;
    case 'my': html = myPage(q); bind = bindMy; break;
    case 'dashboard': html = dashboard(q); bind = () => bindDashboard(q); break;
    default: html = home(); bind = bindHome;
  }
  app.innerHTML = html;
  if (bind) bind();
  // Connect each label to its field (tap a label to focus it; helps screen readers)
  app.querySelectorAll('label:not(.check)').forEach((l, i) => { const f = l.nextElementSibling; if (f && f.matches('input, select, textarea')) { f.id = f.id || `f${i}`; l.htmlFor = f.id; } });
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page || ''}`));
  window.scrollTo(0, 0);
  document.dispatchEvent(new CustomEvent('ghbh:page', { detail: { page: page || 'home', q } }));
}
window.addEventListener('hashchange', render);
render();
