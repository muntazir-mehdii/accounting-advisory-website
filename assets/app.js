// header: transparent over the photo, solid once you scroll
const header = document.querySelector('header.nav');
const menu = document.querySelector('nav.menu');
const setSolid = () => header.classList.toggle('solid', window.scrollY > 30 || menu.classList.contains('open'));
window.addEventListener('scroll', setSolid, { passive: true });
setSolid();

const burger = document.querySelector('.burger');
burger.addEventListener('click', () => {
  menu.classList.toggle('open');
  burger.setAttribute('aria-expanded', menu.classList.contains('open'));
  setSolid();
});

document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

// ---- shared calendar (same open times on the home page strip and the booking page) ----
const KEY = 'ng-bookings';
const saved = () => JSON.parse(localStorage.getItem(KEY) || '[]');
const TIMES = ['9:00 AM', '9:30 AM', '10:30 AM', '11:00 AM', '1:00 PM', '1:30 PM', '2:30 PM', '3:00 PM', '4:00 PM'];
const CLOSED = ['12-25', '12-26', '1-1', '7-1'];
const DAYS = (() => {
  const out = [], d = new Date(); d.setDate(d.getDate() + 1);
  while (out.length < 10) {
    if (d.getDay() % 6 !== 0 && !CLOSED.includes(`${d.getMonth() + 1}-${d.getDate()}`)) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
})();
const fmtDay = x => x.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
const busy = (di, ti) => ((di * 7 + ti * 3) % 5 === 0);
const isTaken = (di, t) => busy(di, TIMES.indexOf(t)) || saved().some(s => s.day === fmtDay(DAYS[di]) && s.time === t);
const openings = n => {
  const out = [];
  DAYS.forEach((day, di) => TIMES.forEach(t => { if (out.length < n && !isTaken(di, t)) out.push({ di, t }); }));
  return out;
};
const bookUrl = o => `book-a-consultation.html?d=${o.di}&t=${encodeURIComponent(o.t)}`;

// ---- home: next opening strip ----
const bar = document.getElementById('next-opening');
if (bar) {
  const [first, ...rest] = openings(3);
  const day = DAYS[first.di];
  bar.querySelector('.cal small').textContent = day.toLocaleDateString('en-CA', { month: 'short' });
  bar.querySelector('.cal b').textContent = day.getDate();
  bar.querySelector('.time').textContent = `${day.toLocaleDateString('en-CA', { weekday: 'long' })}, ${first.t} MT`;
  bar.querySelector('a.btn').href = bookUrl(first);
  bar.querySelector('.more-times').innerHTML = 'Also open: ' + rest.map(o =>
    `<a class="link" href="${bookUrl(o)}">${DAYS[o.di].toLocaleDateString('en-CA', { weekday: 'short' })} ${o.t}</a>`).join(' &nbsp; ');
}

// ---- booking page ----
const bookEl = document.getElementById('booking');
if (bookEl) {
  const q = new URLSearchParams(location.search);
  const state = { service: q.get('service'), day: null, time: null };
  const panes = [...bookEl.querySelectorAll('[data-pane]')];
  const bars = [...bookEl.querySelectorAll('.stepper i')];
  const daysEl = bookEl.querySelector('.days');
  const slotsEl = bookEl.querySelector('.slots');
  const nextBtn = bookEl.querySelector('[data-next="2"]');
  const note = bookEl.querySelector('.slot-note');

  function show(n, scroll = true) {
    panes.forEach((p, i) => p.classList.toggle('hide', i !== n));
    bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    if (scroll) bookEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function pickDay(di) {
    daysEl.querySelectorAll('button').forEach((x, i) => x.classList.toggle('sel', i === di));
    state.day = fmtDay(DAYS[di]); state.time = null; nextBtn.disabled = true;
    slotsEl.innerHTML = '';
    TIMES.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t;
      if (isTaken(di, t)) { b.disabled = true; b.setAttribute('aria-label', `${t}, already booked`); }
      b.addEventListener('click', () => pickTime(t));
      slotsEl.appendChild(b);
    });
    note.textContent = 'Times are Mountain Time. Crossed-out times are already booked.';
  }
  function pickTime(t) {
    slotsEl.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x.textContent === t));
    state.time = t; nextBtn.disabled = false;
  }

  bookEl.querySelectorAll('[data-service]').forEach(b => {
    if (state.service && b.dataset.service === state.service) b.classList.add('sel');
    b.addEventListener('click', () => {
      bookEl.querySelectorAll('[data-service]').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); state.service = b.dataset.service;
      setTimeout(() => show(state.time ? 2 : 1), 150);
    });
  });

  DAYS.forEach((day, di) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<small>${day.toLocaleDateString('en-CA', { weekday: 'short' })}</small><b>${day.getDate()}</b><small>${day.toLocaleDateString('en-CA', { month: 'short' })}</small>`;
    b.addEventListener('click', () => pickDay(di));
    daysEl.appendChild(b);
  });

  bookEl.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => show(+b.dataset.back)));
  nextBtn.addEventListener('click', () => { if (state.time) show(2); });

  bookEl.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const rec = { service: state.service || 'General consultation', day: state.day, time: state.time, name: f.get('name'), email: f.get('email'), at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify([...saved(), rec]));
    bookEl.querySelector('[data-s="service"]').textContent = rec.service;
    bookEl.querySelector('[data-s="when"]').textContent = `${rec.day}, ${rec.time} MT`;
    bookEl.querySelector('[data-s="name"]').textContent = rec.name;
    bookEl.querySelector('[data-s="email"]').textContent = rec.email;
    show(3);
  });

  bookEl.querySelector('[data-again]').addEventListener('click', () => {
    Object.assign(state, { service: null, day: null, time: null });
    bookEl.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
    slotsEl.innerHTML = ''; nextBtn.disabled = true;
    note.textContent = 'Pick a day to see open times.';
    bookEl.querySelector('form').reset();
    bookEl.querySelector('.preset-note').classList.add('hide');
    show(0);
  });

  // arriving from the home page strip with a time already chosen
  const qd = q.get('d'), qt = q.get('t');
  if (qd !== null && qt && DAYS[+qd] && !isTaken(+qd, qt)) {
    pickDay(+qd); pickTime(qt);
    const pn = bookEl.querySelector('.preset-note');
    pn.textContent = `Holding ${fmtDay(DAYS[+qd])}, ${qt} MT for you. What is the call about?`;
    pn.classList.remove('hide');
    show(state.service ? 2 : 0, false);
  } else {
    show(state.service ? 1 : 0, false);
  }
}

// contact form
const cf = document.getElementById('contact-form');
if (cf) cf.addEventListener('submit', e => {
  e.preventDefault();
  cf.classList.add('hide');
  document.getElementById('contact-done').classList.remove('hide');
});
