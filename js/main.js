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
const stillImg = document.getElementById('still'), stillDots = document.getElementById('stillDots');
let angle = 0, dragX = null, last = 0;
function showFrame() {
  const i = ((Math.floor(angle) % 24) + 24) % 24;
  model.style.backgroundPosition = (i % 6) * 20 + '% ' + Math.floor(i / 6) * (100 / 3) + '%';
}
function select(btn) {
  beasts.forEach(b => b.classList.toggle('active', b === btn));
  model.style.backgroundImage = 'url(' + btn.dataset.sprite + ')';
  // A creature with data-still shows one screenshot instead of the turntable.
  const still = btn.dataset.still;
  viewer.classList.toggle('is-still', !!still);
  stillImg.hidden = !still;
  const srcs = still ? still.split('|') : [], alts = (btn.dataset.alt || '').split('|');
  const show = i => {
    stillImg.src = srcs[i]; stillImg.alt = alts[i] || alts[0];
    stillDots.querySelectorAll('button').forEach((d, k) => d.classList.toggle('on', k === i));
  };
  stillDots.replaceChildren();
  stillDots.hidden = srcs.length < 2;
  srcs.forEach((_, i) => {
    const d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', 'Screenshot ' + (i + 1));
    d.addEventListener('pointerdown', e => e.stopPropagation());
    d.addEventListener('click', () => show(i));
    stillDots.appendChild(d);
  });
  if (still) show(0);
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

// Creatures marked data-fire burn in real time: flames are spawned from the silhouette of the frame that is on screen,
// so they follow the body as it turns. Flames, a flickering glow, and sparks. Without motion only the steady glow stays.
(() => {
  const cv = document.createElement('canvas');
  cv.className = 'fire';
  cv.setAttribute('aria-hidden', 'true');
  model.appendChild(cv);
  const g = cv.getContext('2d');
  // Soft flame blobs, white-hot to deep red, drawn once and stamped many times.
  const tints = ['255,236,175', '255,165,45', '240,90,20', '170,30,10'].map(c => {
    const b = document.createElement('canvas'); b.width = b.height = 64;
    const x = b.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(' + c + ',1)'); r.addColorStop(0.35, 'rgba(' + c + ',0.55)'); r.addColorStop(1, 'rgba(' + c + ',0)');
    x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    return b;
  });
  const masks = new Map(); // frame number -> flat [x, y, x, y ...] of body points, 0..1
  const sheet = new Image();
  let sheetSrc = '', on = false, seen = true, parts = [], carry = 0, t0 = 0;

  function maskOf(i) {
    if (masks.has(i)) return masks.get(i);
    const o = document.createElement('canvas'); o.width = o.height = 100;
    const x = o.getContext('2d', { willReadFrequently: true });
    x.drawImage(sheet, (i % 6) * 400, Math.floor(i / 6) * 400, 400, 400, 0, 0, 100, 100);
    const d = x.getImageData(0, 0, 100, 100).data, pts = [];
    for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 110) pts.push(((p / 4) % 100) / 100, Math.floor(p / 400) / 100);
    masks.set(i, pts);
    return pts;
  }

  function set(btn) {
    const want = btn.hasAttribute('data-fire');
    viewer.classList.toggle('burning', want);
    if (!want) { on = false; parts = []; model.style.filter = ''; g.clearRect(0, 0, cv.width, cv.height); return; }
    if (btn.dataset.sprite !== sheetSrc) { sheetSrc = btn.dataset.sprite; masks.clear(); sheet.src = sheetSrc; }
    if (!on) { on = true; t0 = performance.now(); last2 = t0; requestAnimationFrame(tick); }
  }

  let last2 = 0;
  function tick(now) {
    if (!on) return;
    requestAnimationFrame(tick);
    const dt = Math.min((now - last2) / 1000, 0.05); last2 = now;
    const t = (now - t0) / 1000;
    // uneven flicker from a few sines, used for the glow and for how much fire is born
    const f = 0.5 + 0.22 * Math.sin(t * 7.1) + 0.16 * Math.sin(t * 12.7 + 1.3) + 0.12 * Math.sin(t * 3.3 + 0.4);
    viewer.style.setProperty('--fire', f.toFixed(3));
    if (calm || !seen || !sheet.complete || !sheet.naturalWidth) return;
    model.style.filter = 'brightness(' + (1.1 + f * 0.25).toFixed(2) + ') drop-shadow(0 0 ' + (14 + f * 18).toFixed(1) + 'px rgba(255,130,40,' + (0.6 + f * 0.3).toFixed(2) + '))';
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(model.clientWidth * dpr);
    if (cv.width !== W) { cv.width = cv.height = W; }
    const sc = W / 500;
    // birth
    const pts = maskOf(((Math.floor(angle) % 24) + 24) % 24);
    carry += dt * (360 + f * 240);
    for (; carry >= 1 && parts.length < 1100; carry--) {
      if (!pts.length) break;
      const k = (Math.random() * (pts.length / 2) | 0) * 2, spark = Math.random() < 0.07;
      parts.push({
        x: pts[k] * W, y: pts[k + 1] * W,
        vx: (Math.random() - 0.5) * 26 * sc, vy: -(spark ? 90 + Math.random() * 90 : 50 + Math.random() * 90) * sc,
        age: 0, life: spark ? 0.9 + Math.random() * 0.8 : 0.55 + Math.random() * 0.7,
        s: (spark ? 3 + Math.random() * 3 : 11 + Math.random() * 16) * sc, ph: Math.random() * 6.28, spark
      });
    }
    carry = Math.min(carry, 4);
    g.clearRect(0, 0, W, W);
    g.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      const u = p.age / p.life;
      if (u >= 1) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      p.x += (p.vx + Math.sin(p.age * 7 + p.ph) * 16 * sc) * dt;
      p.y += p.vy * dt;
      const s = p.s * (p.spark ? 1 - u * 0.5 : 1.15 - u * 0.75) * 2;
      g.globalAlpha = (p.spark ? 0.9 : 0.3) * Math.pow(1 - u, 0.9);
      const hgt = p.spark ? s : s * 1.7; // flames stretch upward
      g.drawImage(tints[p.spark ? 0 : (u < 0.12 ? 0 : u < 0.4 ? 1 : u < 0.75 ? 2 : 3)], p.x - s / 2, p.y - hgt * 0.65, s, hgt);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  beasts.forEach(b => b.addEventListener('click', () => set(b)));
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(viewer);
  set(document.querySelector('.beast.active'));
})();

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
    stage.classList.remove('next');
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
  document.getElementById('gpNextLabel').addEventListener('click', () => video.play().catch(() => {}));
  const sync = () => stage.classList.toggle('paused', video.paused);
  ['play', 'playing', 'pause', 'emptied', 'loadstart'].forEach(e => video.addEventListener(e, sync));
  // After an episode ends the next one waits at its first frame; the Play button glows and says so.
  video.addEventListener('ended', () => { show(index + 1, false); stage.classList.add('next'); });
  video.addEventListener('play', () => stage.classList.remove('next'));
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
