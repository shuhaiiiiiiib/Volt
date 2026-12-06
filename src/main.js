import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);

/* ---------- config (edit here) ---------- */
const FRAME_COUNT = 72;                       // frames per colorway
const COUNTDOWN_START = 2 * 3600 + 14 * 60 + 55; // 02:14:55
const COLORS = [
  { k: 'lime',  hex: '#c6ff00', rgb: '198,255,0',  name: 'LIME SHOCK', d: 'Voltage-charged lime. Built to be seen from orbit.' },
  { k: 'ice',   hex: '#7fd8ff', rgb: '127,216,255', name: 'ICE BREAKER', d: 'Cold-fusion blue. Silent, sharp, instantly iconic.' },
  { k: 'ember', hex: '#ff5a1f', rgb: '255,90,31',  name: 'EMBER RUSH', d: 'Molten orange. Heat you can wear.' },
];
const SOLD_OUT = [6, 7.5, 9.5, 11];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const q = new URLSearchParams(location.search), reel = q.has('reel'), auto = q.has('auto');
const root = document.documentElement;
const mobile = matchMedia('(max-width:768px), (pointer:coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(pointer:fine)').matches;
const scrub = reel ? 1 : 0.5, px = mobile ? 0.5 : 1;
if (reel) document.body.classList.add('reel');
if (reduce) $$('#hero,#colors').forEach(s => (s.style.height = '100vh')), ($('#details').style.display = 'none');

const state = { p: 0, tp: 0, ci: 0 };
const split = el => { const t = el.textContent; el.textContent = ''; return [...t].map(c => { const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = c === ' ' ? '\u00a0' : c; el.append(s); return s; }); };
const goTo = y => lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });

/* ---------- smooth scroll ---------- */
let lenis = null;
if (fine && !reduce && !auto) {
  lenis = new Lenis();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- shoe: canvas frames w/ SVG fallback ---------- */
const cv = $('#shoe-canvas'), ctx = cv.getContext('2d'), flt = $('#float'), svg = $('#shoe-svg');
const frames = {}; let useFrames = false, lastImg = null, lastD = '';
const fsrc = (c, n) => `/frames/${c}/shoe-${String(n).padStart(3, '0')}.webp`;
const load = src => new Promise(r => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}).then(() => r(i)) : r(i)); i.onerror = () => r(null); i.src = src; });
async function loadColor(c, need = 0) {
  const ns = []; for (let n = 1; n <= FRAME_COUNT; n += mobile ? 2 : 1) ns.push(n);
  const a = (frames[c] = new Array(ns.length).fill(null));
  const first = await load(fsrc(c, 1)); if (!first) return false;
  a[0] = first; let done = 1;
  const rest = (async () => { for (let i = 1; i < ns.length; i += 6) await Promise.all(ns.slice(i, i + 6).map(async (n, j) => { a[i + j] = await load(fsrc(c, n)); done++; })); })();
  if (need) { while (done < Math.min(need, ns.length)) await new Promise(r => setTimeout(r, 40)); } else await rest;
  return true;
}
function size() {
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2), w = Math.min(flt.clientWidth || 700, mobile ? 700 : 2000);
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * 0.6 * dpr); lastImg = null;
}
function render() {
  if (useFrames) {
    const k = COLORS[state.ci].k, a = frames[k] && frames[k][0] ? frames[k] : frames.lime;
    let i = Math.round(state.p * (a.length - 1)), img = a[i]; while (!img && i > 0) img = a[--i];
    if (!img || img === lastImg) return; lastImg = img;
    const s = Math.min(cv.width / img.width, cv.height / img.height), w = img.width * s, h = img.height * s;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  } else {
    const d = state.p.toFixed(3); if (d === lastD) return; lastD = d;
    flt.style.transform = `rotateX(8deg) rotateY(${state.p * 360}deg)`;
  }
}
gsap.ticker.add(() => {
  const d = state.tp - state.p; state.p = Math.abs(d) < 0.0004 ? state.tp : state.p + d * (reel ? 0.08 : 0.12); render();
});
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); ScrollTrigger.refresh(); }, 200); });

/* ---------- colorways ---------- */
function setColor(i) {
  if (i === state.ci) return; state.ci = i; const c = COLORS[i]; lastImg = null;
  root.style.setProperty('--accent-rgb', c.rgb);
  if (reduce) { root.style.setProperty('--accent', c.hex); } else gsap.to(root, { '--accent': c.hex, duration: 0.6 });
  if (useFrames && !reduce) gsap.fromTo(cv, { opacity: 0.2 }, { opacity: 1, duration: 0.5 });
  const nm = $('#cwName'); gsap.killTweensOf(nm);
  gsap.to(nm, { yPercent: -110, duration: reduce ? 0 : 0.25, onComplete() { nm.textContent = c.name; $('#cwDesc').textContent = c.d; $('#cwIdx').textContent = '0' + (i + 1); gsap.fromTo(nm, { yPercent: 110 }, { yPercent: 0, duration: reduce ? 0 : 0.4, ease: 'power3.out' }); } });
  $$('.dot').forEach((d, j) => d.classList.toggle('on', j === i));
}

/* ---------- section animations ---------- */
function build() {
  gsap.to('#bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0 } });
  let hidden = false;
  ScrollTrigger.create({ onUpdate: s => { const h = s.direction === 1 && s.scroll() > 120; if (h !== hidden) { hidden = h; gsap.to('#nav', { yPercent: h ? -100 : 0, duration: 0.4 }); } } });
  $$('#nav a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = $(a.getAttribute('href')); goTo(t.getBoundingClientRect().top + scrollY); }));
  gsap.to('#scrollInd', { opacity: 0, scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=150', scrub: true } });

  if (!reduce) {
    ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom bottom', onUpdate: s => (state.tp = s.progress) });
    const h = { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub };
    gsap.to('.t-drop', { x: -15 * px + 'vw', opacity: 0.15, ease: 'none', scrollTrigger: h });
    gsap.to('#t01', { x: 15 * px + 'vw', opacity: 0.15, ease: 'none', scrollTrigger: h });
    gsap.to('#shoe-canvas,#shoe-svg', { y: 8, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  // colorways
  const shift = { x: mobile ? 0 : '-18vw', y: mobile ? '-14vh' : 0 };
  const cst = ScrollTrigger.create({ trigger: '#colors', start: 'top top', end: 'bottom bottom', onUpdate: s => setColor(Math.min(2, Math.floor(s.progress * 3))) });
  ScrollTrigger.create({ trigger: '#colors', start: 'top 150%', once: true, onEnter: () => useFrames && (loadColor('ice'), loadColor('ember')) });
  if (!reduce) gsap.fromTo('#shoeWrap', { x: 0, y: 0 }, { ...shift, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#colors', start: 'top bottom', end: 'top top', scrub } });
  $$('.dot').forEach((d, i) => d.addEventListener('click', () => reduce ? setColor(i) : goTo(cst.start + ((i + 0.5) / 3) * (cst.end - cst.start))));

  // details zoom
  if (!reduce) {
    const pts = [[0.05, 0.28], [-0.05, 0], [-0.12, -0.2]], cards = $$('.card');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#details', start: 'top top', end: 'bottom bottom', scrub } });
    tl.fromTo('#hot', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.4);
    pts.forEach((p, i) => {
      const at = i * 1.6, to = { scale: 1.8, xPercent: -p[0] * 180, yPercent: -p[1] * 180, duration: 1, ease: 'power2.inOut' };
      if (i === 0) tl.fromTo('#shoeWrap', { scale: 1, xPercent: 0, yPercent: 0, ...shift }, { ...to, x: 0, y: 0, immediateRender: false }, at); else tl.to('#shoeWrap', to, at);
      tl.fromTo(cards[i], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5 }, at + 0.7)
        .fromTo(cards[i].querySelector('.ln'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'none' }, at + 0.7);
      if (i < 2) tl.to(cards[i], { opacity: 0, y: -30, duration: 0.4 }, at + 1.5);
    });
    tl.to('#shoeWrap', { scale: 1, xPercent: 0, yPercent: 0, duration: 1 }, 4.8).to(cards[2], { opacity: 0, duration: 0.4 }, 4.8).to('#hot', { opacity: 0, duration: 0.3 }, 4.8);
    // shoe visibility: hide for countdown, back for sizes, hide for CTA
    const fade = (tr, st, en, a, b) => gsap.fromTo('#stage', { opacity: a }, { opacity: b, ease: 'none', immediateRender: false, scrollTrigger: { trigger: tr, start: st, end: en, scrub: true } });
    fade('#countdown', 'top 80%', 'top 30%', 1, 0); fade('#sizes', 'top 70%', 'top 30%', 0, 1); fade('#cta', 'top 80%', 'top 40%', 1, 0);
  }

  // countdown
  gsap.from('#dropsIn', { yPercent: 110, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: '#countdown', start: 'top 70%' } });
  let secs = COUNTDOWN_START; const bs = $$('#timer b');
  const fmt = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join('');
  let prev = fmt(secs); bs.forEach((b, i) => (b.textContent = prev[i]));
  setInterval(() => {
    secs = secs <= 1 ? COUNTDOWN_START : secs - 1; const n = fmt(secs);
    bs.forEach((b, i) => { if (n[i] !== prev[i]) { b.textContent = n[i]; if (!reduce && !mobile) gsap.fromTo(b, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.3 }); } }); prev = n;
  }, 1000);
  const form = $('#notify'), btn = $('#nbtn'), msg = $('#nmsg');
  form.addEventListener('submit', e => {
    e.preventDefault(); const v = $('#email').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { msg.textContent = 'ENTER A VALID EMAIL'; return; }
    btn.textContent = '✓'; msg.textContent = "YOU'RE ON THE LIST";
    if (!reduce) for (let i = 0; i < 20; i++) { const c = document.createElement('i'); c.className = 'cf'; $('.c-in').append(c); gsap.to(c, { x: gsap.utils.random(-160, 160), y: gsap.utils.random(-180, 40), rotation: gsap.utils.random(-360, 360), opacity: 0, duration: 1.1, ease: 'power3.out', onComplete: () => c.remove() }); }
    setTimeout(() => { btn.textContent = 'NOTIFY ME'; msg.textContent = ''; form.reset(); }, 4000);
  });
  const grp = '<span>VOLT PULSE 01 — DROP 01 — LIMITED —</span>'.repeat(4); $('#marq').innerHTML = grp + grp;
  if (!reduce) {
    const mt = gsap.to('#marq', { xPercent: -50, duration: 24, ease: 'none', repeat: -1 });
    ScrollTrigger.create({ onUpdate: s => mt.timeScale(1 + Math.min(Math.abs(s.getVelocity()) / 800, 3)) });
    gsap.ticker.add(() => mt.timeScale(mt.timeScale() + (1 - mt.timeScale()) * 0.05));
  }

  // sizes
  const grid = $('#grid');
  for (let s = 6; s <= 12; s += 0.5) { const b = document.createElement('button'); b.className = 'chip-s'; b.textContent = s; b.disabled = SOLD_OUT.includes(s); b.setAttribute('aria-label', `UK ${s}${b.disabled ? ' sold out' : ''}`); grid.append(b); }
  if (!reduce) gsap.from('.chip-s', { y: 24, opacity: 0, stagger: 0.03, duration: 0.5, scrollTrigger: { trigger: '#grid', start: 'top 85%' } });
  grid.addEventListener('click', e => {
    const b = e.target.closest('.chip-s'); if (!b || b.disabled) return;
    $$('.chip-s').forEach(c => c.classList.remove('on')); b.classList.add('on');
    $('#copT').textContent = `COP SIZE UK ${b.textContent}`;
    if (reduce) return;
    gsap.fromTo('#shoeWrap', { y: -20 }, { y: 0, duration: 1, ease: 'elastic.out(1,.4)' });
    gsap.fromTo(b, { scale: 1.05 }, { scale: 1.05, duration: 0.1 });
    const r = b.getBoundingClientRect(), d = document.createElement('i'); d.className = 'rip'; d.style.left = e.clientX - r.left - 5 + 'px'; d.style.top = e.clientY - r.top - 5 + 'px'; b.append(d);
    gsap.fromTo(d, { scale: 0, opacity: 0.6 }, { scale: 14, opacity: 0, duration: 0.6, onComplete: () => d.remove() });
  });

  // footer CTA
  const cop = $('#cop');
  if (fine && !reel && !reduce) {
    const qx = gsap.quickTo(cop, 'x', { duration: 0.4, ease: 'power3' }), qy = gsap.quickTo(cop, 'y', { duration: 0.4, ease: 'power3' });
    addEventListener('pointermove', e => {
      const r = cop.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const near = Math.abs(dx) < r.width / 2 + 80 && Math.abs(dy) < r.height / 2 + 80; qx(near ? dx * 0.35 : 0); qy(near ? dy * 0.35 : 0);
    });
  }
  const pct = { v: 0 };
  ScrollTrigger.create({ trigger: '.stock', start: 'top 90%', once: true, onEnter: () => {
    gsap.fromTo('#fill', { scaleX: 1 }, { scaleX: 0.34, duration: reduce ? 0 : 1.6, ease: 'power2.out' });
    gsap.to(pct, { v: 66, duration: reduce ? 0 : 1.6, ease: 'power2.out', onUpdate: () => ($('#pct').textContent = Math.round(pct.v)) });
  } });
}

/* ---------- loader + intro ---------- */
function intro() {
  const chars = split($('#tDrop')), tl = gsap.timeline();
  tl.from(chars, { yPercent: 110, stagger: 0.04, duration: 0.8, ease: 'power4.out' })
    .from('#t01', { opacity: 0, y: 40, duration: 0.8 }, 0.2)
    .fromTo('#shoeWrap', { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, ease: 'power3.out' }, 0.1)
    .to('.glow', { opacity: 1, duration: 1.2 }, 0.3)
    .from('.lbl', { opacity: 0, y: 10, stagger: 0.12, duration: 0.6 }, 0.6);
  if (auto) setTimeout(() => {
    const max = root.scrollHeight - innerHeight, t0 = performance.now(), e = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    const f = n => { const k = Math.min((n - t0) / 18000, 1); scrollTo(0, max * e(k)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }, 1500);
}
async function boot() {
  const L = $('#loader'), bar = $('.ld-bar i'), n = $('.ld-n'), p = { v: 0 };
  const setP = v => { bar.style.transform = `scaleX(${v})`; n.textContent = Math.round(v * 100) + '%'; };
  const t = reel ? null : gsap.to(p, { v: 0.9, duration: 1.4, ease: 'power1.out', onUpdate: () => setP(p.v) });
  useFrames = await loadColor('lime', 24);
  if (!useFrames) console.log('VOLT: frames not found, using SVG fallback.');
  svg.hidden = useFrames; cv.hidden = !useFrames; size(); build();
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  const done = () => { L.remove(); intro(); };
  if (reel) return done();
  t.kill();
  gsap.timeline({ onComplete: done })
    .to(p, { v: 1, duration: 0.4, onUpdate: () => setP(p.v) })
    .to('.ld-t,.ld-bar,.ld-n', { yPercent: -120, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power3.in' })
    .to(L, { clipPath: 'inset(0 0 100% 0)', duration: 0.8, ease: 'power4.inOut' }, '>-0.1');
}
boot();
