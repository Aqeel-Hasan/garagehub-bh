// Self-guided user test. It only runs when the page is opened with ?test=1 (or while a test is in progress).
// It shows one task at a time and records, in this browser only, how each task went.
// At the end it opens the feedback form with those results filled in. No names or phone numbers are sent.
const GUIDE = {
  formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScGSo8zoYVcsbrl7kQxcK-A14rWaB9Jupx7EeHP85dQriHFAA/viewform?hl=en&usp=pp_url&entry.282260791={D}', // prefilled Google Form link; {D} = device
  // One form field per task, in the same order as the tasks below (rows of the grid "Your task results")
  taskFields: [1017845990, 482229037, 1129388712, 2068442646, 242394102, 2118787865, 426389055, 1671546626, 1194809857],
  labels: { alone: 'Without help', hint: 'With help', 'not done': 'Not completed' },
  tasks: [
    ['Search for a brake pad replacement service.', 'On the Home page choose your car make, set Service to "Brake pads (front)" and press "Compare garages".'],
    ['Find the garages that can do the job.', 'Open "Garages" in the menu and scroll down. Each card is one garage with its price, rating and repair time.'],
    ['Compare two or three garages side by side.', 'Tick "Add to compare" on two or three garages, then press "Compare" at the bottom.'],
    ['Decide which garage is the cheapest and which is the fastest.', 'Look at "Estimated price" and "Repair time" in the comparison table. The best values are green.'],
    ['Read the customer reviews of one garage.', 'Go to "Garages", press "Details" on a garage and scroll down to "Customer reviews".'],
    ['Ask two or more garages for a quotation.', 'In the comparison table press "Request quotes from these garages". Use a made-up name and phone number, such as 30000000.'],
    ['Accept the quotation you like best.', 'Open "My requests" and press "Accept & book" next to a price.'],
    ['Complete the booking.', 'Choose a date and time and press "Confirm booking". Nothing real is booked.'],
    ['Find the repair status of your booking.', 'Open "My requests" and look under "Bookings" for "Repair status".'],
  ],
};
(() => {
  const KEY = 'ghbh-test';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const put = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* keep in memory only */ } };
  const asked = new URLSearchParams(location.search).get('test') === '1';
  let t = get();
  if (!asked && !(t && t.step < GUIDE.tasks.length)) return;
  if (!t || (asked && t.step >= GUIDE.tasks.length)) t = null;

  const box = document.createElement('div');
  document.body.append(box);
  const fit = () => document.body.style.setProperty('--guide-h', `${box.querySelector('.guide')?.offsetHeight || 0}px`);
  window.addEventListener('resize', fit);
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };

  function welcome() {
    box.innerHTML = `<div class="guide-cover"><div class="card" role="dialog" aria-modal="true" aria-label="Welcome">
      <h2>Thank you for helping us test GarageHub BH</h2>
      <p>This is a student project. It takes about 10 minutes: 9 short tasks, then a short feedback form.</p>
      <p><b>Imagine that your car needs new front brake pads.</b> Find a suitable garage, compare the options, ask for quotations and book an appointment.</p>
      <ul>
        <li>We are testing the website, not you. There are no wrong answers.</li>
        <li>For drivers aged 18 or older. Taking part is your choice, and you can stop at any time.</li>
        <li>The garages are not real and nothing is booked or paid.</li>
        <li>Use a <b>made-up</b> name and phone number.</li>
        <li>Try each task first. If you are stuck, press "Show hint".</li>
      </ul>
      <button class="btn accent block" id="gStart">Start the test</button></div></div>`;
    on('gStart', () => {
      state = { requests: [], bookings: [], car: {} }; store.save(state); compare.clear(); applyPrices();
      t = { step: 0, hint: false, res: [] }; put(t); location.hash = '#/'; render(); task();
    });
  }
  function next(code) { t.res.push(code); t.step += 1; t.hint = false; put(t); if (t.step < GUIDE.tasks.length) task(); else finish(); }
  function task() {
    document.body.classList.add('testing');
    const [text, hint] = GUIDE.tasks[t.step];
    box.innerHTML = `<div class="guide" role="region" aria-label="Test task"><div class="guide-in">
      <div aria-live="polite"><small>Task ${t.step + 1} of ${GUIDE.tasks.length}</small><br><b>${text}</b>${t.hint ? `<div class="hint">${hint}</div>` : ''}</div>
      <div class="guide-btns"><button class="btn small accent" id="gDone">I did it</button>${t.hint ? '' : '<button class="btn small ghost" id="gHint">Show hint</button>'}<button class="btn small ghost" id="gSkip">I could not do it</button></div>
    </div></div>`;
    fit();
    on('gDone', () => next(t.hint ? 'hint' : 'alone'));
    on('gHint', () => { t.hint = true; put(t); task(); });
    on('gSkip', () => next('not done'));
  }
  function finish() {
    document.body.classList.remove('testing');
    const results = t.res.map((r, i) => `${i + 1}. ${GUIDE.labels[r]}`).join('<br>');
    const device = matchMedia('(max-width: 820px)').matches ? 'Phone or tablet' : 'Laptop or computer';
    const url = GUIDE.formUrl.replace('{D}', encodeURIComponent(device))
      + t.res.map((r, i) => `&entry.${GUIDE.taskFields[i]}=${encodeURIComponent(GUIDE.labels[r])}`).join('');
    box.innerHTML = `<div class="guide-cover"><div class="card" role="dialog" aria-modal="true" aria-label="Finished">
      <h2>All tasks finished – one last step</h2>
      <p>Please fill in the short feedback form (about 3 minutes). Honest answers help us most, including what you did not like.</p>
      <p class="muted">Your task results are already filled in for you:</p><p class="guide-code">${results}</p>
      ${url ? `<a class="btn accent block" id="gForm" href="${url}" target="_blank" rel="noopener">Open the feedback form</a>` : ''}
      <button class="btn ghost block" id="gClose">Close</button></div></div>`;
    on('gClose', () => { box.innerHTML = ''; });
  }
  // app.js loads after this file, so wait until its functions exist
  window.addEventListener('DOMContentLoaded', () => { if (!t) welcome(); else if (t.step < GUIDE.tasks.length) task(); else finish(); });
})();
