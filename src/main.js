import '@fontsource/nunito/latin.css';
import '@fontsource/bricolage-grotesque/latin-600.css';
import './styles.css';
import * as d3 from 'd3';
import { createRenderer } from './map/renderer.js';
import { CITY_INFO, GHANA_CITIES, RANGES } from './data/sample.js';
import { renderJobs, renderTicker, renderCounters, renderRegion, renderLayers, defaultLayers, toast, regionOf } from './ui/panels.js';
import { createTour } from './ui/tour.js';
import { initLinks } from './sections/links.js';
import { initRankings } from './sections/rankings.js';
import { initSkillsPreview } from './sections/skills.js';

const $ = (s) => document.querySelector(s);
const HOME = [-16, -14, 0];
const GHANA_VIEW = [1, -7.8, 0];
const MIN_ZOOM = 0.62, MAX_ZOOM = 14;
const params = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Single source of truth for the map. */
const st = {
  rot: HOME.slice(), scale: 1, mode: 'beams', modeT: 0, flat: false,
  types: { verify: 1, assess: 1, match: 1, hire: 1 },
  layers: defaultLayers(), range: 'live', region: 'Greater Accra',
  auto: !reduce, tour: false, focus: false, reduce,
  vel: [0, 0], dragging: false, hover: null, selected: null, inView: true,
};

const stage = $('#stage');
const canvas = $('#map');
const map = createRenderer(canvas, st);

// ---------- camera ----------
let tween = null;
function flyTo(rot, scale, ms = 1200) {
  scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
  st.vel = [0, 0]; // a camera move cancels any leftover fling
  if (reduce) { st.rot = rot.slice(); st.scale = scale; tween = null; return; }
  const ir = d3.interpolate(st.rot.slice(), rot), is = d3.interpolateNumber(st.scale, scale), t0 = performance.now();
  tween = (T) => {
    const k = Math.min(1, (T - t0) / ms), e = d3.easeCubicInOut(k);
    st.rot = ir(e); st.scale = is(e);
    if (k >= 1) tween = null;
  };
}
function setMode(mode) {
  st.mode = mode; st.modeT = performance.now();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}
const camera = { flyTo, setMode };

// ---------- frame loop (paused while the map is scrolled out of view) ----------
let last = performance.now();
function frame(T) {
  const dt = Math.min(64, T - last); last = T;
  if (st.inView || st.tour) {
    if (!st.dragging) {
      st.rot[0] += st.vel[0];
      st.rot[1] = Math.max(-80, Math.min(80, st.rot[1] + st.vel[1]));
      st.vel = st.vel.map((v) => (Math.abs(v) < 0.01 ? 0 : v * 0.94));
      if ((st.auto || st.tour) && !st.focus && !st.vel[0] && !tween) st.rot[0] += dt * 0.004;
    }
    if (tween) tween(T);
    map.draw(T);
    syncZoom();
  }
  requestAnimationFrame(frame);
}
new IntersectionObserver(([e]) => { st.inView = e.isIntersecting; }, { threshold: 0.05 }).observe(stage);

// ---------- rail state ----------
const pressed = (tool, v) => $(`#rail [data-tool="${tool}"]`)?.setAttribute('aria-pressed', String(v));
let lastZoom = -1;
function syncZoom() {
  if (st.scale < 2.5 && st.focus && !tween) { st.focus = false; st.selected = null; pressed('ghana', false); }
  const atMax = st.scale >= MAX_ZOOM - 0.01, atMin = st.scale <= MIN_ZOOM + 0.01;
  const zin = $('#rail [data-tool="in"]'), zout = $('#rail [data-tool="out"]');
  if (zin.disabled !== atMax) zin.disabled = atMax;
  if (zout.disabled !== atMin) zout.disabled = atMin;
  const s = Math.round(st.scale * 100);
  if (s === lastZoom) return;
  lastZoom = s;
  $('#zoom').hidden = Math.abs(st.scale - 1) < 0.04;
  $('#zoomPct').textContent = `${s}%`;
  const k = (Math.log(st.scale) - Math.log(MIN_ZOOM)) / (Math.log(MAX_ZOOM) - Math.log(MIN_ZOOM));
  $('#zoom .scale i').style.width = `${Math.max(6, k * 100)}%`;
}

function setFlat(flat) {
  st.flat = flat; pressed('globe', !flat); pressed('flat', flat);
  if (flat) { st.rot = [-10, 0, 0]; st.scale = 1; tween = null; }
}
function goHome() {
  setFlat(false); st.focus = false; st.selected = null; pressed('ghana', false);
  if (st.region !== 'Greater Accra') { st.region = 'Greater Accra'; renderRegion(st); }
  flyTo(HOME, 1);
}
function focusGhana(city) {
  st.focus = true; st.auto = false;
  if (st.flat) setFlat(false);
  flyTo(GHANA_VIEW, 9.5); pressed('ghana', true);
  st.selected = city && GHANA_CITIES.includes(city) ? city : null;
  st.region = regionOf(city); renderRegion(st);
  toast(st.selected ? `${city} selected · zoom out to explore` : 'Focused on Ghana · drag or zoom out to explore');
}
function zoomBy(f) {
  const s = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, st.scale * f));
  flyTo(st.rot.slice(), s, 500);
  st.focus = s > 2.5; pressed('ghana', st.focus);
}

// ---------- layers panel ----------
function setLayersOpen(open) {
  $('#layers').hidden = !open; pressed('layers', open);
  document.body.classList.toggle('layers-open', open);
  if (open) $('#layers .layer')?.focus({ preventScroll: true });
}
$('#layers [data-close]').addEventListener('click', () => { setLayersOpen(false); $('#rail [data-tool="layers"]').focus(); });
$('#layerReset').addEventListener('click', () => { st.layers = defaultLayers(); renderLayers(st); toast('Layers reset'); });

// ---------- tour ----------
const hint = $('#hint');
function dismissHint() { hint.classList.add('gone'); }
const tour = createTour(st, camera, {
  onStart: () => { window.scrollTo({ top: 0, behavior: 'instant' }); setLayersOpen(false); setFlat(false); st.selected = null; pressed('tour', true); dismissHint(); },
  onStop: () => { pressed('tour', false); setMode('beams'); goHome(); st.auto = !reduce; $('#rail [data-tool="tour"]').focus({ preventScroll: true }); },
});

// ---------- pointer: drag to spin. On touch, only sideways swipes spin, so the page still scrolls ----------
const tip = $('#tip');
const tipCities = Object.keys(CITY_INFO);
const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

function showTip(city, x, y) {
  if (!city) { tip.classList.remove('on'); return; }
  const [title, detail, tag] = CITY_INFO[city];
  tip.innerHTML = `<b>${title}</b><p>${detail}</p><small>● ${tag}</small>`;
  tip.style.left = `${Math.max(8, Math.min(window.innerWidth - 270, x + 18))}px`;
  tip.style.top = `${Math.max(72, y - 40)}px`;
  tip.classList.add('on');
}

let down = null;
canvas.addEventListener('pointerdown', (e) => {
  if (st.tour || e.button > 0) return;
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, moved: false };
  canvas.focus({ preventScroll: true });
});
canvas.addEventListener('pointermove', (e) => {
  if (down && e.pointerId === down.id) {
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) {
      down.moved = true; st.dragging = true; st.auto = false; tween = null;
      canvas.classList.add('drag'); dismissHint(); showTip(null);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }
    if (down.moved) {
      const k = 0.25 / Math.sqrt(st.scale), mouse = e.pointerType === 'mouse';
      st.rot[0] += dx * k;
      if (!st.flat && mouse) st.rot[1] = Math.max(-80, Math.min(80, st.rot[1] - dy * k));
      st.vel = [dx * k * 0.6, st.flat || !mouse ? 0 : -dy * k * 0.6];
    }
    down.lx = e.clientX; down.ly = e.clientY;
    return;
  }
  if (st.tour || e.pointerType !== 'mouse') return;
  const [x, y] = local(e);
  st.hover = map.hitTest(x, y, tipCities);
  canvas.style.cursor = st.hover ? 'pointer' : '';
  showTip(st.hover, e.clientX, e.clientY);
});
function endPointer(e) {
  if (!down || e.pointerId !== down.id) return;
  const tap = !down.moved && e.type === 'pointerup';
  down = null; st.dragging = false; canvas.classList.remove('drag');
  if (!tap) return;
  const [x, y] = local(e);
  const hit = map.hitTest(x, y, tipCities, e.pointerType === 'mouse' ? 16 : 26);
  if (e.pointerType !== 'mouse') { st.hover = hit; showTip(hit, e.clientX, e.clientY); }
  if (hit && GHANA_CITIES.includes(hit)) focusGhana(hit);
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !down) { showTip(null); st.hover = null; } });
document.addEventListener('pointerdown', (e) => { if (e.target !== canvas && tip.classList.contains('on')) { showTip(null); st.hover = null; } });
addEventListener('scroll', () => { if (tip.classList.contains('on')) { showTip(null); st.hover = null; } }, { passive: true });

// wheel: Ctrl/⌘ + scroll (or a trackpad pinch) zooms; a plain scroll keeps scrolling the page
let wheelNote = 0;
canvas.addEventListener('wheel', (e) => {
  if (st.tour) return;
  if (!(e.ctrlKey || e.metaKey)) {
    if (performance.now() - wheelNote > 4000 && window.scrollY < 40) { toast('Hold Ctrl (⌘ on Mac) and scroll to zoom'); wheelNote = performance.now(); }
    return;
  }
  e.preventDefault(); dismissHint(); tween = null;
  st.scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, st.scale * Math.exp(-e.deltaY * 0.004)));
  st.focus = st.scale > 2.5; pressed('ghana', st.focus);
}, { passive: false });

// ---------- controls ----------
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => {
  dismissHint(); const m = b.dataset.mode; setMode(m);
  if (m === 'hotspots') focusGhana();
  else if ((m === 'flows' || m === 'demand') && !st.flat) { st.focus = false; st.selected = null; pressed('ghana', false); flyTo(HOME, 1, 900); }
}));

const tools = {
  globe: goHome,
  flat: () => { if (st.flat) goHome(); else { setFlat(true); st.focus = false; st.selected = null; pressed('ghana', false); } },
  ghana: () => (st.focus ? goHome() : focusGhana()),
  in: () => zoomBy(1.6),
  out: () => zoomBy(1 / 1.6),
  tour: () => (st.tour ? tour.stop() : tour.start()),
  layers: () => setLayersOpen($('#layers').hidden),
};
document.querySelectorAll('#rail button').forEach((b) => b.addEventListener('click', () => { dismissHint(); tools[b.dataset.tool](); }));
$('#zoomReset').addEventListener('click', () => { flyTo(st.flat ? [-10, 0, 0] : st.rot.slice(), 1, 600); st.focus = false; st.selected = null; pressed('ghana', false); });

document.querySelectorAll('.lg').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.type; st.types[k] = st.types[k] ? 0 : 1; b.setAttribute('aria-pressed', String(!!st.types[k]));
}));
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
  st.range = b.dataset.range; renderCounters(st); renderRegion(st);
}));

// ---------- keyboard ----------
// Esc always works. Arrow keys spin only while the globe has focus, so they still scroll the page otherwise.
// Letter shortcuts work while the map is on screen and you're not typing in a field.
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || $('#soon').open) return;
  if (e.key === 'Escape') {
    if (st.tour) tour.stop();
    else if (!$('#layers').hidden) { setLayersOpen(false); $('#rail [data-tool="layers"]').focus(); }
    return;
  }
  if (st.tour || !st.inView) return;
  const t = e.target;
  if (t.closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key.startsWith('Arrow')) {
    if (t !== canvas) return;
    const [dx, dy] = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    e.preventDefault(); st.auto = false; dismissHint();
    flyTo([st.rot[0] + dx, st.flat ? 0 : Math.max(-80, Math.min(80, st.rot[1] + dy)), 0], st.scale, 500);
    return;
  }
  if (t.closest?.('button, a') && (e.key === ' ' || e.key === 'Enter')) return;
  const keymap = { '+': tools.in, '=': tools.in, '-': tools.out, _: tools.out, f: tools.flat, g: tools.ghana, l: tools.layers, t: tools.tour, 0: goHome };
  const fn = e.key.length === 1 ? keymap[e.key.toLowerCase()] : null;
  if (!fn) return;
  e.preventDefault(); fn();
});

// ---------- kiosk links: ?kiosk starts the tour; ?idle=60 starts it after 60 s with no input ----------
const idle = Number(params.get('idle'));
if (idle > 0) {
  let t;
  const arm = () => { clearTimeout(t); t = setTimeout(() => tour.start(), idle * 1000); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach((ev) => addEventListener(ev, () => { if (!st.tour) arm(); }, { passive: true }));
  arm();
}

// live counters tick up while on "Live"
if (!reduce) setInterval(() => {
  if (st.range !== 'live' || document.hidden) return;
  const d = RANGES.live;
  d.verify += 1 + Math.round(Math.random());
  if (Math.random() < 0.4) d.match++;
  renderCounters(st);
}, 2600);

// ---------- page sections ----------
initLinks();
initRankings();
initSkillsPreview({
  onSpot: (city) => { window.scrollTo({ top: 0 }); setMode('beams'); focusGhana(city); },
});

// ---------- boot ----------
new ResizeObserver(() => map.resize()).observe(stage);
map.resize();
renderJobs(); renderTicker(); renderCounters(st); renderRegion(st); renderLayers(st);
if (params.has('kiosk')) tour.start();
requestAnimationFrame(frame);

// handy for debugging and tests
window.__talentMap = { st, tools, tour, map };
