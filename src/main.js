import '@fontsource/nunito/latin.css';
import '@fontsource/bricolage-grotesque/latin-600.css';
import './styles.css';
import * as d3 from 'd3';
import { createRenderer } from './map/renderer.js';
import { CITY_INFO, GHANA_CITIES, RANGES } from './data/sample.js';
import { renderJobs, renderTicker, renderCounters, renderRegion, renderLayers, defaultLayers, toast, fmt } from './ui/panels.js';
import { createTour } from './ui/tour.js';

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
  layers: defaultLayers(), range: 'live', region: 'accra',
  auto: !reduce, tour: false, focus: false, reduce,
  vel: [0, 0], dragging: false, hover: null,
};

const canvas = $('#map');
const map = createRenderer(canvas, st);

// ---------- camera ----------
let tween = null;
function flyTo(rot, scale, ms = 1200) {
  scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
  if (reduce) { st.rot = rot.slice(); st.scale = scale; tween = null; syncZoom(); return; }
  const ir = d3.interpolate(st.rot.slice(), rot), is = d3.interpolateNumber(st.scale, scale), t0 = performance.now();
  tween = (T) => {
    const k = Math.min(1, (T - t0) / ms), e = d3.easeCubicInOut(k);
    st.rot = ir(e); st.scale = is(e);
    if (k >= 1) tween = null;
  };
}
function setMode(mode) {
  st.mode = mode; st.modeT = performance.now();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
}
const camera = { flyTo, setMode };

// ---------- frame loop ----------
let last = performance.now();
function frame(T) {
  const dt = Math.min(64, T - last); last = T;
  if (!st.dragging) {
    st.rot[0] += st.vel[0];
    st.rot[1] = Math.max(-80, Math.min(80, st.rot[1] + st.vel[1]));
    st.vel = st.vel.map((v) => (Math.abs(v) < 0.01 ? 0 : v * 0.94));
    if ((st.auto || st.tour) && !st.focus && !st.vel[0] && !tween) st.rot[0] += dt * 0.004;
  }
  if (tween) tween(T);
  map.draw(T);
  syncZoom();
  requestAnimationFrame(frame);
}

// ---------- rail state ----------
const pressed = (tool, v) => $(`#rail [data-tool="${tool}"]`)?.setAttribute('aria-pressed', v);
let lastZoom = -1;
function syncZoom() {
  const s = Math.round(st.scale * 100);
  if (s === lastZoom) return;
  lastZoom = s;
  $('#zoom').hidden = Math.abs(st.scale - 1) < 0.04 || st.tour;
  $('#zoomPct').textContent = `${s}%`;
  const k = (Math.log(st.scale) - Math.log(MIN_ZOOM)) / (Math.log(MAX_ZOOM) - Math.log(MIN_ZOOM));
  $('#zoom .scale i').style.width = `${Math.max(6, k * 100)}%`;
  $('#rail [data-tool="in"]').disabled = st.scale >= MAX_ZOOM - 0.01;
  $('#rail [data-tool="out"]').disabled = st.scale <= MIN_ZOOM + 0.01;
  if (st.scale < 2.5 && st.focus && !tween) { st.focus = false; pressed('ghana', false); }
}

function setFlat(flat) {
  st.flat = flat; pressed('globe', !flat); pressed('flat', flat);
  if (flat) { st.rot = [-10, 0, 0]; st.scale = 1; tween = null; }
}
function goHome() {
  setFlat(false); st.focus = false; pressed('ghana', false);
  flyTo(HOME, 1);
}
function focusGhana(city) {
  st.focus = true; st.auto = false;
  if (st.flat) setFlat(false);
  flyTo(GHANA_VIEW, 9.5); pressed('ghana', true);
  st.region = city === 'Kumasi' ? 'ashanti' : 'accra'; renderRegion(st);
  toast('Focused on Ghana · drag or zoom out to explore');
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
const tour = createTour(st, camera, {
  onStart: () => { setLayersOpen(false); setFlat(false); pressed('tour', true); dismissHint(); },
  onStop: () => { pressed('tour', false); setMode('beams'); goHome(); st.auto = !reduce; },
});

// ---------- interactions ----------
const hint = $('#hint');
function dismissHint() { hint.classList.add('gone'); }

d3.select(canvas).call(d3.drag()
  .filter(() => !st.tour)
  .on('start', () => { st.dragging = true; st.auto = false; tween = null; canvas.classList.add('drag'); dismissHint(); })
  .on('drag', (e) => {
    const k = 0.25 / Math.sqrt(st.scale);
    st.rot[0] += e.dx * k;
    if (!st.flat) st.rot[1] = Math.max(-80, Math.min(80, st.rot[1] - e.dy * k));
    st.vel = [e.dx * k * 0.6, st.flat ? 0 : -e.dy * k * 0.6];
  })
  .on('end', () => { st.dragging = false; canvas.classList.remove('drag'); }));

canvas.addEventListener('wheel', (e) => {
  if (st.tour) return;
  e.preventDefault(); dismissHint(); tween = null;
  st.scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, st.scale * Math.exp(-e.deltaY * 0.0015)));
  st.focus = st.scale > 2.5; pressed('ghana', st.focus);
}, { passive: false });

const tip = $('#tip');
const tipCities = Object.keys(CITY_INFO);
canvas.addEventListener('pointermove', (e) => {
  if (st.dragging || st.tour) { tip.classList.remove('on'); st.hover = null; return; }
  const best = map.hitTest(e.clientX, e.clientY, tipCities);
  st.hover = best;
  canvas.style.cursor = best ? 'pointer' : '';
  if (!best) { tip.classList.remove('on'); return; }
  const [title, detail, tag] = CITY_INFO[best];
  tip.innerHTML = `<b>${title}</b><p>${detail}</p><small>● ${tag}</small>`;
  const { W } = map.size();
  tip.style.left = `${Math.min(W - 280, e.clientX + 18)}px`;
  tip.style.top = `${Math.max(70, e.clientY - 40)}px`;
  tip.classList.add('on');
});
canvas.addEventListener('pointerleave', () => { tip.classList.remove('on'); st.hover = null; });
canvas.addEventListener('click', () => { if (st.hover && GHANA_CITIES.includes(st.hover)) focusGhana(st.hover); });

document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => {
  dismissHint(); const m = b.dataset.mode; setMode(m);
  if (m === 'hotspots') focusGhana();
  else if ((m === 'flows' || m === 'demand') && !st.flat) { st.focus = false; pressed('ghana', false); flyTo(HOME, 1, 900); }
}));

const tools = {
  globe: goHome,
  flat: () => { if (st.flat) goHome(); else { setFlat(true); st.focus = false; pressed('ghana', false); } },
  ghana: () => (st.focus ? goHome() : focusGhana()),
  in: () => zoomBy(1.6),
  out: () => zoomBy(1 / 1.6),
  tour: () => (st.tour ? tour.stop() : tour.start()),
  layers: () => setLayersOpen($('#layers').hidden),
};
document.querySelectorAll('#rail button').forEach((b) => b.addEventListener('click', () => { dismissHint(); tools[b.dataset.tool](); }));
$('#zoomReset').addEventListener('click', () => { flyTo(st.flat ? [-10, 0, 0] : st.rot.slice(), 1, 600); st.focus = false; pressed('ghana', false); });

document.querySelectorAll('.lg').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.type; st.types[k] = st.types[k] ? 0 : 1; b.setAttribute('aria-pressed', !!st.types[k]);
}));
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
  st.range = b.dataset.range; renderCounters(st); renderRegion(st);
}));

// keyboard: ← → spin, ↑ ↓ tilt, + − zoom, F flat, G Ghana, L layers, T tour, 0 reset, Esc close/exit
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { if (st.tour) tour.stop(); else if (!$('#layers').hidden) setLayersOpen(false); return; }
  if (st.tour) return;
  const spin = (dx, dy) => { st.auto = false; dismissHint(); flyTo([st.rot[0] + dx, st.flat ? 0 : Math.max(-80, Math.min(80, st.rot[1] + dy)), 0], st.scale, 500); };
  const keymap = { ArrowLeft: () => spin(20, 0), ArrowRight: () => spin(-20, 0), ArrowUp: () => spin(0, -12), ArrowDown: () => spin(0, 12),
    '+': tools.in, '=': tools.in, '-': tools.out, _: tools.out, f: tools.flat, g: tools.ghana, l: tools.layers, t: tools.tour, 0: goHome };
  const fn = keymap[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!fn) return;
  if (e.key.startsWith('Arrow') && document.activeElement?.closest('#legend, #tabs, #layers')) return;
  e.preventDefault(); fn();
});

// kiosk: ?kiosk=1 starts the tour; ?idle=60 starts it after 60 s without input (event screens)
const idle = Number(params.get('idle'));
if (idle > 0) {
  let t;
  const arm = () => { clearTimeout(t); t = setTimeout(() => tour.start(), idle * 1000); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, () => { if (!st.tour) arm(); }, { passive: true }));
  arm();
}

// live counters tick up while on "Live"
if (!reduce) setInterval(() => {
  if (st.range !== 'live') return;
  const d = RANGES.live;
  d.verify += 1 + Math.round(Math.random());
  if (Math.random() < 0.4) d.match++;
  renderCounters(st);
}, 2600);

// ---------- boot ----------
addEventListener('resize', map.resize);
map.resize();
renderJobs(); renderTicker(); renderCounters(st); renderRegion(st); renderLayers(st);
if (params.has('kiosk')) tour.start();
requestAnimationFrame(frame);

// handy for debugging and tests
window.__talentMap = { st, tools, tour };
export { fmt };
