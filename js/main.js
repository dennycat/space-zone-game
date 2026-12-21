const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sections fade in when they scroll into view.
if ('IntersectionObserver' in window && !calm) {
  document.documentElement.classList.add('js');
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => seen.observe(el));
}

// Header background + hero parallax.
const nav = document.getElementById('nav');
const heroBg = document.getElementById('heroBg');
const onScroll = () => {
  nav.classList.toggle('solid', scrollY > 40);
  if (!calm && scrollY < innerHeight * 1.2) heroBg.style.setProperty('--parallax', scrollY * 0.25 + 'px');
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu.
const menu = document.getElementById('menu');
document.getElementById('burger').addEventListener('click', () => menu.classList.toggle('open'));
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.classList.remove('open'); });

// Random lightning over the hero.
const flash = document.getElementById('flash');
function strike() {
  if (!document.hidden && scrollY < innerHeight) {
    flash.style.setProperty('--fx', 15 + Math.random() * 70 + '%');
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');
  }
  setTimeout(strike, 2500 + Math.random() * 6000);
}
if (!calm) setTimeout(strike, 1500);

// Starfield behind the page.
const canvas = document.getElementById('stars');
const ctx = canvas.getContext('2d');
let stars = [];
function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  stars = Array.from({ length: Math.min(260, innerWidth * innerHeight / 6500) }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.3 + 0.3,
    v: Math.random() * 0.12 + 0.02,
    p: Math.random() * Math.PI * 2
  }));
  if (calm) draw(0);
}
function draw(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#bcd6ff';
  for (const s of stars) {
    s.y = (s.y + s.v) % canvas.height;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 900 + s.p);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!calm) requestAnimationFrame(draw);
}
addEventListener('resize', resize);
resize();
if (!calm) requestAnimationFrame(draw);

// Click a screenshot to see it full screen.
const box = document.getElementById('lightbox');
const boxImg = box.querySelector('img');
document.querySelectorAll('.shot img, .collage img, .dossier-shot.multi img').forEach(img => {
  img.parentElement.addEventListener('click', () => {
    boxImg.src = img.src;
    boxImg.alt = img.alt;
    box.hidden = false;
  });
});
box.addEventListener('click', () => { box.hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });

// Gameplay reel behind the hero: plays the gallery episodes one after another and starts over after the last.
// The first slot is a trimmed cut of Part 1 (data-src), the rest follow the gallery list. Skipped with reduced motion or Data Saver.
const reel = document.getElementById('heroVideo');
const saveData = navigator.connection && navigator.connection.saveData;
if (!calm && !saveData) {
  const reelList = [reel.dataset.src, ...[...document.querySelectorAll('.clip')].slice(1).map(c => c.dataset.src)];
  let reelAt = 0, warmedFor = -1;
  const next = () => reelList[(reelAt + 1) % reelList.length];
  const peek = document.createElement('video'); // quietly fetches the next episode so the switch is quick
  peek.muted = true;
  peek.preload = 'auto';
  const play = () => { reel.src = reelList[reelAt]; reel.play().catch(() => {}); };
  const advance = () => { reelAt = (reelAt + 1) % reelList.length; play(); };
  reel.addEventListener('playing', () => reel.classList.add('on'), { once: true });
  reel.addEventListener('ended', advance);
  reel.addEventListener('error', () => { if (reel.src) setTimeout(advance, 1000); }); // a missing file must not stall the reel
  reel.addEventListener('timeupdate', () => {
    if (warmedFor !== reelAt && reel.duration && reel.currentTime > reel.duration * 0.5) { warmedFor = reelAt; peek.src = next(); }
  });
  // Do not burn traffic while the hero is out of sight.
  if ('IntersectionObserver' in window)
    new IntersectionObserver(e => { if (!e[0].isIntersecting) reel.pause(); else if (reel.src) reel.play().catch(() => {}); }).observe(document.getElementById('top'));
  play();
}

// Bestiary: each creature is a 6x4 sprite sheet with 24 frames of a full turn.
const viewer = document.getElementById('viewer');
const model = document.getElementById('model');
const beasts = document.querySelectorAll('.beast');
let angle = 0, dragX = null, last = 0;
function showFrame() {
  const i = ((Math.floor(angle) % 24) + 24) % 24;
  model.style.backgroundPosition = (i % 6) * 20 + '% ' + Math.floor(i / 6) * (100 / 3) + '%';
}
function select(btn) {
  beasts.forEach(b => b.classList.toggle('active', b === btn));
  model.style.backgroundImage = 'url(' + btn.dataset.sprite + ')';
  document.querySelectorAll('.collage').forEach(c => { c.hidden = c.dataset.for !== btn.dataset.sprite; });
}
beasts.forEach(b => b.addEventListener('click', () => select(b)));
select(beasts[0]);
viewer.addEventListener('pointerdown', e => { dragX = e.clientX; viewer.setPointerCapture(e.pointerId); });
viewer.addEventListener('pointermove', e => {
  if (dragX === null) return;
  angle -= (e.clientX - dragX) / 12;
  dragX = e.clientX;
  showFrame();
});
for (const t of ['pointerup', 'pointercancel']) viewer.addEventListener(t, () => { dragX = null; });
function spin(t) {
  if (dragX === null) { angle += Math.min(t - last, 100) / 260; showFrame(); }
  last = t;
  requestAnimationFrame(spin);
}
if (!calm) requestAnimationFrame(spin);

// The mark of an unknown development: a living shape. Its lobes, its speed and its eye are drawn by chance, so it is never the same twice.
(() => {
  const icon = document.getElementById('unknownIcon');
  if (!icon) return;
  const g = icon.getContext('2d');
  const R = () => Math.random();
  const waves = Array.from({ length: 6 }, (_, i) => ({ k: i + 2, a: 0, to: R() * 16 / (1 + i * 0.5), p: R() * 7, v: (R() - 0.5) * 1.6 }));
  let next = 0, eye = 0, eyeTo = 0, seen = false;
  function frame(ms) {
    if (seen || calm) {
      const t = ms / 1000;
      if (t > next) {
        next = t + 0.7 + R() * 2.8;
        waves.forEach((w, i) => { w.to = R() * 19 / (1 + i * 0.5); w.v = (R() - 0.5) * 2.4; });
        eyeTo = R() < 0.35 ? 1 : 0;
      }
      g.clearRect(0, 0, 240, 240);
      for (let layer = 2; layer >= 0; layer--) {
        g.beginPath();
        for (let n = 0; n <= 120; n++) {
          const a = n / 120 * Math.PI * 2;
          let r = 66 + layer * 13;
          for (const w of waves) r += w.a * Math.sin(w.k * a + w.p + layer * 0.55);
          g.lineTo(120 + Math.cos(a) * r, 120 + Math.sin(a) * r);
        }
        g.closePath();
        if (layer === 0) { g.fillStyle = '#050102'; g.fill(); }
        g.strokeStyle = `rgba(255, 75, 62, ${[0.95, 0.35, 0.14][layer]})`;
        g.lineWidth = layer ? 1.5 : 2.5;
        g.stroke();
      }
      for (const w of waves) { w.a += (w.to - w.a) * 0.03; w.p += w.v * 0.016; }
      eye += (eyeTo - eye) * 0.06;
      g.save();
      g.translate(120, 120);
      g.globalAlpha = 1 - eye;
      g.fillStyle = '#ff4b3e';
      g.font = '700 82px "IBM Plex Mono", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', R() < 0.04 ? R() * 10 - 5 : 0, 4);
      g.globalAlpha = eye;
      g.strokeStyle = '#ff4b3e';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(0, 0, 46, 4 + 24 * eye, 0, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.ellipse(0, 0, 7, 3 + 19 * eye, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    if (!calm) requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window)
    new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(icon);
  else seen = true;
  if (calm) { waves.forEach(w => w.a = w.to); frame(0); }
  else requestAnimationFrame(frame);
})();

// Gameplay player. Episodes never chain on their own: when one ends, the next is loaded and waits behind the big Play button.
(() => {
  const video = document.getElementById('gpVideo');
  const stage = document.getElementById('gpStage');
  const list = document.getElementById('gpList');
  if (!video || !list) return;
  const clips = [...list.querySelectorAll('.clip')];
  const num = document.getElementById('gpNum');
  let index = 0;
  function show(i, play) {
    index = (i + clips.length) % clips.length;
    clips.forEach((c, n) => c.classList.toggle('active', n === index));
    const c = clips[index];
    video.poster = c.dataset.poster;
    video.src = c.dataset.src;
    video.load();
    num.textContent = index + 1;
    // Keep the active episode inside the list without moving the page.
    const top = c.parentElement.offsetTop, bottom = top + c.offsetHeight;
    if (top < list.scrollTop) list.scrollTo({ top: top - 6, behavior: 'smooth' });
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTo({ top: bottom - list.clientHeight + 6, behavior: 'smooth' });
    if (play) video.play().catch(() => {});
  }
  clips.forEach((c, n) => c.addEventListener('click', () => {
    if (n === index) { video.paused ? video.play().catch(() => {}) : video.pause(); }
    else show(n, true);
  }));
  document.getElementById('gpBigPlay').addEventListener('click', () => video.play().catch(() => {}));
  const sync = () => stage.classList.toggle('paused', video.paused);
  ['play', 'playing', 'pause', 'emptied', 'loadstart'].forEach(e => video.addEventListener(e, sync));
  video.addEventListener('ended', () => show(index + 1, false));
  sync();
})();

// Classified: tabs switch between the files.
(() => {
  const tabs = document.querySelectorAll('.file-tab');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(o => { o.classList.toggle('active', o === t); o.setAttribute('aria-selected', o === t); });
    document.querySelectorAll('.classified .dossier').forEach(d => { d.hidden = d.id !== t.dataset.file; });
  }));
})();
