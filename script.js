/* ------------------------------------------------------------------
   Things you may want to change. The names and wording are in index.html.
------------------------------------------------------------------- */
const CONFIG = {
  // Times are India time (+05:30). End times are only used for calendar entries.
  nikah:     { start: '2027-01-17T11:00:00+05:30', end: '2027-01-17T14:00:00+05:30', where: 'Central Mahal Jama\'Ath Jum\'a Masjid, Muvattupuzha' },
  reception: { start: '2027-01-17T18:00:00+05:30', end: '2027-01-17T21:00:00+05:30', where: 'NIM Hall, Kattamkuzhy' },

  // Paste a Google Maps share link for the masjid and its button appears.
  masjidMap: 'https://maps.app.goo.gl/MgEaXH9Em848gTYw5',
  townHallMap:  'https://maps.app.goo.gl/EpNGgnjmasgcRPcQ8',
  receptionMap: 'https://maps.app.goo.gl/dSCmmsXCQEwnnD8D7',

  // Put an audio file in the assets folder, e.g. 'assets/nasheed.mp3', and a music button appears.
  music: '',

  shareText: 'You are invited to the wedding of Muhammed Saifudheen and Amina Shukkoor.'
};

const $ = id => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);

/* ---------- personal greeting: your-site/?to=Rahim%20and%20family ---------- */
const guest = (new URLSearchParams(location.search).get('to') || '').trim().slice(0, 50);
if (guest) $('greeting').textContent = `Dear ${guest}, you are invited to our wedding`;

/* ---------- envelope ---------- */
const gate = $('gate'), invitation = $('invitation');
document.body.classList.add('locked');
invitation.inert = true;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
const wait = ms => new Promise(r => setTimeout(r, ms));
const enter = () => {
  gate.classList.add('gone');
  document.body.classList.remove('locked');
  invitation.inert = false;
};

// The inside of the letter is a copy of the first page. It unfolds, zooms to full screen
// and flattens, and at that point it is indistinguishable from the site, so we just swap them.
const cardShape = () => {
  const h = innerHeight, w = Math.min(root.clientWidth, Math.round(h * .66));
  gate.querySelector('.env-letter').style.aspectRatio = `${w} / ${h / 3}`;
  return { w, h };
};
cardShape();
addEventListener('resize', () => { if (!gate.classList.contains('breaking')) cardShape(); });

async function openInvitation() {
  if (calm || !gate.animate) return enter();
  await wait(550);                       // the seal is falling away
  gate.classList.add('open');            // flap lifts, then the card slides up out of the pocket
  await wait(950);

  const inner = gate.querySelector('.env-letter'), letter = $('letter'), hero = document.querySelector('.hero');
  const { w, h } = cardShape(), full = root.clientWidth, height = hero.getBoundingClientRect().height;
  letter.querySelectorAll('.page').forEach((face, i) => {
    const copy = hero.cloneNode(true);
    Object.assign(copy.style, { width: full + 'px', height: height + 'px', top: -i * h / 3 + 'px' });
    face.prepend(copy);
  });
  const from = inner.getBoundingClientRect();
  Object.assign(letter.style, { width: w + 'px', height: h + 'px', left: (full - w) / 2 + 'px' });
  letter.hidden = false;
  // where the letter is at each moment: one flight that curves, tilts and turns, then comes to rest
  const pose = (x, y, rx, ry, rz, scale) => `perspective(1800px) translate(${x}px, ${y}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`;
  const x = from.left + from.width / 2 - full / 2, y = from.top + from.height / 2 - h / 2;
  // One movement with no stages: the zoom is already under way as the first fold opens,
  // the last fold opens during it, and the letter is flat well before it reaches full size.
  // The letter leaves the envelope off angle and keeps that angle while it zooms in. Zooming and
  // straightening happen together, so it only squares up as it reaches full size.
  const small = inner.offsetWidth / w, time = 2000, ease = 'cubic-bezier(.45,0,.25,1)';
  inner.style.visibility = 'hidden';
  gate.classList.add('drop');            // envelope sinks away underneath
  const flight = letter.animate([
    { transform: pose(x, y, 0, 0, -1.5, small) },
    { transform: pose(-x * .1, -h * .03, 16, -19, 6, .66), offset: .34 },
    { transform: pose(0, 0, 9, -11, 3.5, .87), offset: .66 },
    { transform: pose(0, 0, 0, 0, 0, 1) }
  ], { duration: time, easing: ease, fill: 'both' });
  letter.animate([
    { width: w + 'px', left: (full - w) / 2 + 'px' },
    { width: w + 'px', left: (full - w) / 2 + 'px', offset: .34 },
    { width: full + 'px', left: '0px' }
  ], { duration: time, easing: ease, fill: 'both' });

  const unfold = (sel, deg, delay) => {
    const panel = letter.querySelector(sel), timing = { duration: 700, delay, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'both' };
    panel.querySelectorAll('.shade').forEach(e => e.animate([{ opacity: 0 }, { opacity: .22 }, { opacity: 0 }], timing));
    panel.animate([{ transform: `rotateX(${deg}deg)` }, { transform: 'rotateX(0deg)' }], timing);
  };
  unfold('.top', -180, 60);
  unfold('.bot', 180, 360);
  // creases soften while the folds are still moving
  letter.querySelectorAll('.fx').forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: 450, fill: 'both' }));
  setTimeout(petals, 400);
  await flight.finished;

  gate.style.transition = 'none';
  enter();
  letter.remove();
}

$('open').addEventListener('click', () => {
  if (gate.classList.contains('breaking')) return;
  gate.classList.add('breaking');
  playMusic(); // must start from the tap itself
  openInvitation();
});

/* ---------- countdown ---------- */
{
  const target = Date.parse(CONFIG.nikah.start), over = Date.parse(CONFIG.reception.end), cells = {};
  document.querySelectorAll('#count dd').forEach(e => cells[e.dataset.u] = e);
  // Each ring shows how much of its unit is left. The days ring covers the last 30 days.
  const full = { d: 30, h: 24, m: 60, s: 60 }, names = { d: 'day', h: 'hour', m: 'minute', s: 'second' };

  const set = (u, n) => {
    const dd = cells[u], text = u === 'd' ? String(n) : String(n).padStart(2, '0');
    if (dd.textContent === text) return;
    dd.textContent = text;
    dd.nextElementSibling.textContent = names[u] + (n === 1 ? '' : 's');
    dd.parentElement.style.setProperty('--p', clamp(n / full[u]));
    if (!calm && dd.animate) dd.animate([{ opacity: .2, transform: 'translateY(-.18em)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
  };

  const tick = () => {
    const left = target - Date.now();
    if (left <= 0) {
      $('count').style.display = 'none';
      $('countNote').classList.add('arrived');
      const today = Date.now() < over;
      $('countNote').textContent = today ? 'Today is the day, alhamdulillah.' : 'Thank you for being part of our day.';
      if (today) setTimeout(tick, over - Date.now() + 50);
      return;
    }
    const s = Math.floor(left / 1000);
    set('d', Math.floor(s / 86400));
    set('h', Math.floor(s / 3600) % 24);
    set('m', Math.floor(s / 60) % 60);
    set('s', s % 60);
    setTimeout(tick, left % 1000 + 20); // wake just after the next second turns over
  };
  tick();
}

/* ---------- petals ---------- */
function petals() {
  if (calm) return;
  const c = $('petals'), g = c.getContext('2d'), img = new Image(), dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  img.onload = () => {
    const list = Array.from({ length: 34 }, () => ({ x: Math.random(), y: -Math.random() * .9 - .05, s: 14 + Math.random() * 18, v: .13 + Math.random() * .12, w: Math.random() * 6, r: Math.random() * 6 }));
    const t0 = performance.now();
    const frame = now => {
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, c.width, c.height);
      for (const f of list) {
        g.save();
        g.translate((f.x + Math.sin(t * .8 + f.w) * .03) * c.width, (f.y + f.v * t) * c.height);
        g.rotate(f.r + t * .5); g.globalAlpha = clamp((9 - t) / 2);
        g.drawImage(img, -f.s * dpr / 2, -f.s * dpr / 2, f.s * dpr, f.s * dpr); g.restore();
      }
      if (t < 9) requestAnimationFrame(frame); else g.clearRect(0, 0, c.width, c.height);
    };
    requestAnimationFrame(frame);
  };
  img.src = 'assets/petal.webp';
}

/* ---------- directions, calendar, sharing ---------- */
const link = (id, href) => { const a = $(id); a.hidden = !href; if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; } };
const stamp = s => new Date(s).toISOString().replace(/[-:]|\.\d+/g, '');
const calendar = (name, e, details) => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: name, dates: `${stamp(e.start)}/${stamp(e.end)}`, location: e.where, details });
link('mapMasjid', CONFIG.masjidMap);
link('mapTownHall', CONFIG.townHallMap);
link('mapReception', CONFIG.receptionMap);
// one entry for the whole day, from the Nikah to the end of the reception
link('calWedding', calendar('Wedding of Muhammed Saifudheen and Amina Shukkoor', { start: CONFIG.nikah.start, end: CONFIG.reception.end, where: CONFIG.nikah.where },
  `Nikah at 11.00 AM: ${CONFIG.nikah.where}\nReception at 6.00 PM: ${CONFIG.reception.where}`));

/* ---------- floating button ---------- */
{
  const fab = $('fab'), btn = $('fabBtn'), menu = $('fabMenu');
  const open = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); };
  btn.addEventListener('click', () => open(menu.hidden));
  // the button stays away while the first section fills most of the screen
  const hero = document.querySelector('.hero');
  const place = () => {
    const past = hero.getBoundingClientRect().bottom < innerHeight / 2;
    fab.classList.toggle('show', past);
    if (!past) open(false);
  };
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  place();
  menu.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
  document.addEventListener('click', e => { if (!fab.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
}

/* ---------- optional music ---------- */
let audio = null;
function playMusic() {
  if (!CONFIG.music) return;
  const b = $('music');
  if (!audio) {
    audio = new Audio(CONFIG.music); audio.loop = true; audio.volume = .5; b.hidden = false;
    const show = () => { b.textContent = audio.paused ? 'Play music' : 'Pause music'; b.setAttribute('aria-pressed', !audio.paused); };
    audio.onplay = audio.onpause = show;
    b.addEventListener('click', () => audio.paused ? audio.play() : audio.pause());
  }
  audio.play().catch(() => {});
}
