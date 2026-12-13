// menu
const burger = document.querySelector('.burger');
if (burger) burger.addEventListener('click', () => document.querySelector('nav.menu').classList.toggle('open'));

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// footer year
document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

// booking flow
const bookEl = document.getElementById('booking');
if (bookEl) {
  const KEY = 'ng-bookings';
  const saved = () => JSON.parse(localStorage.getItem(KEY) || '[]');
  const state = { service: null, day: null, time: null };
  const panes = [...bookEl.querySelectorAll('[data-pane]')];
  const bars = [...bookEl.querySelectorAll('.stepper i')];
  let step = 0;

  const preset = new URLSearchParams(location.search).get('service');

  function show(n, scroll = true) {
    step = n;
    panes.forEach((p, i) => p.classList.toggle('hide', i !== n));
    bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    if (scroll) bookEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // step 1: service
  bookEl.querySelectorAll('[data-service]').forEach(b => {
    if (preset && b.dataset.service === preset) { b.classList.add('sel'); state.service = preset; }
    b.addEventListener('click', () => {
      bookEl.querySelectorAll('[data-service]').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); state.service = b.dataset.service;
      setTimeout(() => show(1), 180);
    });
  });

  // step 2: days + slots (Mountain Time, weekdays only)
  const daysEl = bookEl.querySelector('.days');
  const slotsEl = bookEl.querySelector('.slots');
  const times = ['9:00 AM', '9:30 AM', '10:30 AM', '11:00 AM', '1:00 PM', '1:30 PM', '2:30 PM', '3:00 PM', '4:00 PM'];
  const days = [];
  const d = new Date(); d.setDate(d.getDate() + 1);
  const closed = ['12-25', '12-26', '1-1', '7-1'];
  while (days.length < 10) { if (d.getDay() % 6 !== 0 && !closed.includes(`${d.getMonth() + 1}-${d.getDate()}`)) days.push(new Date(d)); d.setDate(d.getDate() + 1); }
  const fmtDay = x => x.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });

  // fixed pseudo-busy slots so the calendar looks real
  const busy = (di, ti) => ((di * 7 + ti * 3) % 5 === 0);

  days.forEach((day, di) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<small>${day.toLocaleDateString('en-CA', { weekday: 'short' })}</small><b>${day.getDate()}</b><small>${day.toLocaleDateString('en-CA', { month: 'short' })}</small>`;
    b.addEventListener('click', () => {
      daysEl.querySelectorAll('button').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); state.day = fmtDay(day); state.time = null; renderSlots(di);
    });
    daysEl.appendChild(b);
  });

  function renderSlots(di) {
    const taken = saved().filter(s => s.day === state.day).map(s => s.time);
    slotsEl.innerHTML = '';
    times.forEach((t, ti) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t;
      if (busy(di, ti) || taken.includes(t)) { b.disabled = true; b.style.opacity = .35; b.style.cursor = 'not-allowed'; b.title = 'Already booked'; }
      b.addEventListener('click', () => {
        slotsEl.querySelectorAll('button').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); state.time = t;
        bookEl.querySelector('[data-next="2"]').disabled = false;
      });
      slotsEl.appendChild(b);
    });
    bookEl.querySelector('.slot-note').textContent = 'Times shown in Mountain Time.';
  }

  bookEl.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => show(+b.dataset.back)));
  bookEl.querySelector('[data-next="2"]').addEventListener('click', () => { if (state.time) show(2); });

  // step 3: details
  bookEl.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const rec = { ...state, name: f.get('name'), email: f.get('email'), at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify([...saved(), rec]));
    bookEl.querySelector('[data-s="service"]').textContent = state.service;
    bookEl.querySelector('[data-s="when"]').textContent = `${state.day}, ${state.time} MT`;
    bookEl.querySelector('[data-s="name"]').textContent = rec.name;
    bookEl.querySelector('[data-s="email"]').textContent = rec.email;
    show(3);
  });

  bookEl.querySelector('[data-again]').addEventListener('click', () => {
    Object.assign(state, { service: null, day: null, time: null });
    bookEl.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
    slotsEl.innerHTML = ''; bookEl.querySelector('.slot-note').textContent = 'Pick a day to see open times.';
    bookEl.querySelector('[data-next="2"]').disabled = true;
    bookEl.querySelector('form').reset();
    show(0);
  });

  show(preset ? 1 : 0, false);
}

// contact form
const cf = document.getElementById('contact-form');
if (cf) cf.addEventListener('submit', e => {
  e.preventDefault();
  cf.classList.add('hide');
  document.getElementById('contact-done').classList.remove('hide');
});
